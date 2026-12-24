import { NextResponse } from "next/server"
import { writeTuples, deleteTuples } from "@/lib/fga"
import {
  addOrganizationMember,
  assignMemberRoles,
  ensurePortalRoles,
  findOrganizationsForConnection,
  getConnectionByName,
  type PortalRoleName,
} from "@/lib/auth0-management"

// Auth0 Event Streams webhook handler.
// Configure in Auth0 Dashboard → Monitoring → Streams → Event Streams (HTTP Webhook):
//   URL: https://<your-domain>/api/webhooks/auth0-events
//   Authorization: Bearer <AUTH0_EVENT_STREAM_SECRET>
//   Subscriptions:
//     user.created
//     organization.member.added
//     organization.member.deleted
//     organization.member.role.assigned
//     organization.member.role.deleted

interface Auth0Event {
  id: string
  type: string
  data?: {
    object?: {
      organization?: { id: string }
      user?: { user_id: string }
      role?: { name: string }
      // Direct user object on user.created events
      user_id?: string
      identities?: Array<{
        connection?: string
        provider?: string
        isSocial?: boolean
      }>
    }
  }
}

const ROLE_TO_RELATION: Record<string, string> = {
  "travel-manager": "travel_manager",
  booker: "booker",
  "self-booker": "self_booker",
  guest: "guest",
}

const ENTERPRISE_STRATEGIES = new Set([
  "samlp",
  "oidc",
  "waad",
  "okta",
  "google-apps",
  "adfs",
  "pingfederate",
  "ad",
])

export async function POST(req: Request) {
  const secret = process.env.AUTH0_EVENT_STREAM_SECRET
  if (secret) {
    const authHeader = req.headers.get("authorization")
    if (authHeader !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  // Event Streams may send a single event or an array of events
  const events: Auth0Event[] = Array.isArray(body) ? body : [body as Auth0Event]

  for (const event of events) {
    await handleEvent(event)
  }

  return NextResponse.json({ received: events.length })
}

async function handleEvent(event: Auth0Event) {
  const obj = event.data?.object
  if (!obj) return

  if (event.type === "user.created") {
    await handleUserCreated(obj)
    return
  }

  const orgId = obj.organization?.id
  const userId = obj.user?.user_id
  if (!orgId || !userId) return

  const fgaUser = `user:${userId}`
  const fgaOrg = `organization:${orgId}`

  switch (event.type) {
    case "organization.member.added":
      await writeTuples([{ user: fgaUser, relation: "member", object: fgaOrg }])
      break

    case "organization.member.deleted":
      await deleteTuples([
        { user: fgaUser, relation: "member", object: fgaOrg },
        ...Object.values(ROLE_TO_RELATION).map((relation) => ({
          user: fgaUser,
          relation,
          object: fgaOrg,
        })),
      ])
      break

    case "organization.member.role.assigned": {
      const relation = obj.role?.name ? ROLE_TO_RELATION[obj.role.name] : undefined
      if (relation) {
        await writeTuples([{ user: fgaUser, relation, object: fgaOrg }])
      }
      break
    }

    case "organization.member.role.deleted": {
      const relation = obj.role?.name ? ROLE_TO_RELATION[obj.role.name] : undefined
      if (relation) {
        await deleteTuples([{ user: fgaUser, relation, object: fgaOrg }])
      }
      break
    }
  }
}

async function handleUserCreated(
  obj: NonNullable<NonNullable<Auth0Event["data"]>["object"]>,
) {
  const userId = obj.user_id ?? obj.user?.user_id
  const connectionName = obj.identities?.[0]?.connection
  if (!userId || !connectionName) return

  const connection = await getConnectionByName(connectionName)
  if (!connection || !ENTERPRISE_STRATEGIES.has(connection.strategy)) {
    // Ignore B2C / database / social users
    return
  }

  const orgIds = await findOrganizationsForConnection(connection.id)
  if (orgIds.length === 0) return

  const defaultRoleEnv = process.env.SCIM_DEFAULT_ROLE ?? "self-booker"
  const shouldAssignRole =
    defaultRoleEnv !== "none" && defaultRoleEnv in ROLE_TO_RELATION
  const roleIds = shouldAssignRole ? await ensurePortalRoles() : null

  for (const orgId of orgIds) {
    await addOrganizationMember(orgId, userId)
    await writeTuples([
      { user: `user:${userId}`, relation: "member", object: `organization:${orgId}` },
    ])

    if (shouldAssignRole && roleIds) {
      const roleName = defaultRoleEnv as PortalRoleName
      await assignMemberRoles(orgId, userId, [roleIds[roleName]])
      await writeTuples([
        {
          user: `user:${userId}`,
          relation: ROLE_TO_RELATION[roleName],
          object: `organization:${orgId}`,
        },
      ])
    }
  }
}
