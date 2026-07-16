import { NextResponse } from "next/server"
import { auth0 } from "@/lib/auth0"
import { ROLES_CLAIM } from "@/lib/roles"

export async function GET() {
  const session = await auth0.getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const tokenRoles = (session.user[ROLES_CLAIM] as string[] | undefined) ?? []
  const orgRole = tokenRoles[0] ?? null

  return NextResponse.json({
    sub: session.user.sub ?? null,
    org_id: session.user.org_id ?? null,
    scope: session.tokenSet?.scope ?? "",
    orgRole,
  })
}
