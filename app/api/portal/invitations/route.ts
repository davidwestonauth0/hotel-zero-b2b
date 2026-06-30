import { NextResponse } from "next/server"
import { auth0 } from "@/lib/auth0"
import { createInvitation, listInvitations, deleteInvitation, ensurePortalRoles, type PortalRole } from "@/lib/auth0-management"

export async function GET() {
  const session = await auth0.getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const orgId = session.user.org_id as string | undefined
  if (!orgId) return NextResponse.json({ error: "No organisation" }, { status: 403 })

  try {
    const result = await listInvitations(orgId)
    return NextResponse.json(result)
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
  const { emails, role } = body

  if (!emails || !Array.isArray(emails) || emails.length === 0) {
    return NextResponse.json({ error: "emails array is required" }, { status: 400 })
  }

  const clientId = process.env.AUTH0_CLIENT_ID!
  const inviterName = session.user.name as string

  try {
    const roleIds = role ? await ensurePortalRoles() : null
    const roleId = roleIds && role ? roleIds[role as PortalRole] : undefined

    const results = await Promise.allSettled(
      emails.map((email: string) =>
        createInvitation(orgId, {
          inviterName,
          email,
          roleIds: roleId ? [roleId] : [],
          clientId,
        })
      )
    )

    const succeeded = results.filter((r) => r.status === "fulfilled").length
    const failed = results.filter((r) => r.status === "rejected").length

    return NextResponse.json({ succeeded, failed })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  const session = await auth0.getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const orgId = session.user.org_id as string | undefined
  if (!orgId) return NextResponse.json({ error: "No organisation" }, { status: 403 })

  const { invitationId } = await req.json()
  try {
    await deleteInvitation(orgId, invitationId)
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
