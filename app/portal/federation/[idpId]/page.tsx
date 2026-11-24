"use client"

import { useCallback, useMemo } from "react"
import { useParams, useRouter } from "next/navigation"
import { SsoProviderEdit } from "@auth0/universal-components-react"

export default function FederationEditPage() {
  const router = useRouter()
  const idpId = useParams().idpId as string

  const back = useCallback(() => router.push("/portal/federation"), [router])
  const updateAction = useMemo(() => ({ onAfter: back }), [back])
  const deleteAction = useMemo(() => ({ onAfter: back }), [back])
  const deleteFromOrganizationAction = useMemo(() => ({ onAfter: back }), [back])

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-6">Edit identity provider</h1>
      <SsoProviderEdit
        providerId={idpId}
        sso={{ updateAction, deleteAction, deleteFromOrganizationAction }}
        backButton={{ onClick: back }}
      />
    </div>
  )
}
