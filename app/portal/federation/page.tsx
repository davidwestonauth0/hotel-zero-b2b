"use client"

import dynamic from "next/dynamic"
import { useRouter } from "next/navigation"
import type { IdpKnownResponse } from "@auth0/universal-components-react"

const SsoProviderTable = dynamic(
  () =>
    import("@auth0/universal-components-react").then((m) => m.SsoProviderTable),
  { ssr: false },
)

export default function PortalFederationPage() {
  const router = useRouter()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">SSO &amp; Federation</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Connect your corporate identity provider (Okta, Entra ID, SAML, OIDC) so employees sign in with work credentials.
        </p>
      </div>
      <SsoProviderTable
        createAction={{
          onAfter: () => router.push("/portal/federation/create"),
        }}
        editAction={{
          onAfter: (provider: IdpKnownResponse) =>
            router.push(`/portal/federation/${provider.id}`),
        }}
      />
    </div>
  )
}
