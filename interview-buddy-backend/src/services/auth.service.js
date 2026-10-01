// Auth business logic: local register/login, JWT issuance, and the OAuth 2.0
// authorization-code exchange for Google + GitHub. Controllers never touch
// bcrypt/JWT/provider APIs directly — it all lives here.

import bcrypt from "bcryptjs";
import axios from "axios";

import { User } from "../models/index.js";
import { ApiError } from "../utils/ApiError.js";
import { signToken } from "../utils/token.js";
import { sanitizeUser } from "../utils/sanitizeUser.js";
import { config } from "../config/env.js";
import { AUTH_PROVIDERS } from "../constants/index.js";

const SALT_ROUNDS = 10;

const issueToken = (user) =>
  signToken({ sub: user._id.toString(), role: user.role });

export const register = async ({ name, email, password }) => {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, "An account with this email already exists.");
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({
    name,
    email,
    passwordHash,
    authProvider: AUTH_PROVIDERS.LOCAL,
  });

  return { user: sanitizeUser(user), token: issueToken(user) };
};

export const login = async ({ email, password }) => {
  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user || !user.passwordHash) {
    throw new ApiError(401, "Invalid email or password.");
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    throw new ApiError(401, "Invalid email or password.");
  }

  return { user: sanitizeUser(user), token: issueToken(user) };
};

export const getMe = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, "User not found.");
  }
  return sanitizeUser(user);
};

/**
 * Finds an existing user for this OAuth identity, linking to a matching
 * local account by email if one exists, otherwise creating a new user.
 */
const upsertOAuthUser = async (provider, { providerId, email, name }) => {
  let user = await User.findOne({ authProvider: provider, oauthId: providerId });
  if (user) return user;

  user = await User.findOne({ email });
  if (user) {
    // Link this OAuth identity to the existing account (same email = same person).
    // The schema holds one oauthId per account, so if it's already linked to a
    // *different* OAuth provider, refuse rather than clobber that link.
    if (user.oauthId && user.authProvider !== provider) {
      throw new ApiError(
        409,
        `This email is already linked to ${user.authProvider} sign-in. Please use that method.`,
      );
    }
    user.authProvider = provider;
    user.oauthId = providerId;
    await user.save();
    return user;
  }

  return User.create({
    name,
    email,
    authProvider: provider,
    oauthId: providerId,
  });
};

const redirectUri = (provider) => `${config.oauthCallbackUrl}/${provider}/callback`;

const providers = {
  [AUTH_PROVIDERS.GOOGLE]: {
    getAuthUrl: (state) => {
      const params = new URLSearchParams({
        client_id: config.google.clientId,
        redirect_uri: redirectUri(AUTH_PROVIDERS.GOOGLE),
        response_type: "code",
        scope: "openid email profile",
        access_type: "offline",
        state,
      });
      return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    },
    exchangeCode: async (code) => {
      // Google's token endpoint documents application/x-www-form-urlencoded.
      const { data: tokenData } = await axios.post(
        "https://oauth2.googleapis.com/token",
        new URLSearchParams({
          code,
          client_id: config.google.clientId,
          client_secret: config.google.clientSecret,
          redirect_uri: redirectUri(AUTH_PROVIDERS.GOOGLE),
          grant_type: "authorization_code",
        }),
      );

      const { data: profile } = await axios.get(
        "https://www.googleapis.com/oauth2/v3/userinfo",
        { headers: { Authorization: `Bearer ${tokenData.access_token}` } },
      );

      // Accounts are linked by email, so an unverified address must not be trusted.
      if (!profile.email || profile.email_verified === false) {
        throw new ApiError(400, "Your Google account email is not verified.");
      }

      return {
        providerId: profile.sub,
        email: profile.email,
        name: profile.name ?? profile.email.split("@")[0],
      };
    },
  },
  [AUTH_PROVIDERS.GITHUB]: {
    getAuthUrl: (state) => {
      const params = new URLSearchParams({
        client_id: config.github.clientId,
        redirect_uri: redirectUri(AUTH_PROVIDERS.GITHUB),
        scope: "read:user user:email",
        state,
      });
      return `https://github.com/login/oauth/authorize?${params.toString()}`;
    },
    exchangeCode: async (code) => {
      const { data: tokenData } = await axios.post(
        "https://github.com/login/oauth/access_token",
        {
          code,
          client_id: config.github.clientId,
          client_secret: config.github.clientSecret,
          redirect_uri: redirectUri(AUTH_PROVIDERS.GITHUB),
        },
        { headers: { Accept: "application/json" } },
      );

      const headers = { Authorization: `Bearer ${tokenData.access_token}` };
      const { data: profile } = await axios.get("https://api.github.com/user", { headers });

      let email = profile.email;
      if (!email) {
        const { data: emails } = await axios.get("https://api.github.com/user/emails", {
          headers,
        });
        email = emails.find((e) => e.primary && e.verified)?.email;
      }

      if (!email) {
        throw new ApiError(400, "GitHub account has no verified email available.");
      }

      return { providerId: String(profile.id), email, name: profile.name ?? profile.login };
    },
  },
};

const providerCredentials = {
  [AUTH_PROVIDERS.GOOGLE]: config.google,
  [AUTH_PROVIDERS.GITHUB]: config.github,
};

/**
 * Resolves the strategy for a provider, rejecting unknown providers (400) and
 * ones whose credentials aren't configured yet (503) — so an unconfigured
 * button returns a clean error instead of redirecting to a broken provider URL.
 */
const getConfiguredProviderOrThrow = (provider) => {
  const strategy = providers[provider];
  if (!strategy) {
    throw new ApiError(400, `Unsupported OAuth provider: ${provider}.`);
  }

  const creds = providerCredentials[provider];
  if (!creds.clientId || !creds.clientSecret) {
    throw new ApiError(503, `${provider} login is not configured on the server.`);
  }

  return strategy;
};

export const getOAuthAuthUrl = (provider, state) =>
  getConfiguredProviderOrThrow(provider).getAuthUrl(state);

export const handleOAuthCallback = async (provider, code) => {
  const strategy = getConfiguredProviderOrThrow(provider);

  let profile;
  try {
    profile = await strategy.exchangeCode(code);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    console.error(`[oauth/${provider}]`, err);
    throw new ApiError(502, `Failed to authenticate with ${provider}.`);
  }

  let user;
  try {
    user = await upsertOAuthUser(provider, profile);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    console.error(`[oauth/${provider}] user upsert`, err);
    throw new ApiError(500, "Could not complete sign-in. Please try again.");
  }

  return { user: sanitizeUser(user), token: issueToken(user) };
};
