import "server-only"

// Auth0 Management API v2 helper for B2B org provisioning and role management.
// Requires M2M app credentials in AUTH0_M2M_CLIENT_ID / AUTH0_M2M_CLIENT_SECRET.

let cachedToken: { token: string; expiresAt: number } | null = null

function domain(): string {
  return process.env.AUTH0_DOMAIN!.replace(/^https?:\/\//, "").replace(/\/$/, "")
}

async function getMgmtToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt - 60_000) {
    return cachedToken.token
  }

  const clientId = process.env.AUTH0_M2M_CLIENT_ID
  const clientSecret = process.env.AUTH0_M2M_CLIENT_SECRET
  if (!clientId || !clientSecret) {
    throw new Error("AUTH0_M2M_CLIENT_ID and AUTH0_M2M_CLIENT_SECRET must be set")
  }

  const res = await fetch(`https://${domain()}/oauth/token`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
      audience: `https://${domain()}/api/v2/`,
    }),
    cache: "no-store",
  })

  if (!res.ok) {
    throw new Error(`Management token error ${res.status}: ${await res.text()}`)
  }

  const { access_token, expires_in } = (await res.json()) as {
    access_token: string
    expires_in: number
  }
  cachedToken = { token: access_token, expiresAt: Date.now() + expires_in * 1000 }
  return access_token
}

export async function mgmtFetch<T = unknown>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const token = await getMgmtToken()
  const res = await fetch(`https://${domain()}/api/v2${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
    cache: "no-store",
  })

  if (res.status === 204) return undefined as T

  const text = await res.text()
  if (!res.ok) {
    throw new Error(`Management API ${res.status} on ${path}: ${text}`)
  }
  return text ? (JSON.parse(text) as T) : (undefined as T)
}

// ─── Role definitions ────────────────────────────────────────────────────────

export const PORTAL_ROLES = [
  { name: "travel-manager", description: "Full B2B portal administration and organisation bookings" },
  { name: "booker", description: "Can book travel for themselves and colleagues" },
  { name: "self-booker", description: "Can book travel for themselves only" },
  { name: "guest", description: "Read-only access — cannot make bookings" },
] as const

export type PortalRoleName = (typeof PORTAL_ROLES)[number]["name"]

let cachedRoleIds: Record<string, string> | null = null

/** Ensures all four portal roles exist in Auth0 and returns a name → role_id map. */
export async function ensurePortalRoles(): Promise<Record<PortalRoleName, string>> {
  if (cachedRoleIds) return cachedRoleIds as Record<PortalRoleName, string>

  const existing = await mgmtFetch<Array<{ id: string; name: string }>>("/roles?per_page=100")
  const byName = new Map(existing.map((r) => [r.name, r.id]))

  for (const role of PORTAL_ROLES) {
    if (!byName.has(role.name)) {
      const created = await mgmtFetch<{ id: string; name: string }>("/roles", {
        method: "POST",
        body: JSON.stringify(role),
      })
      byName.set(created.name, created.id)
    }
  }

  cachedRoleIds = Object.fromEntries(
    PORTAL_ROLES.map((r) => [r.name, byName.get(r.name)!]),
  )
  return cachedRoleIds as Record<PortalRoleName, string>
}

// ─── Organisations ───────────────────────────────────────────────────────────

export interface Auth0Org {
  id: string
  name: string
  display_name?: string
  branding?: { logo_url?: string; colors?: { primary?: string; page_background?: string } }
  metadata?: Record<string, string>
}

export async function createOrganization(params: {
  name: string
  display_name: string
  metadata?: Record<string, string>
}): Promise<Auth0Org> {
  const org = await mgmtFetch<Auth0Org>("/organizations", {
    method: "POST",
    body: JSON.stringify(params),
  })

  // Enable the default database connection on the new org so members can sign in
  const dbConnId = process.env.AUTH0_DB_CONNECTION_ID
  if (dbConnId) {
    await mgmtFetch(`/organizations/${org.id}/enabled_connections`, {
      method: "POST",
      body: JSON.stringify({
        connection_id: dbConnId,
        assign_membership_on_login: false,
        show_as_button: true,
        is_signup_enabled: true,
      }),
    })
  }

  return org
}

export async function getOrganization(orgId: string): Promise<Auth0Org> {
  return mgmtFetch<Auth0Org>(`/organizations/${orgId}`)
}

export async function updateOrganization(
  orgId: string,
  patch: Partial<Pick<Auth0Org, "display_name" | "branding" | "metadata">>,
): Promise<Auth0Org> {
  return mgmtFetch<Auth0Org>(`/organizations/${orgId}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  })
}

