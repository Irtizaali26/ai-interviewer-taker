import { create } from "zustand"
import { SESSION_STATUS } from "@/config/constants"

export const useInterviewStore = create((set) => ({
  sessionId: null,
  status: SESSION_STATUS.CREATED,
  speaking: false,
  muted: false,
  error: null,
  vapiCallId: null,
  // Raw role-tagged VAPI turns, in arrival order — { role, transcript }.
  // Paired into { order, question, answerText } only at save time.
  transcript: [],
  setSession: (id) =>
    set({
      sessionId: id,
      status: SESSION_STATUS.CREATED,
      speaking: false,
      transcript: [],
      muted: false,
      error: null,
      vapiCallId: null,
    }),
  setStatus: (status) => set({ status }),
  setSpeaking: (speaking) => set({ speaking }),
  setMuted: (muted) => set({ muted }),
  setError: (error) => set({ error }),
  setVapiCallId: (vapiCallId) => set({ vapiCallId }),
  pushTranscriptEntry: (entry) =>
    set((s) => ({ transcript: [...s.transcript, entry] })),
  hydrateTranscript: (entries) => set({ transcript: entries }),
  markEnded: (status = SESSION_STATUS.COMPLETED) =>
    set({ status, speaking: false }),
  reset: () =>
    set({
      sessionId: null,
      status: SESSION_STATUS.CREATED,
      speaking: false,
      muted: false,
      error: null,
      vapiCallId: null,
      transcript: [],
    }),
}))
