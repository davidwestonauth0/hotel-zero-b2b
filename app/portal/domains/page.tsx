"use client"

import { useCallback } from "react"
import { useRouter } from "next/navigation"
import { DomainTable } from "@auth0/universal-components-react"

// Verified email domains (home realm discovery for enterprise federation),
// backed by the My Organization API.
export default function DomainsPage() {
  const router = useRouter()
  const openProvider = useCallback(
    (provider: { id?: string }) => {
      if (provider.id) router.push(`/portal/federation/${provider.id}`)
    },
    [router],
  )
  const createProvider = useCallback(() => router.push("/portal/federation/create"), [router])

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-1">Domains</h1>
      <p className="text-sm text-muted-foreground mb-6">
        Verify the email domains your employees sign in with and link them to your identity providers.
      </p>
      <DomainTable hideHeader onOpenProvider={openProvider} onCreateProvider={createProvider} />
    </div>
  )
}
