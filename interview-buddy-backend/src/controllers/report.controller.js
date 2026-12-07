// Report card endpoints. No DB access here — scoring.service owns it.

import { asyncHandler } from "../utils/asyncHandler.js";
import * as scoringService from "../services/scoring.service.js";

export const getReport = asyncHandler(async (req, res) => {
  const result = await scoringService.getReport(req.user.id, req.params.sessionId);
  res.status(200).json({ success: true, data: result });
});

export const regenerateReport = asyncHandler(async (req, res) => {
  const result = await scoringService.getReport(req.user.id, req.params.sessionId, {
    regenerate: true,
  });
  res.status(200).json({ success: true, data: result });
});
