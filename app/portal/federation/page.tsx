"use client"

import { useCallback, useMemo } from "react"
import { useRouter } from "next/navigation"
import { SsoProviderTable, type IdpKnownResponse } from "@auth0/universal-components-react"

// Enterprise federation self-service (SAML/OIDC), backed by the My
// Organization API: org admins configure their own IdP without us building
// any protocol UI.
export default function FederationPage() {
  const router = useRouter()

  const handleCreate = useCallback(() => router.push("/portal/federation/create"), [router])
  const handleEdit = useCallback(
    (provider: IdpKnownResponse) => router.push(`/portal/federation/${provider.id}`),
    [router],
  )
  const createAction = useMemo(() => ({ onAfter: handleCreate }), [handleCreate])
  const editAction = useMemo(() => ({ onAfter: handleEdit }), [handleEdit])

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-1">Security &amp; federation</h1>
      <p className="text-sm text-muted-foreground mb-6">
        Connect your company identity provider so employees sign in with their work account.
      </p>
      <SsoProviderTable createAction={createAction} editAction={editAction} />
    </div>
  )
}
