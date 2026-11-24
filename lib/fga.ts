import "server-only"
import { OpenFgaClient, CredentialsMethod, WriteRequestWritesOnDuplicate, WriteRequestDeletesOnMissing, type TupleKey } from "@openfga/sdk"

export const fga = new OpenFgaClient({
  apiUrl: process.env.FGA_API_URL!,
  storeId: process.env.FGA_STORE_ID!,
  authorizationModelId: process.env.FGA_MODEL_ID || undefined,
  credentials: {
    method: CredentialsMethod.ClientCredentials,
    config: {
      apiTokenIssuer: process.env.FGA_API_TOKEN_ISSUER || "fga.us.auth0.com",
      apiAudience: process.env.FGA_API_AUDIENCE!,
      clientId: process.env.FGA_CLIENT_ID!,
      clientSecret: process.env.FGA_CLIENT_SECRET!,
    },
  },
})

export const userRef = (sub: string) => `user:${sub}`
export const orgRef = (orgId: string) => `organization:${orgId}`
export const bookingRef = (id: string) => `booking:${id}`

/** Idempotent: safe for at-least-once event delivery. */
export async function writeTuples(tuples: TupleKey[]) {
  if (!tuples.length) return
  await fga.write({ writes: tuples }, { conflict: { onDuplicateWrites: WriteRequestWritesOnDuplicate.Ignore } })
}

export async function deleteTuples(tuples: TupleKey[]) {
  if (!tuples.length) return
  await fga.write({ deletes: tuples }, { conflict: { onMissingDeletes: WriteRequestDeletesOnMissing.Ignore } })
}

export async function canViewBooking(userSub: string, bookingId: string) {
  const { allowed } = await fga.check({
    user: userRef(userSub),
    relation: "can_view",
    object: bookingRef(bookingId),
  })
  return !!allowed
}
