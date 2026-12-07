import { create } from "zustand"

const SESSION_KEY = "smartprep.auth"

const loadPersisted = () => {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : { user: null, token: null }
  } catch {
    return { user: null, token: null }
  }
}

const persist = (user, token) => {
  try {
    if (token) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ user, token }))
    } else {
      sessionStorage.removeItem(SESSION_KEY)
    }
  } catch {
    // sessionStorage unavailable (e.g. private browsing) — auth still works in memory
  }
}

const persisted = loadPersisted()

export const useAuthStore = create((set) => ({
  user: persisted.user,
  token: persisted.token,
  setAuth: (user, token) => {
    persist(user, token)
    set({ user, token })
  },
  logout: () => {
    persist(null, null)
    set({ user: null, token: null })
  },
}))
