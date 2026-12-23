import { NextResponse } from "next/server"

import { tryVerifyBookingsAccess, requireScope, BookingsAuthError } from "@/lib/api/auth-bookings"
import { createBooking, getBookingsForUser } from "@/lib/bookings"
import { canBookHotel } from "@/lib/fga"

export async function GET(req: Request) {
  const access = await tryVerifyBookingsAccess(req)
  if (access instanceof Response) return access

  try {
    requireScope(access, "hotels:read")
  } catch (err) {
    if (err instanceof BookingsAuthError) return err.toResponse()
    throw err
  }

  const bookings = await getBookingsForUser(access.sub)
  return NextResponse.json({ bookings })
}

export async function POST(req: Request) {
  const access = await tryVerifyBookingsAccess(req)
  if (access instanceof Response) return access

  try {
    requireScope(access, "hotels:write")
  } catch (err) {
    if (err instanceof BookingsAuthError) return err.toResponse()
    throw err
  }

  if (access.roles.includes("guest")) {
    return NextResponse.json({ error: "Guests are not permitted to make bookings" }, { status: 403 })
  }

  const body = (await req.json()) as {
    hotelId: string
    roomId: string
    checkIn: string
    checkOut: string
    guests: number
    guestName: string
    guestEmail: string
  }

  const allowed = await canBookHotel(access.sub, body.hotelId)
  if (!allowed) {
    return NextResponse.json(
      { error: "You are not permitted to book this hotel under your organisation's travel policy" },
      { status: 403 },
    )
  }

  try {
    const booking = await createBooking({
      hotelId: body.hotelId,
      roomId: body.roomId,
      checkIn: body.checkIn,
      checkOut: body.checkOut,
      guests: body.guests,
      guestName: body.guestName,
      guestEmail: body.guestEmail,
      // The manual checkout form only ever books for the signed-in user
      // themselves — booking on behalf of a colleague is a chat-only
      // capability (see lib/agent/booking-tool.ts) that requires role checks.
      userSub: access.sub,
      orgId: access.orgId,
      bookedBySub: access.sub,
    })

    return NextResponse.json({ booking })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Booking failed" }, { status: 400 })
  }
}
