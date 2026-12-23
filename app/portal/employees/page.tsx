"use client"

import dynamic from "next/dynamic"
import Link from "next/link"
import { Button } from "@/components/ui/button"

const OrganizationMemberManagement = dynamic(
  () =>
    import("@auth0/universal-components-react").then(
      (m) => m.OrganizationMemberManagement,
    ),
  { ssr: false },
)

export default function PortalEmployeesPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Employee Access</h1>
          <p className="text-sm text-muted-foreground mt-1">
            View employees in your organisation, manage roles, or invite new colleagues.
          </p>
        </div>
        <Link href="/portal/employees/add">
          <Button variant="outline" size="sm">
            Invite Employee
          </Button>
        </Link>
      </div>
      <OrganizationMemberManagement />
    </div>
  )
}
