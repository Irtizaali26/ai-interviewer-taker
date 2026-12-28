// Session replay (Module 6). Builds the timeline the Replay page plays back:
// spoken turns with start/end seconds, plus the call recording when VAPI has one.
//
// VAPI only keeps call history for a limited window, so the artifact is copied
// onto the session shortly after the call ends (captureAfterCall). Older or
// uncaptured sessions fall back to the browser-captured timings, and sessions
// from before replay existed get an estimated timeline from their transcript.

import { InterviewSession, ReportCard, Transcript } from "../models/index.js";
import { REPLAY_SOURCES } from "../constants/index.js";
import * as vapi from "./vapi.service.js";
import { findOwnedSession } from "./sessionAccess.service.js";
import {
  estimateTurnsFromTranscript,
  timelineDuration,
  turnsFromVapiMessages,
} from "../utils/replayTimeline.js";

// VAPI finishes processing the recording a few seconds after the call ends.
const CAPTURE_DELAYS_MS = [8000, 20000, 60000];

const inFlight = new Map();

/**
 * Copy the VAPI artifact onto the session. Resolves true once a recording was
 * stored, false when VAPI had nothing (yet) — the caller may retry.
 */
export const captureFromVapi = async (sessionId) => {
  const key = String(sessionId);
  if (inFlight.has(key)) return inFlight.get(key);

  const work = (async () => {
    const session = await InterviewSession.findById(sessionId).select("vapiCallId replay");
    if (!session?.vapiCallId || session.replay?.source === REPLAY_SOURCES.VAPI) {
      return Boolean(session?.replay?.recordingUrl);
    }

    const artifact = await vapi.getCallArtifact(session.vapiCallId);
    const turns = turnsFromVapiMessages(artifact?.messages);
    if (!artifact?.ended || !turns.length) return false;

    // updateOne (not save) so a session deleted meanwhile stays deleted.
    await InterviewSession.updateOne(
      { _id: session._id },
      {
        $set: {
          replay: {
            source: REPLAY_SOURCES.VAPI,
            recordingUrl: artifact.recordingUrl ?? undefined,
            durationSec: timelineDuration(turns, artifact.durationSec),
            turns,
            capturedAt: new Date(),
          },
        },
      },
    );
    return Boolean(artifact.recordingUrl);
  })();

  inFlight.set(key, work);
  try {
    return await work;
  } finally {
    inFlight.delete(key);
  }
};

/** Fire-and-forget capture with retries; never throws (called from endSession). */
export const captureAfterCall = (sessionId) => {
  if (!vapi.isConfigured()) return;

  const attempt = async (index) => {
    try {
      if (await captureFromVapi(sessionId)) return;
    } catch (err) {
      console.error("[replay] capture attempt failed", err);
    }
    if (index + 1 < CAPTURE_DELAYS_MS.length) {
      setTimeout(() => attempt(index + 1), CAPTURE_DELAYS_MS[index + 1]).unref?.();
    }
  };
  setTimeout(() => attempt(0), CAPTURE_DELAYS_MS[0]).unref?.();
};

/**
 * The replay timeline for a session the user owns.
 * @returns {Promise<{ session: object, replay: { source: string, recordingUrl: string|null, durationSec: number, turns: object[] }, reportScore: number|null }>}
 */
export const getReplay = async (userId, sessionId) => {
  let session = await findOwnedSession(userId, sessionId);

  // Late capture: the background retries may have run out before VAPI was
  // ready, or the server restarted in between. One more try, still in-window.
  if (
    session.vapiCallId &&
    session.replay?.source !== REPLAY_SOURCES.VAPI &&
    vapi.isWithinHistoryWindow(session.endTime ?? session.createdAt)
  ) {
    await captureFromVapi(session._id);
    session = await findOwnedSession(userId, sessionId);
  }

  let replay;
  if (session.replay?.turns?.length) {
    // The stored URL is in VAPI's private storage (400 for players); swap it
    // for a fresh presigned link. Past the history window VAPI has deleted
    // the call, so the replay runs as text only.
    let recordingUrl = null;
    if (
      session.replay.recordingUrl &&
      session.vapiCallId &&
      vapi.isWithinHistoryWindow(session.endTime ?? session.createdAt)
    ) {
      recordingUrl = await vapi.getRecordingLink(session.vapiCallId);
    }
    replay = {
      source: session.replay.source,
      recordingUrl,
      durationSec: timelineDuration(session.replay.turns, session.replay.durationSec),
      turns: session.replay.turns,
    };
  } else {
    const transcript = await Transcript.find({ session: session._id }).sort({ order: 1 }).lean();
    const turns = estimateTurnsFromTranscript(transcript);
    replay = {
      source: REPLAY_SOURCES.ESTIMATED,
      recordingUrl: null,
      durationSec: timelineDuration(turns, 0),
      turns,
    };
  }

  const report = await ReportCard.findOne({ session: session._id }).select("overallScore").lean();

  return {
    session: {
      _id: session._id,
      type: session.type,
      persona: session.persona,
      difficulty: session.difficulty,
      status: session.status,
      createdAt: session.createdAt,
      startTime: session.startTime,
      endTime: session.endTime,
    },
    replay,
    reportScore: report?.overallScore ?? null,
  };
};
