import { NextResponse } from "next/server"
import { auth0 } from "@/lib/auth0"
import {
  getOrganizationConnections,
  createSAMLConnection,
  createOIDCConnection,
} from "@/lib/auth0-management"

export async function GET() {
  const session = await auth0.getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const orgId = session.user.org_id as string | undefined
  if (!orgId) return NextResponse.json({ error: "No organisation" }, { status: 403 })

  try {
    const connections = await getOrganizationConnections(orgId)
    return NextResponse.json(connections)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const session = await auth0.getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const orgId = session.user.org_id as string | undefined
  if (!orgId) return NextResponse.json({ error: "No organisation" }, { status: 403 })

  const body = await req.json()
  const { type, name } = body

  try {
    let conn
    if (type === "saml") {
      const { signInUrl, x509cert } = body
      if (!signInUrl || !x509cert) return NextResponse.json({ error: "signInUrl and x509cert required for SAML" }, { status: 400 })
      conn = await createSAMLConnection({ name, signInUrl, x509cert, orgId })
    } else if (type === "oidc") {
      const { discoveryUrl, clientId: oidcClientId, clientSecret } = body
      if (!discoveryUrl || !oidcClientId || !clientSecret) {
        return NextResponse.json({ error: "discoveryUrl, clientId, clientSecret required for OIDC" }, { status: 400 })
      }
      conn = await createOIDCConnection({ name, discoveryUrl, clientId: oidcClientId, clientSecret, orgId })
    } else {
      return NextResponse.json({ error: "type must be 'saml' or 'oidc'" }, { status: 400 })
    }
    return NextResponse.json(conn, { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
