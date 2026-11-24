"use client"

import { useCallback, useMemo } from "react"
import { useRouter } from "next/navigation"
import { SsoProviderCreate } from "@auth0/universal-components-react"

export default function FederationCreatePage() {
  const router = useRouter()
  const handleCreate = useCallback(() => router.push("/portal/federation"), [router])
  const createAction = useMemo(() => ({ onAfter: handleCreate }), [handleCreate])

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-6">Add an identity provider</h1>
      <SsoProviderCreate createAction={createAction} />
    </div>
  )
}
