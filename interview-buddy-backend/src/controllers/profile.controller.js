// Parses requests, calls profile.service, shapes responses. No DB access here.

import { asyncHandler } from "../utils/asyncHandler.js";
import * as profileService from "../services/profile.service.js";

export const getProfile = asyncHandler(async (req, res) => {
  const user = await profileService.getProfile(req.user.id);
  res.status(200).json({ success: true, data: { user } });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await profileService.updateProfile(req.user.id, req.body);
  res.status(200).json({ success: true, data: { user } });
});
