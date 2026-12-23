"use client"

import Link from "next/link"
import { useUser } from "@auth0/nextjs-auth0/client"
import { Button } from "@/components/ui/button"
import { PortalOrgSwitcher } from "@/components/portal/org-switcher"
import { Hotel, User, Settings } from "lucide-react"

export function Header() {
  const { user, isLoading } = useUser()

  return (
    <header className="border-b bg-card">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="flex items-center gap-2 text-xl font-bold text-foreground"
            >
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                <Hotel className="w-6 h-6 text-primary-foreground" />
              </div>
              <span>HotelZero - Business Booker</span>
            </Link>

            {!isLoading && user && (
              <PortalOrgSwitcher
                currentOrganizationId={user.org_id as string | undefined}
                currentOrganizationName={user.org_name as string | undefined}
              />
            )}
          </div>

          <nav className="flex items-center gap-4">
            <Link
              href="/"
              className="text-foreground hover:text-primary transition-colors"
            >
              Hotels
            </Link>

            {!isLoading && (
              <>
                {user ? (
                  <>
                    <Link
                      href="/bookings"
                      className="text-foreground hover:text-primary transition-colors"
                    >
                      My Bookings
                    </Link>

                    <Link
                      href="/profile"
                      className="text-foreground hover:text-primary transition-colors"
                    >
                      Profile
                    </Link>

                    {user.org_id && (
                      <Link
                        href="/portal"
                        className="text-foreground hover:text-primary transition-colors flex items-center gap-1"
                      >
                        <Settings className="w-4 h-4" />
                        <span className="hidden md:inline">Business Portal</span>
                      </Link>
                    )}

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => (window.location.href = "/auth/logout")}
                    >
                      Sign Out
                    </Button>

                    {user.org_id ? (
                      <a
                        href={`/auth/login?organization=${user.org_id}&scope=myprofile openid profile email`}
                      >
                        <Button size="sm" className="gap-2">
                          <User className="w-4 h-4" />
                          {user.name}
                        </Button>
                      </a>
                    ) : (
                      <a
                        href="/auth/login?ext-skip=true&scope=myprofile openid profile email"
                      >
                        <Button size="sm" className="gap-2">
                          <User className="w-4 h-4" />
                          {user.name}
                        </Button>
                      </a>
                    )}
                  </>
                ) : (
                  <>
                    <a href="/auth/login">
                      <Button variant="outline" size="sm">
                        Sign In
                      </Button>
                    </a>
                    <Link href="/auth/register">
                      <Button size="sm">Create Business Account</Button>
                    </Link>
                  </>
                )}
              </>
            )}
          </nav>
        </div>
      </div>
    </header>
  )
}
