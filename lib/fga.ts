import "server-only"
import { OpenFgaClient, CredentialsMethod, type TupleKey } from "@openfga/sdk"

let client: OpenFgaClient | null | undefined

export function getFgaClient(): OpenFgaClient | null {
  if (client !== undefined) return client

  const apiUrl = process.env.FGA_API_URL
  const storeId = process.env.FGA_STORE_ID
  const clientId = process.env.FGA_CLIENT_ID
  const clientSecret = process.env.FGA_CLIENT_SECRET

  if (!apiUrl || !storeId || !clientId || !clientSecret) {
    client = null
    return null
  }

  client = new OpenFgaClient({
    apiUrl,
    storeId,
    authorizationModelId: process.env.FGA_MODEL_ID || undefined,
    credentials: {
      method: CredentialsMethod.ClientCredentials,
      config: {
        apiTokenIssuer: process.env.FGA_API_TOKEN_ISSUER ?? "auth.fga.dev",
        apiAudience: process.env.FGA_API_AUDIENCE ?? `${apiUrl}/`,
        clientId,
        clientSecret,
      },
    },
  })

  return client
}

export async function writeTuples(tuples: TupleKey[]): Promise<void> {
  const fga = getFgaClient()
  if (!fga || tuples.length === 0) return
  try {
    await fga.writeTuples(tuples)
  } catch (err: unknown) {
    // Ignore duplicate tuple errors on idempotent syncs
    const msg = err instanceof Error ? err.message : String(err)
    if (!msg.toLowerCase().includes("already exists")) {
      throw err
    }
  }
}

export async function deleteTuples(tuples: TupleKey[]): Promise<void> {
  const fga = getFgaClient()
  if (!fga || tuples.length === 0) return
  try {
    await fga.deleteTuples(tuples)
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    if (!msg.toLowerCase().includes("cannot delete a tuple which does not exist")) {
      throw err
    }
  }
}

export async function canViewBooking(userSub: string, bookingId: string): Promise<boolean> {
  const fga = getFgaClient()
  if (!fga) return true
  const { allowed } = await fga.check({
    user: `user:${userSub}`,
    relation: "can_view",
    object: `booking:${bookingId}`,
  })
  return Boolean(allowed)
}

// ─── Hotel booking policies ───────────────────────────────────────────────────

export async function canBookHotel(userSub: string, hotelId: string): Promise<boolean> {
  const fga = getFgaClient()
  if (!fga) return true
  const { allowed } = await fga.check({
    user: `user:${userSub}`,
    relation: "can_book",
    object: `hotel:${hotelId}`,
  })
  return Boolean(allowed)
}

/**
 * Returns the set of hotel IDs the user is allowed to book,
 * or null if FGA is not configured (fail-open for local dev without FGA).
 */
export async function getBookableHotelIds(userSub: string): Promise<Set<string> | null> {
  const fga = getFgaClient()
  if (!fga) return null
  const { objects } = await fga.listObjects({
    user: `user:${userSub}`,
    relation: "can_book",
    type: "hotel",
  })
  return new Set((objects ?? []).map((obj) => obj.replace(/^hotel:/, "")))
}

export async function listHotelBookers(hotelId: string): Promise<string[]> {
  const fga = getFgaClient()
  if (!fga) return []
  const { tuples } = await fga.read({
    relation: "booker",
    object: `hotel:${hotelId}`,
  })
  return (tuples ?? []).map((t) => t.key.user)
}

export async function grantHotelBooker(hotelId: string, subject: string): Promise<void> {
  await writeTuples([
    {
      user: subject,
      relation: "booker",
      object: `hotel:${hotelId}`,
    },
  ])
}

export async function revokeHotelBooker(hotelId: string, subject: string): Promise<void> {
  await deleteTuples([
    {
      user: subject,
      relation: "booker",
      object: `hotel:${hotelId}`,
    },
  ])
}
