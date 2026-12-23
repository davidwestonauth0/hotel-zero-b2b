"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Building2,
  Globe,
  Users,
  KeyRound,
  ShieldCheck,
  Hotel,
  ArrowLeft,
  ExternalLink,
} from "lucide-react"

const HOSTED_B2B_PORTAL_URL =
  "https://login.hotelzero.westondemos.co.uk/portals/b2b-portal/pages/organization"

const NAV_ITEMS = [
  { href: "/portal", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/portal/company", label: "Company", icon: Building2 },
  { href: "/portal/domains", label: "Verified Domains", icon: Globe },
  { href: "/portal/employees", label: "Employees", icon: Users },
  { href: "/portal/federation", label: "SSO & Federation", icon: KeyRound },
  { href: "/portal/hotel-policies", label: "Hotel Policies", icon: Hotel },
  { href: "/portal/security", label: "Security & Agents", icon: ShieldCheck },
]

export function PortalSidebar() {
  const pathname = usePathname()

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col w-60 border-r bg-card shrink-0">
        <div className="p-4 border-b">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Portal
          </p>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon, exact }) => {
            const active = exact ? pathname === href : pathname.startsWith(href)
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {label}
              </Link>
            )
          })}
        </nav>

        <div className="p-3 border-t space-y-1">
          <a
            href={HOSTED_B2B_PORTAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <ExternalLink className="w-4 h-4 shrink-0" />
            Hosted B2B Portal
          </a>
          <Link
            href="/"
            className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            Back to HotelZero
          </Link>
        </div>
      </aside>

      {/* Mobile bottom bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 border-t bg-card flex z-40">
        {NAV_ITEMS.map(({ href, label, icon: Icon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={`flex-1 flex flex-col items-center py-2 text-[10px] font-medium gap-1 ${
                active ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[56px]">{label.split(" ")[0]}</span>
            </Link>
          )
        })}
      </nav>
    </>
  )
}
