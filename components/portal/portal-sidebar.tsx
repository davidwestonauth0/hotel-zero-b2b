"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import {
  Users,
  Building2,
  Shield,
  CreditCard,
  HelpCircle,
  BarChart3,
  Home,
  MessageSquare,
  LockKeyhole,
  Globe,
} from "lucide-react"

const navItems = [
  { href: "/portal/employees", label: "Manage employees", icon: Users },
  { href: "/portal/booking-allowances", label: "Booking allowances", icon: BarChart3, stub: true },
  { href: "/portal/card-management", label: "Card management", icon: CreditCard, stub: true },
  { href: "/portal/employee-questions", label: "Employee questions", icon: HelpCircle, stub: true },
  { href: "/portal/company", label: "Company details", icon: Building2 },
  { href: "/portal/federation", label: "Security & federation", icon: Shield },
  { href: "/portal/domains", label: "Domains", icon: Globe },
  { href: "/portal/security", label: "Security policies", icon: LockKeyhole },
]

const iconNavItems = [
  { href: "/", label: "Back to booking", icon: Home },
  { href: "/portal/employees", label: "Manage employees", icon: Users },
  { href: "/portal/company", label: "Company details", icon: Building2 },
  { href: "/portal/federation", label: "Security & federation", icon: Shield },
  { href: "/portal/security", label: "Security policies", icon: LockKeyhole },
  { href: "/portal/employee-questions", label: "Employee questions", icon: MessageSquare, stub: true },
]

export function PortalSidebar() {
  const pathname = usePathname()

  return (
    <>
      {/* Icon-only sidebar for narrow viewports */}
      <aside className="hidden md:flex lg:hidden flex-col w-16 border-r bg-card min-h-screen pt-4 items-center gap-4">
        {iconNavItems.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href) && href !== "/"
          return (
            <Link
              key={href}
              href={href}
              title={label}
              className={cn(
                "flex items-center justify-center w-10 h-10 rounded-lg transition-colors",
                active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon className="w-5 h-5" />
            </Link>
          )
        })}
      </aside>

      {/* Full sidebar for large viewports */}
      <aside className="hidden lg:flex flex-col w-56 border-r bg-card min-h-screen pt-6">
        <nav className="flex flex-col gap-1 px-3">
          {navItems.map(({ href, label, icon: Icon, stub }) => {
            const active = pathname.startsWith(href)
            return (
              <Link
                key={href}
                href={stub ? "#" : href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
                  active && !stub
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  stub && "opacity-50 cursor-not-allowed"
                )}
                onClick={stub ? (e) => e.preventDefault() : undefined}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {label}
                {stub && (
                  <span className="ml-auto text-[10px] bg-muted-foreground/20 text-muted-foreground rounded px-1">
                    soon
                  </span>
                )}
              </Link>
            )
          })}
        </nav>
      </aside>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t z-40 flex justify-around px-2 py-2">
        {iconNavItems.slice(0, 5).map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href) && href !== "/"
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex flex-col items-center gap-1 text-xs p-1",
                active ? "text-primary" : "text-muted-foreground"
              )}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-[56px] text-center">{label.split(" ")[0]}</span>
            </Link>
          )
        })}
      </nav>
    </>
  )
}
