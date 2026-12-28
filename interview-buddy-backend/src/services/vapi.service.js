// VAPI server API client (private key, backend only). Used after a call ends
// to copy its recording link and exact speaker timestamps for session replay.
// Failure-tolerant like the model service client: any error logs and returns
// null, and replay falls back to the timings captured in the browser.

import axios from "axios";
import { config } from "../config/env.js";

const http = axios.create({
  baseURL: config.vapi.apiUrl,
  timeout: 15000,
});

export const isConfigured = () => Boolean(config.vapi.privateKey);

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whether VAPI can still return this call (plans keep a limited call history). */
export const isWithinHistoryWindow = (date) =>
  isConfigured() && Boolean(date) && Date.now() - new Date(date).getTime() < config.vapi.historyDays * DAY_MS;

/**
 * The call's replay artifact, or null when unavailable (no key, unknown call,
 * outside the plan's call-history window, network error).
 * @returns {Promise<{ recordingUrl: string|null, messages: object[], durationSec: number|null, ended: boolean } | null>}
 */
export const getCallArtifact = async (callId) => {
  if (!isConfigured() || !callId) return null;
  try {
    const { data: call } = await http.get(`/call/${encodeURIComponent(callId)}`, {
      headers: { Authorization: `Bearer ${config.vapi.privateKey}` },
    });
    const artifact = call.artifact ?? {};
    const startedAt = call.startedAt ? Date.parse(call.startedAt) : NaN;
    const endedAt = call.endedAt ? Date.parse(call.endedAt) : NaN;

    return {
      recordingUrl:
        artifact.recording?.mono?.combinedUrl ?? artifact.recordingUrl ?? call.recordingUrl ?? null,
      messages: artifact.messages ?? call.messages ?? [],
      durationSec: endedAt > startedAt ? (endedAt - startedAt) / 1000 : null,
      ended: call.status === "ended" || Boolean(call.endedAt),
    };
  } catch (err) {
    const reason = err.response?.data?.message || err.code || err.message;
    console.warn(`[vapi] get call ${callId} failed (${reason}) — replay uses browser timings.`);
    return null;
  }
};

/**
 * A playable link to the call's recording, or null when unavailable.
 *
 * The artifact's recording URL points into VAPI's private storage, so a
 * browser or phone gets 400 on it. VAPI's authenticated download endpoint
 * answers with a 302 to a presigned copy of the same file (valid ~30 min),
 * which the Replay page can play directly. Fetched fresh per replay request,
 * never stored.
 * @returns {Promise<string|null>}
 */
export const getRecordingLink = async (callId) => {
  if (!isConfigured() || !callId) return null;
  try {
    const res = await http.get(`/call/${encodeURIComponent(callId)}/mono-recording`, {
      headers: { Authorization: `Bearer ${config.vapi.privateKey}` },
      maxRedirects: 0,
      validateStatus: (status) => status >= 300 && status < 400,
    });
    return res.headers.location || null;
  } catch (err) {
    const reason = err.response?.status || err.code || err.message;
    console.warn(`[vapi] recording link for ${callId} failed (${reason}) — replay plays without audio.`);
    return null;
  }
};
