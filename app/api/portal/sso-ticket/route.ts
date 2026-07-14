import { NextResponse } from "next/server"
import { auth0 } from "@/lib/auth0"
import { createSsoTicket } from "@/lib/auth0-management"

export async function POST() {
  const session = await auth0.getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const orgId = session.user.org_id as string | undefined
  if (!orgId) return NextResponse.json({ error: "No organisation" }, { status: 403 })

  try {
    const ticket = await createSsoTicket(orgId)
    return NextResponse.json({ ticket_url: ticket.ticket })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
