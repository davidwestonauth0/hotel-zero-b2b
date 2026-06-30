import { NextResponse } from "next/server"
import { auth0 } from "@/lib/auth0"
import {
  createOrganization,
  addOrganizationMember,
  ensurePortalRoles,
  assignMemberRoles,
} from "@/lib/auth0-management"

export async function POST(req: Request) {
  const session = await auth0.getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  const { display_name, metadata } = body

  if (!display_name) return NextResponse.json({ error: "display_name is required" }, { status: 400 })

  const slug = display_name.toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-").slice(0, 50)

  try {
    const org = await createOrganization(slug, display_name, metadata)
    const userId = session.user.sub as string
    await addOrganizationMember(org.id, userId)
    const roleIds = await ensurePortalRoles()
    await assignMemberRoles(org.id, userId, [roleIds["travel-manager"]])
    return NextResponse.json(org, { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
