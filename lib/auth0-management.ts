let cachedToken: { token: string; expiresAt: number } | null = null

async function getManagementToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt - 60_000) {
    return cachedToken.token
  }

  const domain = process.env.AUTH0_MGMT_DOMAIN ?? process.env.AUTH0_DOMAIN!
  const clientId = process.env.AUTH0_MGMT_CLIENT_ID ?? process.env.AUTH0_CLIENT_ID!
  const clientSecret = process.env.AUTH0_MGMT_CLIENT_SECRET ?? process.env.AUTH0_CLIENT_SECRET!

  const res = await fetch(`https://${domain}/oauth/token`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
      audience: `https://${domain}/api/v2/`,
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Management API token error: ${err}`)
  }

  const data = await res.json()
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  }
  return cachedToken.token
}

async function mgmtFetch(path: string, options: RequestInit = {}) {
  const token = await getManagementToken()
  const domain = process.env.AUTH0_MGMT_DOMAIN ?? process.env.AUTH0_DOMAIN!
  const res = await fetch(`https://${domain}/api/v2${path}`, {
    ...options,
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      ...options.headers,
    },
  })
  if (!res.ok && res.status !== 204) {
    const raw = await res.text()
    let detail = raw
    try {
      const parsed = JSON.parse(raw)
      detail = parsed.message ?? parsed.error_description ?? parsed.error ?? raw
    } catch {}
    throw new Error(
      `Management API ${options.method ?? "GET"} ${path}: ${res.status} ${detail}\n` +
      `  request body: ${options.body ?? "(none)"}\n` +
      `  raw response: ${raw}`
    )
  }
  if (res.status === 204) return null
  return res.json()
}

// ─── Organizations ────────────────────────────────────────────────────────────

export async function getOrganization(orgId: string) {
  return mgmtFetch(`/organizations/${orgId}`)
}

export async function createOrganization(name: string, displayName: string, metadata?: Record<string, string>) {
  const cleanMetadata = metadata
    ? Object.fromEntries(Object.entries(metadata).filter(([, v]) => v !== "" && v != null))
    : undefined

  const connectionId = process.env.AUTH0_DB_CONNECTION_ID
  const enabled_connections = connectionId
    ? [{ connection_id: connectionId, assign_membership_on_login: false, show_as_button: true }]
    : undefined

  return mgmtFetch("/organizations", {
    method: "POST",
    body: JSON.stringify({ name, display_name: displayName, metadata: cleanMetadata, enabled_connections }),
  })
}

export async function updateOrganization(orgId: string, updates: {
  display_name?: string
  metadata?: Record<string, string>
}) {
  return mgmtFetch(`/organizations/${orgId}`, {
    method: "PATCH",
    body: JSON.stringify(updates),
  })
}

// ─── Members ──────────────────────────────────────────────────────────────────

export async function getOrganizationMembers(orgId: string, page = 0, perPage = 50) {
  return mgmtFetch(`/organizations/${orgId}/members?include_totals=true&page=${page}&per_page=${perPage}&fields=user_id,email,name,picture`)
}

export async function addOrganizationMember(orgId: string, userId: string) {
  return mgmtFetch(`/organizations/${orgId}/members`, {
    method: "POST",
    body: JSON.stringify({ members: [userId] }),
  })
}

export async function removeOrganizationMember(orgId: string, userId: string) {
  return mgmtFetch(`/organizations/${orgId}/members`, {
    method: "DELETE",
    body: JSON.stringify({ members: [userId] }),
  })
}

export async function getMemberRoles(orgId: string, userId: string) {
  return mgmtFetch(`/organizations/${orgId}/members/${userId}/roles`)
}

export async function assignMemberRoles(orgId: string, userId: string, roleIds: string[]) {
  return mgmtFetch(`/organizations/${orgId}/members/${userId}/roles`, {
    method: "POST",
    body: JSON.stringify({ roles: roleIds }),
  })
}

export async function removeMemberRoles(orgId: string, userId: string, roleIds: string[]) {
  return mgmtFetch(`/organizations/${orgId}/members/${userId}/roles`, {
    method: "DELETE",
    body: JSON.stringify({ roles: roleIds }),
  })
}

// ─── Users ────────────────────────────────────────────────────────────────────

export async function createUser(data: {
  email: string
  name: string
  given_name?: string
  family_name?: string
  phone_number?: string
  connection?: string
}) {
  return mgmtFetch("/users", {
    method: "POST",
    body: JSON.stringify({
      connection: data.connection ?? "Username-Password-Authentication",
      email: data.email,
      name: data.name,
      given_name: data.given_name,
      family_name: data.family_name,
      phone_number: data.phone_number,
      password: crypto.randomUUID() + "Aa1!",
      email_verified: false,
    }),
  })
}

export async function getUserByEmail(email: string) {
  const results = await mgmtFetch(`/users-by-email?email=${encodeURIComponent(email)}`)
  return results?.[0] ?? null
}

export async function updateUser(userId: string, updates: {
  name?: string
  given_name?: string
  family_name?: string
  phone_number?: string
  user_metadata?: Record<string, unknown>
}) {
  return mgmtFetch(`/users/${userId}`, {
    method: "PATCH",
    body: JSON.stringify(updates),
  })
}

// ─── Invitations ──────────────────────────────────────────────────────────────

export async function createInvitation(orgId: string, data: {
  inviterName: string
  email: string
  roleIds?: string[]
  clientId: string
  ttlSec?: number
  sendEmail?: boolean
}) {
  return mgmtFetch(`/organizations/${orgId}/invitations`, {
    method: "POST",
    body: JSON.stringify({
      inviter: { name: data.inviterName },
      invitee: { email: data.email },
      client_id: data.clientId,
      roles: data.roleIds ?? [],
      ttl_sec: data.ttlSec ?? 604800,
      send_invitation_email: data.sendEmail ?? true,
    }),
  })
}

