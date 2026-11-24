import { NextRequest } from "next/server"
import { auth0 } from "./lib/auth0"

export async function middleware(request: NextRequest) {
  // @auth0/universal-components-react (proxy mode) sends the scopes a call
  // needs in an `auth0-scope` header, but @auth0/nextjs-auth0's /my-org and
  // /me proxy handlers read a header named `scope`. Without this bridge the
  // SDK exchanges the refresh token with no my_org scopes and every My
  // Organization call 403s ("Insufficient Scope").
  const { pathname } = request.nextUrl
  const isApiProxy = pathname.startsWith("/my-org/") || pathname.startsWith("/me/")
  const auth0Scope = request.headers.get("auth0-scope")

  let forwarded = request
  if (isApiProxy && auth0Scope && !request.headers.has("scope")) {
    const headers = new Headers(request.headers)
    headers.set("scope", auth0Scope)
    forwarded = new NextRequest(request, { headers })
  }

  const response = await auth0.middleware(forwarded)

  // The SDK proxy forwards upstream headers but has already decompressed the
  // body; a leftover content-encoding/length makes the browser fail decoding
  // (net::ERR_CONTENT_DECODING_FAILED) when the custom domain compresses.
  if (isApiProxy && response) {
    response.headers.delete("content-encoding")
    response.headers.delete("content-length")
  }

  return response
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)"],
}
