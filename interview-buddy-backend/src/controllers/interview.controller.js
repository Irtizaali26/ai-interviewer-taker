// Parses requests, calls interview.service, shapes responses. No DB access here.

import { asyncHandler } from "../utils/asyncHandler.js";
import * as interviewService from "../services/interview.service.js";
import * as replayService from "../services/replay.service.js";

export const createSession = asyncHandler(async (req, res) => {
  const session = await interviewService.createSession(req.user.id, req.body);
  res.status(201).json({ success: true, data: { session } });
});

export const listSessions = asyncHandler(async (req, res) => {
  const result = await interviewService.listSessions(req.user.id, req.validatedQuery);
  res.status(200).json({ success: true, data: result });
});

export const getSession = asyncHandler(async (req, res) => {
  const { session, transcript, codeSubmissions } = await interviewService.getSession(
    req.user.id,
    req.params.id,
  );
  res.status(200).json({ success: true, data: { session, transcript, codeSubmissions } });
});

export const saveTranscript = asyncHandler(async (req, res) => {
  const { session, transcript } = await interviewService.saveTranscript(
    req.user.id,
    req.params.id,
    req.body,
  );
  res.status(200).json({ success: true, data: { session, transcript } });
});

export const endSession = asyncHandler(async (req, res) => {
  const session = await interviewService.endSession(req.user.id, req.params.id, req.body);
  res.status(200).json({ success: true, data: { session } });
});

export const submitCode = asyncHandler(async (req, res) => {
  const submission = await interviewService.submitCode(req.user.id, req.params.id, req.body);
  res.status(201).json({ success: true, data: { submission } });
});

export const deleteSession = asyncHandler(async (req, res) => {
  const result = await interviewService.deleteSession(req.user.id, req.params.id);
  res.status(200).json({ success: true, data: result });
});

export const getReplay = asyncHandler(async (req, res) => {
  const result = await replayService.getReplay(req.user.id, req.params.id);
  res.status(200).json({ success: true, data: result });
});
