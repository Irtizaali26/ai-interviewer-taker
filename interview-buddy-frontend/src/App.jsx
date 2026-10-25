import { lazy } from "react"
import { BrowserRouter, Routes, Route, useParams } from "react-router-dom"

import { AppShell } from "@/components/layout/AppShell"
import { ProtectedRoute } from "@/components/layout/ProtectedRoute"
import { ROUTES } from "@/config/constants"

import Landing from "@/pages/Landing"
import Login from "@/pages/Login"
import Register from "@/pages/Register"
import OAuthCallback from "@/pages/OAuthCallback"
import NotFound from "@/pages/NotFound"

// Signed-in pages are split into their own chunks: charts (recharts) and the
// voice SDK only download when a page that needs them is opened.
const Dashboard = lazy(() => import("@/pages/Dashboard"))
const InterviewSetup = lazy(() => import("@/pages/InterviewSetup"))
const Interview = lazy(() => import("@/pages/Interview"))
const Report = lazy(() => import("@/pages/Report"))
const Replay = lazy(() => import("@/pages/Replay"))
const History = lazy(() => import("@/pages/History"))
const Profile = lazy(() => import("@/pages/Profile"))

// Forces a full remount of Interview whenever the session id changes, since
// the route pattern is otherwise reused across id-to-id navigation and would
// leak stale local/store state from the previous session into the new page.
const InterviewRoute = () => {
  const { id } = useParams()
  return <Interview key={id} />
}

const App = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path={ROUTES.LANDING}
          element={
            <AppShell>
              <Landing />
            </AppShell>
          }
        />
        <Route
          path={ROUTES.LOGIN}
          element={
            <AppShell>
              <Login />
            </AppShell>
          }
        />
        <Route
          path={ROUTES.REGISTER}
          element={
            <AppShell>
              <Register />
            </AppShell>
          }
        />
        <Route
          path={ROUTES.OAUTH_CALLBACK}
          element={
            <AppShell>
              <OAuthCallback />
            </AppShell>
          }
        />

        <Route element={<ProtectedRoute />}>
          <Route path={ROUTES.DASHBOARD} element={<Dashboard />} />
          <Route path={ROUTES.INTERVIEW_SETUP} element={<InterviewSetup />} />
          <Route path={ROUTES.INTERVIEW} element={<InterviewRoute />} />
          <Route path={ROUTES.REPORT} element={<Report />} />
          <Route path={ROUTES.REPLAY} element={<Replay />} />
          <Route path={ROUTES.HISTORY} element={<History />} />
          <Route path={ROUTES.PROFILE} element={<Profile />} />
        </Route>

        <Route
          path="*"
          element={
            <AppShell>
              <NotFound />
            </AppShell>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App
