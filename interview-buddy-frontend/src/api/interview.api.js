import { api } from "@/api/client"

export const createSession = (payload) => api.post("/interviews", payload)
export const listSessions = () => api.get("/interviews")
export const getSession = (id) => api.get(`/interviews/${id}`)
export const saveTranscript = (id, entries) => api.post(`/interviews/${id}/transcript`, { entries })
export const endSession = (id, payload) => api.post(`/interviews/${id}/end`, payload)
export const submitCode = (id, payload) => api.post(`/interviews/${id}/code`, payload)
