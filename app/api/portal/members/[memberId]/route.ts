import { NextResponse } from "next/server"
import { auth0 } from "@/lib/auth0"
import {
  getMember,
  getMemberRoles,
  assignMemberRoles,
  removeMemberRoles,
  removeMember,
  getRoleIdByName,
} from "@/lib/api/my-org-client"
import { ROLE_DISPLAY, type PortalRole } from "@/lib/auth0-management"

export async function GET(_req: Request, { params }: { params: { memberId: string } }) {
  const session = await auth0.getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const orgId = session.user.org_id as string | undefined
  if (!orgId) return NextResponse.json({ error: "No organisation" }, { status: 403 })

  const memberId = decodeURIComponent(params.memberId)
  try {
    const [member, roles] = await Promise.all([
      getMember(memberId),
      getMemberRoles(memberId),
    ])
    const role = roles?.[0]?.name ?? null
    return NextResponse.json({
      user_id: memberId,
      name: member?.name ?? null,
      email: member?.email ?? null,
      role,
      roleDisplay: role ? (ROLE_DISPLAY[role as PortalRole] ?? role) : "No role",
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function DELETE(_req: Request, { params }: { params: { memberId: string } }) {
  const session = await auth0.getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const orgId = session.user.org_id as string | undefined
  if (!orgId) return NextResponse.json({ error: "No organisation" }, { status: 403 })

  const memberId = decodeURIComponent(params.memberId)
  if (memberId === session.user.sub) {
    return NextResponse.json({ error: "Cannot remove yourself" }, { status: 400 })
  }

  try {
    await removeMember(memberId)
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function PATCH(req: Request, { params }: { params: { memberId: string } }) {
  const session = await auth0.getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const orgId = session.user.org_id as string | undefined
  if (!orgId) return NextResponse.json({ error: "No organisation" }, { status: 403 })

  const memberId = decodeURIComponent(params.memberId)
  const { role } = await req.json()

  try {
    const existingRoles = await getMemberRoles(memberId)
    if (existingRoles?.length) {
      await removeMemberRoles(memberId, existingRoles.map((r: { id: string }) => r.id))
    }
    if (role) {
      const roleId = await getRoleIdByName(role)
      if (roleId) await assignMemberRoles(memberId, [roleId])
    }
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
