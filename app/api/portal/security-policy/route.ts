import { NextResponse } from "next/server"
import { auth0 } from "@/lib/auth0"
import { ROLES_CLAIM } from "@/lib/roles"
import { getOrganization, updateOrganization } from "@/lib/auth0-management"
import {
  DEFAULT_POLICY,
  DEFAULT_FACTORS,
  type SecurityPolicy,
  type FactorsConfig,
} from "@/lib/security-policy"

function parseJson<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback
  try {
    return { ...fallback, ...JSON.parse(raw) }
  } catch {
    return fallback
  }
}

const REQUIRED_SCOPE = "manage:2fa"

function hasRequiredScope(
  session: Awaited<ReturnType<typeof auth0.getSession>>,
): boolean {
  const scope = session?.tokenSet?.scope ?? ""
  return scope.split(" ").includes(REQUIRED_SCOPE)
}

export async function GET() {
  const session = await auth0.getSession()
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const orgId = session.user.org_id as string | undefined
  if (!orgId)
    return NextResponse.json({ error: "No organisation" }, { status: 403 })

  const roles = (session.user[ROLES_CLAIM] as string[] | undefined) ?? []
  if (!roles.includes("travel-manager")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  // TODO: re-enable step-up gate
  // if (!hasRequiredScope(session)) {
  //   return NextResponse.json({ error: "step_up_required", org_id: orgId }, { status: 403 })
  // }

  try {
    const org = await getOrganization(orgId)
    const metadata = org.metadata ?? {}
    const needsInit = !metadata.securityPolicy || !metadata.factors
    if (needsInit) {
      await updateOrganization(orgId, {
        metadata: {
          ...metadata,
          ...(!metadata.securityPolicy && {
            securityPolicy: JSON.stringify(DEFAULT_POLICY),
          }),
          ...(!metadata.factors && {
            factors: JSON.stringify(DEFAULT_FACTORS),
          }),
        },
      })
    }
    return NextResponse.json({
      securityPolicy: parseJson<SecurityPolicy>(
        metadata.securityPolicy,
        DEFAULT_POLICY,
      ),
      factors: parseJson<FactorsConfig>(metadata.factors, DEFAULT_FACTORS),
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  const session = await auth0.getSession()
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const orgId = session.user.org_id as string | undefined
  if (!orgId)
    return NextResponse.json({ error: "No organisation" }, { status: 403 })

  const roles = (session.user[ROLES_CLAIM] as string[] | undefined) ?? []
  if (!roles.includes("travel-manager")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  // TODO: re-enable step-up gate
  // if (!hasRequiredScope(session)) {
  //   return NextResponse.json({ error: "step_up_required", org_id: orgId }, { status: 403 })
  // }

  const body = await req.json()
  try {
    const org = await getOrganization(orgId)
    await updateOrganization(orgId, {
      metadata: {
        ...(org.metadata ?? {}),
        securityPolicy: JSON.stringify(body.securityPolicy),
        factors: JSON.stringify(body.factors),
      },
    })
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
