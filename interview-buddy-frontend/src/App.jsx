import { BrowserRouter, Routes, Route, useParams } from "react-router-dom"

import { AppShell } from "@/components/layout/AppShell"
import { ProtectedRoute } from "@/components/layout/ProtectedRoute"
import { ROUTES } from "@/config/constants"

import Landing from "@/pages/Landing"
import Login from "@/pages/Login"
import Register from "@/pages/Register"
import OAuthCallback from "@/pages/OAuthCallback"
import Dashboard from "@/pages/Dashboard"
import InterviewSetup from "@/pages/InterviewSetup"
import Interview from "@/pages/Interview"
import Report from "@/pages/Report"
import Profile from "@/pages/Profile"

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
          <Route path={ROUTES.PROFILE} element={<Profile />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
