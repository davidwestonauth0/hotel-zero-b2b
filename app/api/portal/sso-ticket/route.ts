import { NextResponse } from "next/server"
import { auth0 } from "@/lib/auth0"
import { createSsoTicket, getOrganizationConnections } from "@/lib/auth0-management"

export async function POST(req: Request) {
  const session = await auth0.getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const orgId = session.user.org_id as string | undefined
  if (!orgId) return NextResponse.json({ error: "No organisation" }, { status: 403 })

  try {
    let connectionId: string | undefined
    try {
      const body = await req.json()
      connectionId = body.connectionId
    } catch {}

    if (!connectionId) {
      // If an enterprise connection already exists, use it — avoids 409 on connection_config
      const connections = await getOrganizationConnections(orgId)
      const existing = (connections ?? []).find((c: any) => c.connection?.strategy !== "auth0")
      connectionId = existing?.connection?.id
    }

    const ticket = await createSsoTicket(orgId, connectionId)
    return NextResponse.json({ ticket_url: ticket.ticket })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
