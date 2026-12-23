import { notFound } from "next/navigation"
import { Header } from "@/components/header"
import { HotelDetails } from "@/components/hotel-details"
import { RoomSelection } from "@/components/room-selection"
import { getHotelById } from "@/lib/hotels"
import { auth0 } from "@/lib/auth0"
import { canBookHotel } from "@/lib/fga"

export default async function HotelPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ checkIn?: string; checkOut?: string; guests?: string }>
}) {
  const { id } = await params
  const { checkIn, checkOut, guests } = await searchParams
  const [hotel, session] = await Promise.all([
    getHotelById(id),
    auth0.getSession(),
  ])

  if (!hotel) {
    notFound()
  }

  const canBook = session?.user?.sub
    ? await canBookHotel(session.user.sub, hotel.id)
    : true

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <HotelDetails hotel={hotel} checkIn={checkIn} checkOut={checkOut} guests={guests} />
        <RoomSelection
          hotel={hotel}
          checkIn={checkIn}
          checkOut={checkOut}
          guests={guests}
          canBook={canBook}
        />
      </main>
    </div>
  )
}
