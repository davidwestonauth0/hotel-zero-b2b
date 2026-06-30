import { NextResponse } from "next/server"
import { auth0 } from "@/lib/auth0"
import {
  getOrganizationMembers,
  getMemberRoles,
  createUser,
  getUserByEmail,
  addOrganizationMember,
  ensurePortalRoles,
  assignMemberRoles,
  ROLE_DISPLAY,
  type PortalRole,
} from "@/lib/auth0-management"

export async function GET(req: Request) {
  const session = await auth0.getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const orgId = session.user.org_id as string | undefined
  if (!orgId) return NextResponse.json({ error: "No organisation" }, { status: 403 })

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get("page") ?? "0")

  try {
    const result = await getOrganizationMembers(orgId, page)
    const members = result.members ?? result ?? []

    const withRoles = await Promise.all(
      members.map(async (m: { user_id: string; email: string; name: string; picture?: string }) => {
        const roles = await getMemberRoles(orgId, m.user_id)
        const primaryRole = roles?.[0]?.name as PortalRole | undefined
        return {
          user_id: m.user_id,
          email: m.email,
          name: m.name,
          picture: m.picture,
          role: primaryRole ?? null,
          roleDisplay: primaryRole ? ROLE_DISPLAY[primaryRole] : "No role",
          roles,
        }
      })
    )

    return NextResponse.json({ members: withRoles, total: result.total ?? withRoles.length })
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
  const { email, given_name, family_name, phone_number, role } = body

  if (!email || !given_name || !family_name) {
    return NextResponse.json({ error: "email, given_name, and family_name are required" }, { status: 400 })
  }

  try {
    let user = await getUserByEmail(email)
    if (!user) {
      user = await createUser({
        email,
        name: `${given_name} ${family_name}`,
        given_name,
        family_name,
        phone_number: phone_number || undefined,
      })
    }

    await addOrganizationMember(orgId, user.user_id)

    if (role) {
      const roleIds = await ensurePortalRoles()
      const roleId = roleIds[role as PortalRole]
      if (roleId) await assignMemberRoles(orgId, user.user_id, [roleId])
    }

    return NextResponse.json({ success: true, user_id: user.user_id }, { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
