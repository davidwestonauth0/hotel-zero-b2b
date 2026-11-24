import "server-only"

import { auth0 } from "@/lib/auth0"
import { ensurePortalRoles, type PortalRole } from "@/lib/auth0-management"

const MY_ORG_SCOPES = [
  "read:my_org:details",
  "update:my_org:details",
  "read:my_org:members",
  "delete:my_org:memberships",
  "read:my_org:member_roles",
  "create:my_org:member_roles",
  "delete:my_org:member_roles",
  "read:my_org:member_invitations",
  "create:my_org:member_invitations",
  "delete:my_org:member_invitations",
].join(" ")

async function myOrgFetch(path: string, options: RequestInit = {}) {
  const domain = process.env.AUTH0_DOMAIN!
  const audience = `https://${domain}/my-org/`

  const tokenSet = await auth0.getAccessToken({
    audience,
    scope: MY_ORG_SCOPES,
    refresh: true,
  })

  if (!tokenSet?.token) throw new Error("Could not obtain My Organization API access token")

  const res = await fetch(`${audience}${path.replace(/^\//, "")}`, {
    ...options,
    headers: {
      authorization: `Bearer ${tokenSet.token}`,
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
    throw new Error(`My Org API ${options.method ?? "GET"} /${path}: ${res.status} ${detail}`)
  }
  if (res.status === 204) return null
  return res.json()
}

// ─── Org details ─────────────────────────────────────────────────────────────

export async function getOrgDetails() {
  return myOrgFetch("details")
}

export async function updateOrgDetails(updates: { display_name?: string; metadata?: Record<string, string> }) {
  return myOrgFetch("details", {
    method: "PATCH",
    body: JSON.stringify(updates),
  })
}

// ─── Members ─────────────────────────────────────────────────────────────────

export async function listMembers(page = 0, perPage = 50) {
  return myOrgFetch(`members?page=${page}&per_page=${perPage}&include_totals=true`)
}

export async function getMember(userId: string) {
  return myOrgFetch(`members/${encodeURIComponent(userId)}`)
}

export async function removeMember(userId: string) {
  return myOrgFetch("delete-memberships", {
    method: "POST",
    body: JSON.stringify({ members: [userId] }),
  })
}

// ─── Roles ───────────────────────────────────────────────────────────────────

export async function listRoles(): Promise<{ id: string; name: string }[]> {
  return myOrgFetch("roles") ?? []
}

export async function getMemberRoles(userId: string) {
  return myOrgFetch(`members/${encodeURIComponent(userId)}/roles`)
}

export async function assignMemberRoles(userId: string, roleIds: string[]) {
  return myOrgFetch(`members/${encodeURIComponent(userId)}/roles`, {
    method: "POST",
    body: JSON.stringify({ roles: roleIds }),
  })
}

export async function removeMemberRoles(userId: string, roleIds: string[]) {
  return myOrgFetch(`members/${encodeURIComponent(userId)}/unassign-roles`, {
    method: "POST",
    body: JSON.stringify({ roles: roleIds }),
  })
}

/** Look up a role ID by name via My Org API; falls back to Management API if not found. */
export async function getRoleIdByName(name: string): Promise<string | undefined> {
  try {
    const roles = await listRoles()
    const found = roles.find((r) => r.name === name)
    if (found) return found.id
  } catch {}
  // Role may not exist yet — create via Management API
  const roleIds = await ensurePortalRoles()
  return roleIds[name as PortalRole]
}

// ─── Invitations ─────────────────────────────────────────────────────────────

export async function listInvitations() {
  return myOrgFetch("member-invitations?include_totals=true")
}

export async function createInvitation(data: {
  email: string
  roleIds?: string[]
  inviterName: string
  clientId: string
  ttlSec?: number
  sendEmail?: boolean
}) {
  return myOrgFetch("member-invitations", {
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

export async function deleteInvitation(invitationId: string) {
  return myOrgFetch(`member-invitations/${invitationId}`, { method: "DELETE" })
}
