import { api } from "@/api/client"

export const getReport = (sessionId) => api.get(`/reports/${sessionId}`)
export const regenerateReport = (sessionId) => api.post(`/reports/${sessionId}/regenerate`)
