"use client"

import { useEffect, useState } from "react"

export function useStepupGuard(requiredScope: string) {
  const [checking, setChecking] = useState(true)
  const [unauthorized, setUnauthorized] = useState(false)
  const attemptKey = `stepup_attempted_${requiredScope}`

  useEffect(() => {
    fetch("/api/portal/session-info")
      .then((r) => r.json())
      .then(({ scope, org_id }) => {
        const granted = (scope ?? "").split(" ").filter(Boolean)
        console.log(`[stepup:${requiredScope}] granted scopes:`, granted)
        console.log(`[stepup:${requiredScope}] has scope:`, granted.includes(requiredScope))
        if (!granted.includes(requiredScope)) {
          const alreadyAttempted = sessionStorage.getItem(attemptKey) === "1"
          if (alreadyAttempted) {
            setUnauthorized(true)
            setChecking(false)
          } else {
            sessionStorage.setItem(attemptKey, "1")
            const loginUrl = new URL("/auth/login", window.location.origin)
            loginUrl.searchParams.set("returnTo", window.location.pathname)
            loginUrl.searchParams.set("scope", `openid offline_access profile email ${requiredScope}`)
            if (org_id) loginUrl.searchParams.set("organization", org_id)
            window.location.href = loginUrl.toString()
          }
        } else {
          sessionStorage.removeItem(attemptKey)
          setChecking(false)
        }
      })
      .catch(() => setChecking(false))
  }, [requiredScope])

  return { checking, unauthorized }
}
