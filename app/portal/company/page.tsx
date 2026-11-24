"use client"

import { OrganizationDetailsEdit } from "@auth0/universal-components-react"

// Auth0 Organizations self-service component, backed by the My Organization
// API (read/update:my_org:details).
export default function CompanyDetailsPage() {
  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold mb-1">Company details</h1>
      <p className="text-sm text-muted-foreground mb-6">
        Your organisation&apos;s name and branding, shown on the sign-in page.
      </p>
      <OrganizationDetailsEdit hideHeader />
    </div>
  )
}
