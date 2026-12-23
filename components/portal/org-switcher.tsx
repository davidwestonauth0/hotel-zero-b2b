"use client"

import dynamic from "next/dynamic"
import { useRouter } from "next/navigation"

const OrganizationSwitcher = dynamic(
  () =>
    import("@auth0/universal-components-react").then(
      (m) => m.OrganizationSwitcher,
    ),
  { ssr: false },
)

export function PortalOrgSwitcher({
  currentOrganizationId,
  currentOrganizationName,
  returnTo,
}: {
  currentOrganizationId?: string
  currentOrganizationName?: string
  returnTo?: string
}) {
  const router = useRouter()

  return (
    <div className="w-56">
      <OrganizationSwitcher
        currentOrganizationId={currentOrganizationId}
        currentOrganizationName={currentOrganizationName}
        onSwitchOrganization={(organization) => {
          const target =
            returnTo ?? `${window.location.pathname}${window.location.search}`
          const params = new URLSearchParams({
            organization: organization.id,
            returnTo: target,
          })
          window.location.assign(`/auth/login?${params.toString()}`)
        }}
        onCreateOrganization={() => router.push("/auth/register")}
        customMessages={{
          trigger_placeholder: "Switch organisation",
          create_button_text: "Register another company",
        }}
      />
    </div>
  )
}
