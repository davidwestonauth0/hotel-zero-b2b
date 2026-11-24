"use client"

import type { ReactNode } from "react"
import { Auth0ComponentProvider } from "@auth0/universal-components-react/rwa"

const domain = process.env.NEXT_PUBLIC_AUTH0_DOMAIN || ""

// Next.js/RWA mode: the components call the My Organization / My Account APIs
// through @auth0/nextjs-auth0's built-in /my-org/* and /me/* route handlers
// (see middleware.ts), so no custom API routes are needed.
export function PortalComponentProvider({ children }: { children: ReactNode }) {
  return (
    <Auth0ComponentProvider
      domain={domain}
      mode="proxy"
      proxyConfig={{ baseUrl: "/" }}
      themeSettings={{ theme: "default", mode: "light" }}
    >
      {children}
    </Auth0ComponentProvider>
  )
}
