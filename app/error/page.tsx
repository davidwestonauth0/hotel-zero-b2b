import Link from "next/link"
import { Hotel, AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

const KNOWN_ERRORS: Record<string, { title: string; description: string }> = {
  "client requires organization membership": {
    title: "Organisation access required",
    description:
      "Your account is not a member of any HotelZero Business organisation. Contact your travel manager to receive an invitation.",
  },
  "access_denied": {
    title: "Access denied",
    description: "You do not have permission to access this application.",
  },
  "unauthorized": {
    title: "Unauthorised",
    description: "Authentication failed. Please try signing in again.",
  },
}

function resolveError(raw: string | null): { title: string; description: string } {
  if (!raw) {
    return {
      title: "Authentication error",
      description: "Something went wrong during sign-in. Please try again.",
    }
  }

  const lower = raw.toLowerCase()
  for (const [key, value] of Object.entries(KNOWN_ERRORS)) {
    if (lower.includes(key.toLowerCase())) return value
  }

  return {
    title: "Authentication error",
    description: raw,
  }
}

export default async function ErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; cause?: string }>
}) {
  const { error, cause } = await searchParams
  const { title, description } = resolveError(error ?? null)

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b bg-card py-4 px-6">
        <Link href="/" className="flex items-center gap-2 font-bold text-foreground w-fit">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <Hotel className="w-4 h-4 text-primary-foreground" />
          </div>
          <span>HotelZero Business</span>
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4">
        <div className="max-w-md w-full space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-destructive/10 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-destructive" />
            </div>
            <h1 className="text-2xl font-bold">{title}</h1>
          </div>

          <Alert variant="destructive">
            <AlertDescription>{description}</AlertDescription>
          </Alert>

          {cause && (
            <div className="rounded-md border bg-muted/50 px-4 py-3 space-y-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Error detail</p>
              <p className="text-sm font-mono text-foreground break-all">{cause}</p>
            </div>
          )}

          <div className="flex gap-3">
            <Button asChild>
              <Link href="/auth/login">Try again</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/">Go home</Link>
            </Button>
          </div>
        </div>
      </main>
    </div>
  )
}
