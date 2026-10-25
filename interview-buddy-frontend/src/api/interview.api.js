import { api } from "@/api/client"

export const createSession = (payload) => api.post("/interviews", payload)
/** @param {{ type?: string, status?: string, sort?: "newest"|"oldest", page?: number, limit?: number }} [params] */
export const listSessions = (params) => api.get("/interviews", { params })
export const getSession = (id) => api.get(`/interviews/${id}`)
export const deleteSession = (id) => api.delete(`/interviews/${id}`)
export const getReplay = (id) => api.get(`/interviews/${id}/replay`)
/** @param {{ entries: object[], turns?: object[], durationSec?: number }} payload */
export const saveTranscript = (id, payload) => api.post(`/interviews/${id}/transcript`, payload)
export const endSession = (id, payload) => api.post(`/interviews/${id}/end`, payload)
export const submitCode = (id, payload) => api.post(`/interviews/${id}/code`, payload)
