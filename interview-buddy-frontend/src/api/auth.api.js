import { api } from "@/api/client"

export const register = (payload) => api.post("/auth/register", payload)
export const login = (payload) => api.post("/auth/login", payload)
export const me = () => api.get("/auth/me")

/** Full-page redirect target for an OAuth provider — never called via axios. */
export const oauthStartUrl = (provider) =>
  `${import.meta.env.VITE_API_URL}/auth/${provider}`
