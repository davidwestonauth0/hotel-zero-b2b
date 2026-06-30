import { NextResponse } from "next/server"
import { auth0 } from "@/lib/auth0"
import {
  removeOrganizationMember,
  getMemberRoles,
  assignMemberRoles,
  removeMemberRoles,
  ensurePortalRoles,
  type PortalRole,
} from "@/lib/auth0-management"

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
    await removeOrganizationMember(orgId, memberId)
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
    const existingRoles = await getMemberRoles(orgId, memberId)
    if (existingRoles?.length) {
      await removeMemberRoles(orgId, memberId, existingRoles.map((r: { id: string }) => r.id))
    }
    if (role) {
      const roleIds = await ensurePortalRoles()
      const roleId = roleIds[role as PortalRole]
      if (roleId) await assignMemberRoles(orgId, memberId, [roleId])
    }
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
