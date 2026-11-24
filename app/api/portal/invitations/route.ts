import { NextResponse } from "next/server"
import { auth0 } from "@/lib/auth0"
import { listInvitations, createInvitation, deleteInvitation, getRoleIdByName } from "@/lib/api/my-org-client"

export async function GET() {
  const session = await auth0.getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!session.user.org_id) return NextResponse.json({ error: "No organisation" }, { status: 403 })

  try {
    return NextResponse.json(await listInvitations())
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const session = await auth0.getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!session.user.org_id) return NextResponse.json({ error: "No organisation" }, { status: 403 })

  const { emails, role } = await req.json()
  if (!emails || !Array.isArray(emails) || emails.length === 0) {
    return NextResponse.json({ error: "emails array is required" }, { status: 400 })
  }

  try {
    const roleId = role ? await getRoleIdByName(role) : undefined

    const results = await Promise.allSettled(
      emails.map((email: string) =>
        createInvitation({
          email,
          inviterName: session.user.name as string,
          roleIds: roleId ? [roleId] : [],
          clientId: process.env.AUTH0_CLIENT_ID!,
        })
      )
    )

    return NextResponse.json({
      succeeded: results.filter((r) => r.status === "fulfilled").length,
      failed: results.filter((r) => r.status === "rejected").length,
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  const session = await auth0.getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!session.user.org_id) return NextResponse.json({ error: "No organisation" }, { status: 403 })

  const { invitationId } = await req.json()
  try {
    await deleteInvitation(invitationId)
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
