// Progress analytics endpoint. No DB access here — progress.service owns it.

import { asyncHandler } from "../utils/asyncHandler.js";
import * as progressService from "../services/progress.service.js";

export const getProgress = asyncHandler(async (req, res) => {
  const progress = await progressService.getProgress(req.user.id);
  res.status(200).json({ success: true, data: progress });
});
