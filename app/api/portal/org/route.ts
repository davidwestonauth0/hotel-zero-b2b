import { NextResponse } from "next/server"
import { auth0 } from "@/lib/auth0"
import { getOrganization, updateOrganization } from "@/lib/auth0-management"

export async function GET() {
  const session = await auth0.getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const orgId = session.user.org_id as string | undefined
  if (!orgId) return NextResponse.json({ error: "No organisation" }, { status: 403 })

  try {
    const org = await getOrganization(orgId)
    return NextResponse.json(org)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  const session = await auth0.getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const orgId = session.user.org_id as string | undefined
  if (!orgId) return NextResponse.json({ error: "No organisation" }, { status: 403 })

  const body = await req.json()
  try {
    const org = await updateOrganization(orgId, {
      display_name: body.display_name,
      metadata: body.metadata,
    })
    return NextResponse.json(org)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
