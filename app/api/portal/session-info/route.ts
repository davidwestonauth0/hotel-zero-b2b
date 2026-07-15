import { NextResponse } from "next/server"
import { auth0 } from "@/lib/auth0"

export async function GET() {
  const session = await auth0.getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  return NextResponse.json({
    sub: session.user.sub ?? null,
    org_id: session.user.org_id ?? null,
    scope: session.tokenSet?.scope ?? "",
  })
}
