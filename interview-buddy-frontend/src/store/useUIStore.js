import { create } from "zustand"

export const useUIStore = create((set) => ({
  theme: "light",
  toasts: [],
  setTheme: (theme) => {
    document.documentElement.classList.toggle("dark", theme === "dark")
    set({ theme })
  },
  toggleTheme: () =>
    set((s) => {
      const next = s.theme === "dark" ? "light" : "dark"
      document.documentElement.classList.toggle("dark", next === "dark")
      return { theme: next }
    }),
  pushToast: (toast) =>
    set((s) => ({ toasts: [...s.toasts, { id: Date.now(), ...toast }] })),
  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}))
