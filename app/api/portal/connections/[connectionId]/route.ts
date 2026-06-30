import { NextResponse } from "next/server"
import { auth0 } from "@/lib/auth0"
import { removeConnectionFromOrg, deleteConnection } from "@/lib/auth0-management"

export async function DELETE(_req: Request, { params }: { params: { connectionId: string } }) {
  const session = await auth0.getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const orgId = session.user.org_id as string | undefined
  if (!orgId) return NextResponse.json({ error: "No organisation" }, { status: 403 })

  const { connectionId } = params
  try {
    await removeConnectionFromOrg(orgId, connectionId)
    await deleteConnection(connectionId)
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
