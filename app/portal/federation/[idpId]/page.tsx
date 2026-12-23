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
  const params = useParams<{ id: string }>()
  const id = Array.isArray(params.id) ? params.id[0] : params.id

  return (
    <div className="space-y-6">
      <SsoProviderEdit
        providerId={id}
        backButton={{
          onClick: () => router.push("/portal/federation"),
        }}
      />
    </div>
  )
}
