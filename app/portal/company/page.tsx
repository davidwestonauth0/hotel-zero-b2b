"use client"

import dynamic from "next/dynamic"

const OrganizationDetailsEdit = dynamic(
  () =>
    import("@auth0/universal-components-react").then(
      (m) => m.OrganizationDetailsEdit,
    ),
  { ssr: false },
)

export default function PortalCompanyPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Company Details</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your organisation&apos;s display name, branding, and corporate identity.
        </p>
      </div>
      <OrganizationDetailsEdit />
    </div>
  )
}
