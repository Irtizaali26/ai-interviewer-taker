// Profile business logic: read the current user's profile and apply partial
// updates to it. isProfileComplete is always recomputed server-side from the
// merged profile — never trusted from the request body.

import { User } from "../models/index.js";
import { ApiError } from "../utils/ApiError.js";
import { sanitizeUser } from "../utils/sanitizeUser.js";

const isComplete = (profile) =>
  Boolean(
    profile.academicBackground?.trim() &&
      profile.targetRoles?.length > 0 &&
      profile.preferredDomains?.length > 0,
  );

export const getProfile = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, "User not found.");
  }
  return sanitizeUser(user);
};

export const updateProfile = async (userId, patch) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, "User not found.");
  }

  const mergedProfile = { ...user.profile.toObject(), ...patch };
  user.profile = mergedProfile;
  user.isProfileComplete = isComplete(mergedProfile);

  await user.save();
  return sanitizeUser(user);
};
