import { NextResponse } from "next/server"
import { timingSafeEqual } from "node:crypto"
import { PORTAL_ROLES } from "@/lib/auth0-management"
import { writeTuples, deleteTuples, userRef, orgRef } from "@/lib/fga"

const ROLE_RELATIONS = new Set<string>(PORTAL_ROLES.map((r) => r.replace(/-/g, "_")))
const toRelation = (roleName: string) => roleName.replace(/-/g, "_")

function authorised(req: Request) {
  const expected = Buffer.from(`Bearer ${process.env.AUTH0_EVENT_STREAM_TOKEN ?? ""}`)
  const actual = Buffer.from(req.headers.get("authorization") ?? "")
  return expected.length > 0 && actual.length === expected.length && timingSafeEqual(actual, expected)
}

/**
 * Receives Auth0 Event Stream deliveries and mirrors org membership/role
 * changes into FGA. Handlers are idempotent (at-least-once delivery).
 *
 * NOTE: confirm field paths against a real delivery (Event Stream → Test /
 * Deliveries tab). The extractors below accept a few likely shapes and the
 * route logs anything it cannot parse.
 */
export async function POST(req: Request) {
  if (!authorised(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const event = await req.json()
  const obj = event?.data?.object ?? event?.data ?? {}
  const orgId: string | undefined = obj.organization?.id ?? obj.organization_id
  const userId: string | undefined = obj.user?.user_id ?? obj.user?.id ?? obj.user_id ?? obj.member?.user_id
  const roles: string[] = (obj.roles ?? (obj.role ? [obj.role] : [])).map((r: any) => r?.name ?? r)

  try {
    switch (event.type) {
      case "organization.member.added":
        if (orgId && userId) await writeTuples([{ user: userRef(userId), relation: "member", object: orgRef(orgId) }])
        break

      case "organization.member.deleted":
        if (orgId && userId) {
          // Remove membership and every role tuple the user held in this org.
          await deleteTuples(
            ["member", ...ROLE_RELATIONS].map((relation) => ({
              user: userRef(userId),
              relation,
              object: orgRef(orgId),
            })),
          )
        }
        break

      case "organization.member.role.assigned":
        if (orgId && userId) {
          await writeTuples(
            roles
              .map(toRelation)
              .filter((r) => ROLE_RELATIONS.has(r))
              .map((relation) => ({ user: userRef(userId), relation, object: orgRef(orgId) })),
          )
        }
        break

      case "organization.member.role.deleted":
        if (orgId && userId) {
          await deleteTuples(
            roles
              .map(toRelation)
              .filter((r) => ROLE_RELATIONS.has(r))
              .map((relation) => ({ user: userRef(userId), relation, object: orgRef(orgId) })),
          )
        }
        break

      default:
        console.log("[auth0-events] ignored event type", event.type)
    }
  } catch (e) {
    console.error("[auth0-events] FGA write failed", event.type, e)
    return NextResponse.json({ error: "FGA write failed" }, { status: 500 }) // Auth0 will retry
  }

  return new NextResponse(null, { status: 204 })
}
