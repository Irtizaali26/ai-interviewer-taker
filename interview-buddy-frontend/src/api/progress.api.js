import { api } from "@/api/client"

export const getProgress = () => api.get("/progress")
