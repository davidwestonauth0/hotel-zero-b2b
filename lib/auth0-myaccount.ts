import "server-only"

import { auth0 } from "@/lib/auth0"

const MY_ACCOUNT_SCOPES = [
  "read:me:authentication_methods",
  "create:me:authentication_methods",
  "delete:me:authentication_methods",
  "read:me:connected_accounts",
  "create:me:connected_accounts",
  "delete:me:connected_accounts",
].join(" ")

function domain(): string {
  return process.env.AUTH0_DOMAIN!.replace(/^https?:\/\//, "").replace(/\/$/, "")
}

export function myAccountAudience(): string {
  return `https://${domain()}/me/`
}

/**
 * Mints a My Account API access token via Auth0 SDK MRRT so the rotated
 * refresh token is persisted back into the session cookie and the access
 * token is cached in session.accessTokens.
 */
export async function getMyAccountAccessToken(): Promise<string> {
  if (!auth0) {
    throw new Error("Auth0 client is not configured")
  }

  const { token } = await auth0.getAccessToken({
    audience: myAccountAudience(),
    scope: MY_ACCOUNT_SCOPES,
  })

  if (!token) {
    throw new Error("Failed to obtain My Account access token")
  }

  return token
}

export async function myAccountFetch<T = unknown>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const token = await getMyAccountAccessToken()
  const res = await fetch(`https://${domain()}/me${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
    cache: "no-store",
  })

  if (res.status === 204) return undefined as T

  const text = await res.text()
  if (!res.ok) {
    throw new Error(`My Account API ${res.status} on ${path}: ${text}`)
  }
  return text ? (JSON.parse(text) as T) : (undefined as T)
}

export interface AuthMethod {
  id: string
  type: string
  confirmed?: boolean
  name?: string
  key_id?: string
  user_agent?: string
  created_at?: string
  last_auth_at?: string
  phone_number?: string
  email?: string
  preferred_authentication_method?: string
}

export async function listAuthMethods(): Promise<AuthMethod[]> {
  const data = await myAccountFetch<{ authentication_methods: AuthMethod[] }>(
    "/v1/authentication-methods",
  )
  return data.authentication_methods ?? []
}

export async function deleteAuthMethod(id: string): Promise<void> {
  await myAccountFetch(`/v1/authentication-methods/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
}

export interface PasskeyEnrollmentChallenge {
  id: string
  auth_session: string
  authn_params_public_key: Record<string, unknown>
}

export async function startPasskeyEnrollment(
  identityUserId?: string,
): Promise<PasskeyEnrollmentChallenge> {
  const body: Record<string, unknown> = { type: "passkey" }
  if (identityUserId) body.identity_user_id = identityUserId
  return myAccountFetch<PasskeyEnrollmentChallenge>("/v1/authentication-methods", {
    method: "POST",
    body: JSON.stringify(body),
  })
}

export async function verifyPasskeyEnrollment(
  id: string,
  authSession: string,
  authnResponse: Record<string, unknown>,
): Promise<AuthMethod> {
  return myAccountFetch<AuthMethod>(
    `/v1/authentication-methods/${encodeURIComponent(id)}/verify`,
    {
      method: "POST",
      body: JSON.stringify({
        auth_session: authSession,
        authn_response: authnResponse,
      }),
    },
  )
}
