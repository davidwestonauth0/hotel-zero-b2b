import { NextResponse } from "next/server"
import { auth0 } from "@/lib/auth0"
import { ROLES_CLAIM } from "@/lib/roles"
import { searchHotels } from "@/lib/hotels"
import { getOrganizationMembers } from "@/lib/auth0-management"
import {
  getFgaClient,
  listHotelBookers,
  grantHotelBooker,
  revokeHotelBooker,
} from "@/lib/fga"

const ALLOWED_ROLE_RELATIONS = new Set([
  "member",
  "travel_manager",
  "booker",
  "self_booker",
])

async function requireTravelManager() {
  const session = await auth0.getSession()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const roles = (session.user[ROLES_CLAIM] as string[] | undefined) ?? []
  if (!roles.includes("travel-manager")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }
  const orgId = session.user.org_id as string | undefined
  if (!orgId) {
    return NextResponse.json({ error: "No active organization" }, { status: 400 })
  }
  if (!getFgaClient()) {
    return NextResponse.json(
      { error: "Auth0 FGA is not configured (missing FGA_* env vars)" },
      { status: 503 },
    )
  }
  return { orgId }
}

async function isSubjectAllowedForOrg(orgId: string, subject: string): Promise<boolean> {
  // Org role userset: organization:<orgId>#<relation>
  const rolePrefix = `organization:${orgId}#`
  if (subject.startsWith(rolePrefix)) {
    const relation = subject.slice(rolePrefix.length)
    return ALLOWED_ROLE_RELATIONS.has(relation)
  }
  // Specific employee: user:<user_id> (must be a member of this org)
  if (subject.startsWith("user:")) {
    const userId = subject.slice("user:".length)
    const data = await getOrganizationMembers(orgId, 0, 100)
    const members: Array<{ user_id: string }> = data?.members ?? []
    return members.some((m) => m.user_id === userId)
  }
  return false
}

export async function GET() {
  const auth = await requireTravelManager()
  if (auth instanceof Response) return auth
  const { orgId } = auth

  const [hotels, membersRes] = await Promise.all([
    searchHotels({ limit: 50 }),
    getOrganizationMembers(orgId, 0, 100),
  ])

  const members: Array<{
    user_id: string
    email?: string
    name?: string
  }> = membersRes?.members ?? []

  const memberSubjects = new Set(members.map((m) => `user:${m.user_id}`))
  const orgRolePrefix = `organization:${orgId}#`

  const entries = await Promise.all(
    hotels.map(async (hotel) => {
      const allSubjects = await listHotelBookers(hotel.id)
      // Scope displayed policies to this organisation's roles & members
      const scoped = allSubjects.filter(
        (s) => s.startsWith(orgRolePrefix) || memberSubjects.has(s),
      )
      return [hotel.id, scoped] as const
    }),
  )

  return NextResponse.json({
    orgId,
    hotels: hotels.map((h) => ({
      id: h.id,
      name: h.name,
      location: h.location,
      rating: h.rating,
      priceFrom: h.priceFrom,
    })),
    members,
    policies: Object.fromEntries(entries),
  })
}

export async function POST(req: Request) {
  const auth = await requireTravelManager()
  if (auth instanceof Response) return auth
  const { orgId } = auth

  const { hotelId, subject } = (await req.json()) as {
    hotelId?: string
    subject?: string
  }
  if (!hotelId || !subject) {
    return NextResponse.json({ error: "hotelId and subject are required" }, { status: 400 })
  }

  if (!(await isSubjectAllowedForOrg(orgId, subject))) {
    return NextResponse.json({ error: "Invalid subject for this organization" }, { status: 400 })
  }

  await grantHotelBooker(hotelId, subject)
  return NextResponse.json({ ok: true })
}

export async function DELETE(req: Request) {
  const auth = await requireTravelManager()
  if (auth instanceof Response) return auth
  const { orgId } = auth

  const { hotelId, subject } = (await req.json()) as {
    hotelId?: string
    subject?: string
  }
  if (!hotelId || !subject) {
    return NextResponse.json({ error: "hotelId and subject are required" }, { status: 400 })
  }

  if (!(await isSubjectAllowedForOrg(orgId, subject))) {
    return NextResponse.json({ error: "Invalid subject for this organization" }, { status: 400 })
  }

  await revokeHotelBooker(hotelId, subject)
  return NextResponse.json({ ok: true })
}
