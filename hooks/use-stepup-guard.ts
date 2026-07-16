"use client"

import { useEffect, useState } from "react"

export function useStepupGuard(requiredScope: string) {
  const [checking, setChecking] = useState(true)
  const [unauthorized] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [orgRole, setOrgRole] = useState<string | null>(null)

  useEffect(() => {
    fetch("/api/portal/session-info")
      .then((r) => r.json())
      .then(({ scope, org_id, sub, orgRole: role }) => {
        setUserId(sub ?? null)
        setOrgRole(role ?? null)
        const granted = (scope ?? "").split(" ").filter(Boolean)
        if (!granted.includes(requiredScope)) {
          const loginUrl = new URL("/auth/login", window.location.origin)
          loginUrl.searchParams.set("returnTo", window.location.pathname)
          loginUrl.searchParams.set("scope", `openid offline_access profile email ${requiredScope}`)
          if (org_id) loginUrl.searchParams.set("organization", org_id)
          window.location.href = loginUrl.toString()
        } else {
          setChecking(false)
        }
      })
      .catch(() => setChecking(false))
  }, [requiredScope])

  return { checking, unauthorized, userId, orgRole }
}
