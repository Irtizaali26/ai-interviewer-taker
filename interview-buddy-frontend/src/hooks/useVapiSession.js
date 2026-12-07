import { useCallback, useEffect, useRef } from "react"

import { vapi } from "@/lib/vapi"
import { useInterviewStore } from "@/store/useInterviewStore"
import { toReplayTurns, toTranscriptPairs } from "@/lib/transcriptMapper"
import { saveTranscript, endSession } from "@/api/interview.api"
import { SESSION_STATUS } from "@/config/constants"
import { INTERVIEW_MAX_DURATION_SECONDS } from "@/config/assistantConfig"

// A call that ends within this many seconds of the hard cap is treated as a
// natural, intended completion (VAPI's own maxDurationSeconds cutoff) rather
// than a dropped/interrupted one, even though the user never clicked "End".
const MAX_DURATION_GRACE_SECONDS = 5

/**
 * Wires the VAPI web client's events into useInterviewStore for a single
 * interview session, and persists the transcript + final status exactly once
 * per call — whether it ends cleanly (End button) or drops (error/unmount).
 */
export function useVapiSession(sessionId) {
  const userEndedRef = useRef(false)
  const savedRef = useRef(false)
  const callStartRef = useRef(null)

  const hitMaxDuration = () => {
    if (!callStartRef.current) return false
    const elapsedSeconds = (Date.now() - callStartRef.current) / 1000
    return elapsedSeconds >= INTERVIEW_MAX_DURATION_SECONDS - MAX_DURATION_GRACE_SECONDS
  }

  const persistAndEnd = useCallback(
    async (finalStatus) => {
      if (!sessionId || savedRef.current) return
      savedRef.current = true

      const { transcript, vapiCallId } = useInterviewStore.getState()
      const callStartAt = callStartRef.current

      try {
        await saveTranscript(sessionId, {
          entries: toTranscriptPairs(transcript),
          // Speaker timings for session replay (the backend upgrades these to
          // VAPI's exact timestamps + recording once the call is processed).
          turns: toReplayTurns(transcript, callStartAt),
          ...(callStartAt ? { durationSec: Math.round((Date.now() - callStartAt) / 1000) } : {}),
        })
      } catch (err) {
        console.error("[vapi/session] failed to save transcript", err)
        useInterviewStore.getState().setError("Your transcript may not have saved correctly.")
      }

      try {
        await endSession(sessionId, {
          status: finalStatus,
          ...(vapiCallId ? { vapiCallId } : {}),
        })
      } catch (err) {
        console.error("[vapi/session] failed to end session", err)
        useInterviewStore.getState().setError("The session may not have ended correctly on the server.")
      }
    },
    [sessionId],
  )

  useEffect(() => {
    const onCallStart = () => {
      callStartRef.current = Date.now()
      useInterviewStore.getState().setStatus(SESSION_STATUS.IN_PROGRESS)
    }
    const onSpeechStart = () => useInterviewStore.getState().setSpeaking(true)
    const onSpeechEnd = () => useInterviewStore.getState().setSpeaking(false)
    const onMessage = (message) => {
      if (message.type === "transcript" && message.transcriptType === "final") {
        useInterviewStore.getState().pushTranscriptEntry({
          role: message.role,
          transcript: message.transcript,
          // Arrival time of this final segment — used to estimate how long the
          // candidate spoke (pace feeds the fluency score).
          at: Date.now(),
        })
      }
    }
    const onCallEnd = () => {
      const finalStatus = userEndedRef.current || hitMaxDuration()
        ? SESSION_STATUS.COMPLETED
        : SESSION_STATUS.INTERRUPTED
      useInterviewStore.getState().markEnded(finalStatus)
      persistAndEnd(finalStatus)
    }
    const onError = (err) => {
      console.error("[vapi/session]", err)
      useInterviewStore.getState().setError("The interview connection ran into a problem.")
      useInterviewStore.getState().markEnded(SESSION_STATUS.INTERRUPTED)
      vapi.stop()
      persistAndEnd(SESSION_STATUS.INTERRUPTED)
    }

    const listeners = [
      ["call-start", onCallStart],
      ["speech-start", onSpeechStart],
      ["speech-end", onSpeechEnd],
      ["message", onMessage],
      ["call-end", onCallEnd],
      ["error", onError],
    ]
    listeners.forEach(([event, handler]) => vapi.on(event, handler))

    return () => {
      listeners.forEach(([event, handler]) => vapi.removeListener(event, handler))

      // Defensive: navigating away or unmounting mid-call must not leave the
      // call running or the session stuck at in_progress with no transcript saved.
      // Respect an explicit End click even if VAPI's own call-end hasn't fired yet.
      if (useInterviewStore.getState().status === SESSION_STATUS.IN_PROGRESS) {
        vapi.stop()
        const finalStatus = userEndedRef.current || hitMaxDuration()
          ? SESSION_STATUS.COMPLETED
          : SESSION_STATUS.INTERRUPTED
        useInterviewStore.getState().markEnded(finalStatus)
        persistAndEnd(finalStatus)
      }
    }
  }, [persistAndEnd])

  const start = useCallback(async (assistantConfig) => {
    useInterviewStore.getState().setError(null)
    userEndedRef.current = false
    savedRef.current = false

    const call = await vapi.start(assistantConfig)
    if (call?.id) useInterviewStore.getState().setVapiCallId(call.id)

    // The SDK's internal call object only exists once start() resolves —
    // calling setMuted() any earlier throws "Call object is not available."
    vapi.setMuted(false)
    useInterviewStore.getState().setMuted(false)
  }, [])

  const stop = useCallback(() => {
    userEndedRef.current = true
    vapi.stop()
  }, [])

  const toggleMute = useCallback(() => {
    const next = !vapi.isMuted()
    vapi.setMuted(next)
    useInterviewStore.getState().setMuted(next)
  }, [])

  /**
   * Give the live interviewer extra context mid-call (e.g. a code review) and
   * let it respond aloud. No-op when no call is running.
   */
  const notifyInterviewer = useCallback((content) => {
    if (useInterviewStore.getState().status !== SESSION_STATUS.IN_PROGRESS) return
    try {
      vapi.send({
        type: "add-message",
        message: { role: "system", content },
        triggerResponseEnabled: true,
      })
    } catch (err) {
      console.error("[vapi/session] could not notify the interviewer", err)
    }
  }, [])

  return { start, stop, toggleMute, notifyInterviewer }
}
