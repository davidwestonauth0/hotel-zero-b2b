import { NextResponse } from "next/server"
import { createOrganization, ensurePortalRoles, createInvitation } from "@/lib/auth0-management"
import { DEFAULT_POLICY, DEFAULT_FACTORS } from "@/lib/security-policy"

export async function POST(req: Request) {
  const body = await req.json()
  const { company_name, email, metadata } = body

  if (!company_name) return NextResponse.json({ error: "company_name is required" }, { status: 400 })
  if (!email) return NextResponse.json({ error: "email is required" }, { status: 400 })

  const slug = company_name.toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-").slice(0, 50)

  const orgMetadata = {
    ...metadata,
    securityPolicy: JSON.stringify(DEFAULT_POLICY),
    factors: JSON.stringify(DEFAULT_FACTORS),
  }

  try {
    const org = await createOrganization(slug, company_name, orgMetadata)
    const roleIds = await ensurePortalRoles()
    const invitation = await createInvitation(org.id, {
      inviterName: "HotelZero Business",
      email,
      roleIds: [roleIds["travel-manager"]],
      clientId: process.env.AUTH0_CLIENT_ID!,
      sendEmail: false,
    })
    return NextResponse.json({ org_id: org.id, invitation_url: invitation.invitation_url }, { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
