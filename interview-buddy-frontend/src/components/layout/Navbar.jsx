import { useEffect, useState } from "react"
import { NavLink } from "react-router-dom"
import { ChevronDown, History, LayoutDashboard, LogOut, Menu, Mic, Sparkles, User as UserIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/store/useAuthStore"
import { ROUTES } from "@/config/constants"

const navItems = [
  { label: "Dashboard", to: ROUTES.DASHBOARD, icon: LayoutDashboard },
  { label: "New Interview", to: ROUTES.INTERVIEW_SETUP, icon: Mic },
  { label: "History", to: ROUTES.HISTORY, icon: History },
  { label: "Profile", to: ROUTES.PROFILE, icon: UserIcon },
]

function getInitials(name) {
  if (!name) return null
  const parts = name.trim().split(/\s+/)
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("")
}

export function Navbar() {
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  const initials = getInitials(user?.name)

  return (
    <header
      className={cn(
        // Deep-blue chrome bar built from the --primary token (see .bg-nav-glass
        // in index.css) — a persistent brand-blue bar, not neutral dark/black.
        "sticky top-0 z-40 h-16 w-full bg-nav-glass text-primary-foreground shadow-sm transition-shadow duration-200",
        scrolled && "shadow-md",
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <NavLink
          to={user ? ROUTES.DASHBOARD : ROUTES.LANDING}
          className="group flex items-center gap-2"
        >
          <span className="flex size-7 items-center justify-center rounded-lg bg-primary-foreground/15 text-primary-foreground shadow-sm ring-1 ring-primary-foreground/20 transition-transform duration-200 group-hover:scale-105">
            <Sparkles className="size-4" aria-hidden="true" />
          </span>
          <span className="text-base font-semibold tracking-tight text-primary-foreground">SmartPrep</span>
        </NavLink>

        {user ? (
          <>
            <nav className="hidden items-center gap-1 md:flex">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-all duration-200",
                      isActive
                        ? "bg-primary-foreground/15 text-primary-foreground shadow-sm"
                        : "text-primary-foreground/70 hover:-translate-y-0.5 hover:bg-primary-foreground/10 hover:text-primary-foreground",
                    )
                  }
                >
                  <item.icon className="size-4" aria-hidden="true" />
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="flex items-center gap-1.5">
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label="Open navigation menu"
                  className="flex size-9 items-center justify-center rounded-full text-primary-foreground/80 transition-colors hover:bg-primary-foreground/10 hover:text-primary-foreground md:hidden"
                >
                  <Menu className="size-5" aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="min-w-44">
                  {navItems.map((item) => (
                    <DropdownMenuItem key={item.to} render={<NavLink to={item.to} />}>
                      <item.icon className="size-4" aria-hidden="true" />
                      {item.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label="User menu"
                  className="flex items-center gap-1.5 rounded-full p-0.5 pr-1.5 ring-1 ring-transparent transition-all hover:bg-primary-foreground/10 data-popup-open:bg-primary-foreground/10 data-popup-open:ring-primary-foreground/20 sm:pr-2"
                >
                  <span className="flex size-8 items-center justify-center rounded-full bg-primary-foreground/15 text-xs font-semibold text-primary-foreground">
                    {initials ?? <UserIcon className="size-4" aria-hidden="true" />}
                  </span>
                  <ChevronDown className="hidden size-3.5 text-primary-foreground/70 sm:block" aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-48">
                  {user.name && (
                    // Base UI throws if a GroupLabel renders outside a Group.
                    <DropdownMenuGroup>
                      <DropdownMenuLabel className="flex flex-col gap-0.5 py-1.5 text-foreground">
                        <span className="truncate text-sm font-medium">{user.name}</span>
                        <span className="truncate text-xs font-normal text-muted-foreground">{user.email}</span>
                      </DropdownMenuLabel>
                    </DropdownMenuGroup>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem render={<NavLink to={ROUTES.PROFILE} />}>
                    <UserIcon className="size-4" aria-hidden="true" />
                    Profile
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout} variant="destructive">
                    <LogOut className="size-4" aria-hidden="true" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              className="text-primary-foreground/85 hover:bg-primary-foreground/10 hover:text-primary-foreground"
              render={<NavLink to={ROUTES.LOGIN} />}
            >
              Log in
            </Button>
            <Button
              className="bg-primary-foreground! text-primary! shadow-sm hover:bg-primary-foreground/90!"
              render={<NavLink to={ROUTES.REGISTER} />}
            >
              Get Started
            </Button>
          </div>
        )}
      </div>
    </header>
  )
}
