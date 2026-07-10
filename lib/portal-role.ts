import "server-only"
import { getMemberRoles, type PortalRole } from "@/lib/auth0-management"

/** Resolves the caller's primary portal role. Treated as "guest" (least privilege) if unset. */
export async function getUserPrimaryRole(orgId: string, userSub: string): Promise<PortalRole> {
  const roles = await getMemberRoles(orgId, userSub)
  const primary = roles?.[0]?.name as PortalRole | undefined
  return primary ?? "guest"
}

export function canBookForOthers(role: PortalRole): boolean {
  return role === "booker" || role === "travel-manager"
}

export function canBook(role: PortalRole): boolean {
  return role !== "guest"
}

export function canSeeOrgBookings(role: PortalRole): boolean {
  return role === "travel-manager"
}
