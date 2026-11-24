import { NextResponse } from "next/server"
import { auth0 } from "@/lib/auth0"
import { getOrgDetails, updateOrgDetails } from "@/lib/api/my-org-client"

export async function GET() {
  const session = await auth0.getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!session.user.org_id) return NextResponse.json({ error: "No organisation" }, { status: 403 })

  try {
    return NextResponse.json(await getOrgDetails())
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  const session = await auth0.getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!session.user.org_id) return NextResponse.json({ error: "No organisation" }, { status: 403 })

  const { display_name, metadata } = await req.json()
  try {
    return NextResponse.json(await updateOrgDetails({ display_name, metadata }))
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
