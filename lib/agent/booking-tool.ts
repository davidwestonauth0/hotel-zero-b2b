import "server-only"
import { tool, type Tool } from "ai"
import { z } from "zod"

import { createBooking } from "@/lib/bookings"
import { getOrganizationMembers, type PortalRole } from "@/lib/auth0-management"
import { canBook, canBookForOthers } from "@/lib/portal-role"

interface Caller {
  sub: string
  orgId: string
  email: string
  name: string
  role: PortalRole
}

/**
 * Creates the book_hotel tool for a specific signed-in user. Built as a
 * factory (rather than a raw MCP tool) so the caller's identity and role —
 * both server-verified, never trusted from the LLM — gate who can book for
 * someone other than themselves. See the plan's "Security design decision".
 */
export function createBookingTool(caller: Caller): Tool {
  return tool({
    description:
      "Book a hotel room. By default books for the caller themselves. " +
      "Only pass book_for_email to book on behalf of a colleague, and only " +
      "if the caller has said so explicitly — this requires booker/travel-manager permissions.",
    inputSchema: z.object({
      hotel_id: z.string().describe("Hotel UUID, from search_hotels"),
      room_id: z.string().describe("Room UUID, from get_hotel_details"),
      check_in: z.string().describe("Check-in date, ISO-8601 (YYYY-MM-DD)"),
      check_out: z.string().describe("Check-out date, ISO-8601 (YYYY-MM-DD)"),
      guests: z.number().describe("Number of guests"),
      book_for_email: z
        .string()
        .optional()
        .describe("Email of the colleague to book for, if different from the caller. Omit to book for the caller."),
    }),
    execute: async ({ hotel_id, room_id, check_in, check_out, guests, book_for_email }) => {
      const bookingForSelf = !book_for_email || book_for_email.toLowerCase() === caller.email.toLowerCase()

      let guestName: string
      let guestEmail: string
      let targetUserSub: string

      if (bookingForSelf) {
        if (!canBook(caller.role)) {
          return { success: false, message: "Your role (guest) doesn't allow booking travel. Ask your travel manager." }
        }
        guestName = caller.name
        guestEmail = caller.email
        targetUserSub = caller.sub
      } else {
        if (!canBookForOthers(caller.role)) {
          return {
            success: false,
            message: "Only bookers and travel managers can book on behalf of someone else.",
          }
        }
        const result = await getOrganizationMembers(caller.orgId)
        const members = result.members ?? result ?? []
        const match = members.find(
          (m: { email: string }) => m.email.toLowerCase() === book_for_email!.toLowerCase(),
        )
        if (!match) {
          return { success: false, message: `${book_for_email} isn't a member of your organization.` }
        }
        guestName = match.name
        guestEmail = match.email
        targetUserSub = match.user_id
      }

      const booking = await createBooking({
        hotelId: hotel_id,
        roomId: room_id,
        checkIn: check_in,
        checkOut: check_out,
        guests,
        guestName,
        guestEmail,
        userSub: targetUserSub,
        orgId: caller.orgId,
        bookedBySub: caller.sub,
      })

      return {
        success: true,
        booking_id: booking.id,
        status: booking.status,
        check_in: booking.check_in,
        check_out: booking.check_out,
        guests: booking.guests,
        total_price: booking.total_price,
        booked_for: guestName,
      }
    },
  })
}
