"use client"

import dynamic from "next/dynamic"
import { useRouter } from "next/navigation"

const SsoProviderCreate = dynamic(
  () =>
    import("@auth0/universal-components-react").then(
      (m) => m.SsoProviderCreate,
    ),
  { ssr: false },
)

export default function PortalFederationCreatePage() {
  const router = useRouter()

  return (
    <div className="space-y-6">
      <SsoProviderCreate
        backButton={{
          onClick: () => router.push("/portal/federation"),
        }}
        createAction={{
          onAfter: () => {
            router.push("/portal/federation")
          },
        }}
      />
    </div>
  )
}
