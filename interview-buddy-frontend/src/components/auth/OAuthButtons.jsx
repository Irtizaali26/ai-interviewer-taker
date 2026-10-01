import { Button } from "@/components/ui/button"
import { oauthStartUrl } from "@/api/auth.api"

const OAUTH_REDIRECT_KEY = "smartprep.oauth_redirect"

const GithubIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
    <path d="M12 .5C5.73.5.5 5.73.5 12c0 5.09 3.29 9.4 7.86 10.93.57.1.78-.25.78-.55 0-.27-.01-1.17-.02-2.13-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.04-.72.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.75 2.69 1.25 3.34.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 5.73 0c2.19-1.49 3.15-1.18 3.15-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.07.78 2.15 0 1.55-.01 2.8-.01 3.18 0 .3.2.66.79.55A11.5 11.5 0 0 0 23.5 12C23.5 5.73 18.27.5 12 .5Z" />
  </svg>
)

const GoogleIcon = (props) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.28 1.48-1.13 2.73-2.4 3.58v2.98h3.88c2.27-2.09 3.54-5.17 3.54-8.8z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.88-2.98c-1.08.72-2.45 1.16-4.05 1.16-3.11 0-5.75-2.1-6.69-4.93H1.3v3.09C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.31 14.34A7.19 7.19 0 0 1 4.9 12c0-.81.14-1.6.4-2.34V6.57H1.3A11.99 11.99 0 0 0 0 12c0 1.93.46 3.76 1.3 5.43l4.01-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.76 0 3.35.61 4.6 1.8l3.44-3.44C17.94 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.3 6.57l4.01 3.09c.94-2.83 3.58-4.91 6.69-4.91z"
    />
  </svg>
)

const providers = [
  { id: "google", label: "Continue with Google", Icon: GoogleIcon },
  { id: "github", label: "Continue with GitHub", Icon: GithubIcon },
]

/**
 * @param {{ redirectTo?: string }} props - path to return to after a
 *   successful OAuth sign-in (stashed in sessionStorage — router state can't
 *   survive the full-page redirect through the provider).
 */
export function OAuthButtons({ redirectTo }) {
  const startOAuth = (provider) => {
    if (redirectTo) {
      sessionStorage.setItem(OAUTH_REDIRECT_KEY, redirectTo)
    }
    window.location.assign(oauthStartUrl(provider))
  }

  return (
    <div className="flex flex-col gap-2">
      {providers.map(({ id, label, Icon }) => (
        <Button
          key={id}
          type="button"
          variant="outline"
          onClick={() => startOAuth(id)}
        >
          <Icon className="size-4" />
          {label}
        </Button>
      ))}
    </div>
  )
}

export { OAUTH_REDIRECT_KEY }
