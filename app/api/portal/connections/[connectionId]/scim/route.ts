import { NextResponse } from "next/server"
import { auth0 } from "@/lib/auth0"
import { getScimConfiguration, createScimConfiguration, createScimToken } from "@/lib/auth0-management"

export async function GET(_req: Request, { params }: { params: { connectionId: string } }) {
  const session = await auth0.getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!session.user.org_id) return NextResponse.json({ error: "No organisation" }, { status: 403 })

  try {
    const config = await getScimConfiguration(params.connectionId)
    return NextResponse.json(config)
  } catch (e: any) {
    if (e.message.includes("404")) return NextResponse.json(null)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function POST(_req: Request, { params }: { params: { connectionId: string } }) {
  const session = await auth0.getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!session.user.org_id) return NextResponse.json({ error: "No organisation" }, { status: 403 })

  try {
    const config = await createScimConfiguration(params.connectionId)
    return NextResponse.json(config, { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function PUT(_req: Request, { params }: { params: { connectionId: string } }) {
  const session = await auth0.getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!session.user.org_id) return NextResponse.json({ error: "No organisation" }, { status: 403 })

  try {
    const token = await createScimToken(params.connectionId)
    return NextResponse.json(token)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
