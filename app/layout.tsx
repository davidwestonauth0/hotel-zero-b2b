import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import { Auth0Provider } from "@auth0/nextjs-auth0/client"
import { PortalComponentProvider } from "@/components/portal/component-provider"
import { AgentDialog } from "@/components/agent/agent-dialog"
import { AuthenticatedSessionDebug } from "@/components/authenticated-session-debug"
import "./globals.css"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "HotelZero - Find Your Perfect Hotel",
  description: "Book quality hotels across the UK with HotelZero",
  generator: "v0.app",
  icons: {
    icon: [{ url: "/b2b-logo.svg", type: "image/svg+xml" }],
    shortcut: "/b2b-logo.svg",
    apple: "/b2b-logo.svg",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`${inter.className} font-sans antialiased`}>
        <Auth0Provider>
          <PortalComponentProvider>
            {children}
            <AgentDialog />
            <AuthenticatedSessionDebug />
          </PortalComponentProvider>
        </Auth0Provider>
      </body>
    </html>
  )
}