export async function addOrganizationMember(orgId: string, userId: string): Promise<void> {
  await mgmtFetch(`/organizations/${orgId}/members`, {
    method: "POST",
    body: JSON.stringify({ members: [userId] }),
  })
}

export async function assignMemberRoles(
  orgId: string,
  userId: string,
  roleIds: string[],
): Promise<void> {
  await mgmtFetch(
    `/organizations/${orgId}/members/${encodeURIComponent(userId)}/roles`,
    {
      method: "POST",
      body: JSON.stringify({ roles: roleIds }),
    },
  )
}

export async function getOrganizationMembers(orgId: string, page = 0, perPage = 50) {
  return mgmtFetch<{
    members: Array<{ user_id: string; email?: string; name?: string; picture?: string }>
    total: number
  }>(`/organizations/${orgId}/members?page=${page}&per_page=${perPage}&include_totals=true`)
}

export async function getUserOrganizations(userId: string) {
  return mgmtFetch<Auth0Org[]>(`/users/${encodeURIComponent(userId)}/organizations`)
}

export async function createInvitation(
  orgId: string,
  params: {
    inviterName: string
    inviteeEmail: string
    roleIds: string[]
    sendEmail?: boolean
  },
) {
  const clientId = process.env.AUTH0_CLIENT_ID!
  const connectionId = process.env.AUTH0_DB_CONNECTION_ID

  return mgmtFetch<{ id: string; invitation_url: string; ticket_id: string }>(
    `/organizations/${orgId}/invitations`,
    {
      method: "POST",
      body: JSON.stringify({
        inviter: { name: params.inviterName },
        invitee: { email: params.inviteeEmail },
        client_id: clientId,
        ...(connectionId ? { connection_id: connectionId } : {}),
        roles: params.roleIds,
        send_invitation_email: params.sendEmail ?? true,
      }),
    },
  )
}

// ─── Connections (used for SCIM user.created → Organization mapping) ─────────

export interface Auth0ConnectionSummary {
  id: string
  name: string
  strategy: string
}

export async function getConnectionByName(
  name: string,
): Promise<Auth0ConnectionSummary | null> {
  const connections = await mgmtFetch<Auth0ConnectionSummary[]>(
    `/connections?name=${encodeURIComponent(name)}&fields=id,name,strategy&include_fields=true`,
  )
  return connections[0] ?? null
}

/**
 * Finds all Auth0 Organizations that have the given connection_id enabled.
 */
export async function findOrganizationsForConnection(
  connectionId: string,
): Promise<string[]> {
  const matchedOrgIds: string[] = []
  let from: string | undefined

  while (true) {
    const query = from
      ? `/organizations?take=100&from=${encodeURIComponent(from)}`
      : "/organizations?take=100"

    const page = await mgmtFetch<{
      organizations?: Auth0Org[]
      next?: string
    }>(query)

    const orgs = page.organizations ?? []
    if (orgs.length === 0) break

    const checks = await Promise.all(
      orgs.map(async (org) => {
        const enabled = await mgmtFetch<
          Array<{ connection_id: string }>
        >(`/organizations/${org.id}/enabled_connections`)
        return enabled.some((c) => c.connection_id === connectionId) ? org.id : null
      }),
    )

    for (const id of checks) {
      if (id) matchedOrgIds.push(id)
    }

    if (!page.next) break
    from = page.next
  }

  return matchedOrgIds
}
