"use server"

import { createBookingForCurrentUser, type CreateBookingInput } from "@/lib/api/bookings-client"
import { createBooking } from "@/lib/bookings"

export type SubmitBookingResult =
  | { ok: true; booking_id: string }
  | { ok: false; needsLogin: true }
  | { ok: false; error: string }

/** Authenticated checkout — goes through the audience-protected /api/bookings. */
export async function submitBooking(input: CreateBookingInput): Promise<SubmitBookingResult> {
  try {
    const booking = await createBookingForCurrentUser(input)
    return { ok: true, booking_id: booking.id }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create booking"
    if (/authorization header must be|access token validation failed|could not obtain access token/i.test(message)) {
      return { ok: false, needsLogin: true }
    }
    return { ok: false, error: message }
  }
}

/**
 * Guest checkout — there's no Auth0 session to mint a Bookings-audience
 * token from, so this bypasses the HTTP API entirely and writes the booking
 * directly (userSub/orgId left null), mirroring the reference project's
 * separate guest-order path.
 */
export async function submitGuestBooking(input: CreateBookingInput): Promise<SubmitBookingResult> {
  try {
    const booking = await createBooking({
      hotelId: input.hotelId,
      roomId: input.roomId,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      guests: input.guests,
      guestName: input.guestName,
      guestEmail: input.guestEmail,
    })
    return { ok: true, booking_id: booking.id }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to create booking" }
  }
}
