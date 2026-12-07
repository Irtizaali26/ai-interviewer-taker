// Shared ownership guard for interview sessions. A session id that exists but
// belongs to someone else is treated identically to a nonexistent one (404),
// never a 403, so ids cannot be probed.

import mongoose from "mongoose";
import { InterviewSession } from "../models/index.js";
import { ApiError } from "../utils/ApiError.js";

export const findOwnedSession = async (userId, sessionId) => {
  if (!mongoose.Types.ObjectId.isValid(sessionId)) {
    throw new ApiError(404, "Interview session not found.");
  }

  const session = await InterviewSession.findOne({ _id: sessionId, user: userId });
  if (!session) {
    throw new ApiError(404, "Interview session not found.");
  }
  return session;
};
