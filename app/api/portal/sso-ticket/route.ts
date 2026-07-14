import { NextResponse } from "next/server"
import { auth0 } from "@/lib/auth0"
import { createSsoTicket, getOrganizationConnections } from "@/lib/auth0-management"

export async function POST() {
  const session = await auth0.getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const orgId = session.user.org_id as string | undefined
  if (!orgId) return NextResponse.json({ error: "No organisation" }, { status: 403 })

  try {
    // Use existing enterprise connection if one exists, otherwise create a new one via connection_config
    const connections = await getOrganizationConnections(orgId)
    const enterpriseConn = (connections ?? []).find(
      (c: any) => c.connection?.strategy !== "auth0"
    )
    const ticket = await createSsoTicket(orgId, enterpriseConn?.connection?.id)
    return NextResponse.json({ ticket_url: ticket.ticket })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
