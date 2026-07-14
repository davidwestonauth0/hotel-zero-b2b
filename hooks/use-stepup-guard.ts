"use client"

import { useEffect, useState } from "react"

export function useStepupGuard(requiredScope: string) {
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    fetch("/api/portal/session-info")
      .then((r) => r.json())
      .then(({ scope, org_id }) => {
        const granted = (scope ?? "").split(" ").filter(Boolean)
        if (!granted.includes(requiredScope)) {
          const loginUrl = new URL("/auth/login", window.location.origin)
          loginUrl.searchParams.set("returnTo", window.location.pathname)
          loginUrl.searchParams.set("scope", `openid offline_access profile email ${requiredScope}`)
          if (org_id) loginUrl.searchParams.set("organization", org_id)
          window.location.href = loginUrl.toString()
          // stay in checking state while navigating
        } else {
          setChecking(false)
        }
      })
      .catch(() => setChecking(false))
  }, [requiredScope])

  return { checking }
}
