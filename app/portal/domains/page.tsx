"use client"

import dynamic from "next/dynamic"

const DomainTable = dynamic(
  () =>
    import("@auth0/universal-components-react").then((m) => m.DomainTable),
  { ssr: false },
)

export default function PortalDomainsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Verified Domains</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Verify your corporate email domains so employees are automatically routed to your SSO provider.
        </p>
      </div>
      <DomainTable />
    </div>
  )
}