export async function listInvitations(orgId: string) {
  return mgmtFetch(`/organizations/${orgId}/invitations?per_page=50&include_totals=true`)
}

export async function deleteInvitation(orgId: string, invitationId: string) {
  return mgmtFetch(`/organizations/${orgId}/invitations/${invitationId}`, { method: "DELETE" })
}

// ─── Roles ────────────────────────────────────────────────────────────────────

export const PORTAL_ROLES = ["travel-manager", "booker", "self-booker", "guest"] as const
export type PortalRole = (typeof PORTAL_ROLES)[number]

export const ROLE_DISPLAY: Record<PortalRole, string> = {
  "travel-manager": "Travel manager",
  "booker": "Booker",
  "self-booker": "Self-booker",
  "guest": "Guest",
}

export async function getRoleByName(name: string): Promise<{ id: string; name: string } | null> {
  const roles = await mgmtFetch(`/roles?name_filter=${encodeURIComponent(name)}&per_page=10`)
  return roles?.find((r: { name: string }) => r.name === name) ?? null
}

export async function ensurePortalRoles(): Promise<Record<PortalRole, string>> {
  const roleIds: Partial<Record<PortalRole, string>> = {}
  for (const roleName of PORTAL_ROLES) {
    let role = await getRoleByName(roleName)
    if (!role) {
      role = await mgmtFetch("/roles", {
        method: "POST",
        body: JSON.stringify({
          name: roleName,
          description: ROLE_DISPLAY[roleName as PortalRole],
        }),
      })
    }
    roleIds[roleName as PortalRole] = role!.id
  }
  return roleIds as Record<PortalRole, string>
}

// ─── Enterprise Connections ───────────────────────────────────────────────────

export async function getOrganizationConnections(orgId: string) {
  return mgmtFetch(`/organizations/${orgId}/enabled_connections`)
}

export async function createSAMLConnection(data: {
  name: string
  signInUrl: string
  x509cert: string
  orgId: string
  assignMembershipOnLogin?: boolean
}) {
  const conn = await mgmtFetch("/connections", {
    method: "POST",
    body: JSON.stringify({
      strategy: "samlp",
      name: data.name,
      options: {
        signInEndpoint: data.signInUrl,
        signingCert: data.x509cert,
        protocol: "samlp",
      },
    }),
  })
  await mgmtFetch(`/organizations/${data.orgId}/enabled_connections`, {
    method: "POST",
    body: JSON.stringify({
      connection_id: conn.id,
      assign_membership_on_login: data.assignMembershipOnLogin ?? true,
    }),
  })
  return conn
}

export async function createOIDCConnection(data: {
  name: string
  discoveryUrl: string
  clientId: string
  clientSecret: string
  orgId: string
  assignMembershipOnLogin?: boolean
}) {
  const conn = await mgmtFetch("/connections", {
    method: "POST",
    body: JSON.stringify({
      strategy: "oidc",
      name: data.name,
      options: {
        type: "back_channel",
        discovery_url: data.discoveryUrl,
        client_id: data.clientId,
        client_secret: data.clientSecret,
      },
    }),
  })
  await mgmtFetch(`/organizations/${data.orgId}/enabled_connections`, {
    method: "POST",
    body: JSON.stringify({
      connection_id: conn.id,
      assign_membership_on_login: data.assignMembershipOnLogin ?? true,
    }),
  })
  return conn
}

export async function removeConnectionFromOrg(orgId: string, connectionId: string) {
  return mgmtFetch(`/organizations/${orgId}/enabled_connections/${connectionId}`, { method: "DELETE" })
}

export async function deleteConnection(connectionId: string) {
  return mgmtFetch(`/connections/${connectionId}`, { method: "DELETE" })
}

// ─── Self-Service SSO ─────────────────────────────────────────────────────────

export async function createSsoTicket(orgId: string, connectionId?: string, ttlSec = 3600) {
  const profileId = process.env.AUTH0_SSP_ID
  if (!profileId) throw new Error("AUTH0_SSP_ID is not set")
  const connectionField = connectionId
    ? { connection_id: connectionId }
    : { connection_config: { name: `sso-${orgId.replace("org_", "")}-${Date.now().toString(36)}` } }
  return mgmtFetch(`/self-service-profiles/${profileId}/sso-ticket`, {
    method: "POST",
    body: JSON.stringify({
      ...connectionField,
      enabled_organizations: [{ organization_id: orgId }],
      domain_aliases_config: { domain_verification: "optional" },
      use_for_organization_discovery: true,
      ...(!connectionId && {
        enabled_clients: [],
        provisioning_config: {
          scopes: [
            "get:users", "post:users", "put:users", "patch:users", "delete:users",
            "get:groups", "post:groups", "put:groups", "patch:groups", "delete:groups",
          ],
        },
      }),
      ttl_sec: ttlSec,
    }),
  })
}

// ─── SCIM ─────────────────────────────────────────────────────────────────────

export async function getScimConfiguration(connectionId: string) {
  return mgmtFetch(`/connections/${connectionId}/scim-configuration`)
}

export async function createScimConfiguration(connectionId: string) {
  return mgmtFetch(`/connections/${connectionId}/scim-configuration`, { method: "POST", body: JSON.stringify({}) })
}

export async function createScimToken(connectionId: string, tokenLifetime?: number) {
  return mgmtFetch(`/connections/${connectionId}/scim-configuration/default-mapping`, {
    method: "POST",
    body: JSON.stringify({ token_lifetime: tokenLifetime ?? 0 }),
  })
}
