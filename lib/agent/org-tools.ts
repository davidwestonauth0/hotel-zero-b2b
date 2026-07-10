import "server-only"
import { tool, type Tool } from "ai"
import { z } from "zod"

import { getOrganizationMembers, getMemberRoles, ROLE_DISPLAY, type PortalRole } from "@/lib/auth0-management"
import { getBookingsForOrg, getBookingsForUser } from "@/lib/bookings"
import { canBookForOthers, canSeeOrgBookings } from "@/lib/portal-role"

interface Caller {
  sub: string
  orgId: string
  role: PortalRole
}

export function createListOrgEmployeesTool(caller: Caller): Tool {
  return tool({
    description:
      "List employees in the caller's organization, with name, email, and role. " +
      "Use this to resolve a colleague's name to their email before booking on their behalf.",
    inputSchema: z.object({}),
    execute: async () => {
      if (!canBookForOthers(caller.role)) {
        return { success: false, message: "Only bookers and travel managers can look up other employees." }
      }

      const result = await getOrganizationMembers(caller.orgId)
      const members = result.members ?? result ?? []

      const withRoles = await Promise.all(
        members.map(async (m: { user_id: string; email: string; name: string }) => {
          const roles = await getMemberRoles(caller.orgId, m.user_id)
          const primary = roles?.[0]?.name as PortalRole | undefined
          return {
            name: m.name,
            email: m.email,
            role: primary ? ROLE_DISPLAY[primary] : "No role",
          }
        }),
      )

      return { success: true, employees: withRoles }
    },
  })
}

export function createGetBookingsTool(caller: Caller): Tool {
  return tool({
    description:
      "List hotel bookings. Travel managers see every booking for the organization; " +
      "everyone else sees only their own bookings.",
    inputSchema: z.object({}),
    execute: async () => {
      const bookings = canSeeOrgBookings(caller.role)
        ? await getBookingsForOrg(caller.orgId)
        : await getBookingsForUser(caller.sub)

      return {
        count: bookings.length,
        scope: canSeeOrgBookings(caller.role) ? "organization" : "self",
        bookings: bookings.map((b) => ({
          booking_id: b.id,
          hotel_name: b.hotels.name,
          location: b.hotels.location,
          room_type: b.rooms.type,
          check_in: b.check_in,
          check_out: b.check_out,
          guests: b.guests,
          total_price: b.total_price,
          status: b.status,
          guest_name: b.guest_name,
          guest_email: b.guest_email,
          calendar_event_id: b.calendar_event_id,
        })),
      }
    },
  })
}
