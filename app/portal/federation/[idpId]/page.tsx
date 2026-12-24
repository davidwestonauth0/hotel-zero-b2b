"use client"

import dynamic from "next/dynamic"
import { useParams, useRouter } from "next/navigation"

const SsoProviderEdit = dynamic(
  () =>
    import("@auth0/universal-components-react").then((m) => m.SsoProviderEdit),
  { ssr: false },
)

export default function PortalFederationEditPage() {
  const router = useRouter()
  const params = useParams<{ idpId: string }>()
  const idpId = Array.isArray(params.idpId) ? params.idpId[0] : params.idpId

  if (!idpId) return null

  return (
    <div className="space-y-6">
      <SsoProviderEdit
        providerId={idpId}
        backButton={{
          onClick: () => router.push("/portal/federation"),
        }}
      />
    </div>
  )
}
