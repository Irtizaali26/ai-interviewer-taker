import axios from "axios"
import { useAuthStore } from "@/store/useAuthStore"

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: false,
})

// Attach JWT on every request
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Normalise errors so callers always get a clean message
api.interceptors.response.use(
  (res) => res.data.data, // unwrap axios's res.data, then the { success, data } envelope
  (error) => {
    const message =
      error.response?.data?.error || "Something went wrong. Please try again."
    if (error.response?.status === 401) {
      useAuthStore.getState().logout()
    }
    return Promise.reject(new Error(message))
  },
)
