import { redirect } from "next/navigation"
import Link from "next/link"
import { auth0 } from "@/lib/auth0"
import { ROLES_CLAIM } from "@/lib/roles"
import { PortalSidebar } from "@/components/portal/portal-sidebar"
import { PortalOrgSwitcher } from "@/components/portal/org-switcher"
import { Hotel } from "lucide-react"

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth0.getSession()
  if (!session) redirect("/auth/login?returnTo=/portal")

  const tokenRoles = (session.user[ROLES_CLAIM] as string[] | undefined) ?? []
  if (!tokenRoles.includes("travel-manager"))
    redirect("/?error=portal_access_denied")

  const currentOrganizationId = session.user.org_id as string | undefined
  const currentOrganizationName = session.user.org_name as string | undefined

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top nav */}
      <header className="border-b bg-card h-14 flex items-center px-4 gap-4 shrink-0">
        <Link
          href="/"
          className="flex items-center gap-2 font-bold text-foreground"
        >
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <Hotel className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="hidden sm:inline text-sm">HotelZero Business</span>
        </Link>

        <PortalOrgSwitcher
          currentOrganizationId={currentOrganizationId}
          currentOrganizationName={currentOrganizationName}
          returnTo="/portal"
        />

        <div className="flex-1" />
        <span className="text-sm text-muted-foreground hidden md:block">
          {session.user.name ?? session.user.email}
        </span>
        {/* Plain <a> tag so Next.js never prefetches /auth/logout */}
        <a
          href="/auth/logout"
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          Sign out
        </a>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <PortalSidebar />
        <main className="flex-1 overflow-y-auto p-6 pb-20 md:pb-6">
          {children}
        </main>
      </div>
    </div>
  )
}
