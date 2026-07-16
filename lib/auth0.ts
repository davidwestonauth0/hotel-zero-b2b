import { Auth0Client } from "@auth0/nextjs-auth0/server"
import { NextResponse } from 'next/server'

export function getDomain(): string {
  const issuerUrl = process.env.AUTH0_ISSUER_BASE_URL || process.env.AUTH0_DOMAIN || ""
  return issuerUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "")
}

export const auth0 = new Auth0Client({
  authorizationParameters: {
    scope: "openid offline_access profile email",
    audience: process.env.BOOKINGS_AUDIENCE,
  },

    async beforeSessionSaved(session, idToken) {

      // 1. Add your custom attribute to the user object
      console.log(idToken);

      // Example: You can also access claims from the idToken if needed
      // session.user.providerInfo = idToken.sub;

      // 2. CRITICAL: You must return the modified session
      return session;
    },

async onCallback(error, context, session) {
    // redirect the user to a custom error page
    if (error) {
        console.log("in error")
        console.log(error.cause)
        if (String(error.cause).includes("client requires organization membership")) {
              return NextResponse.redirect(
                new URL(`https://hotelzero.westondemos.co.uk/auth/login`)
              );
        } else {
      const params = new URLSearchParams({ error: error.message })
      if (error.cause) params.set("cause", String(error.cause))
      return NextResponse.redirect(
        new URL(`/error?${params}`, process.env.APP_BASE_URL)
      );
    }
    }

    if (!session?.user?.org_id) {
      return NextResponse.redirect(new URL("hhttps://hotelzero.westondemos.co.uk/auth/login?ext-skip=true"))
    }

    return NextResponse.redirect(
      new URL(context.returnTo || "/", process.env.APP_BASE_URL)
    );
  }

});
