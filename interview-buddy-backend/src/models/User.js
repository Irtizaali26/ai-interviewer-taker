// Pure schema — no business logic. Password hashing/comparison lives in
// auth.service.js (feature 04), not here.

import mongoose from "mongoose";
import { AUTH_PROVIDERS, ROLES } from "../constants/index.js";

const profileSchema = new mongoose.Schema(
  {
    academicBackground: { type: String, default: "" },
    targetRoles: { type: [String], default: [] },
    preferredDomains: { type: [String], default: [] },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, select: false },
    authProvider: {
      type: String,
      enum: Object.values(AUTH_PROVIDERS),
      default: AUTH_PROVIDERS.LOCAL,
    },
    oauthId: { type: String },
    role: { type: String, enum: Object.values(ROLES), default: ROLES.FREE },
    profile: { type: profileSchema, default: () => ({}) },
    isProfileComplete: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const User = mongoose.model("User", userSchema);
