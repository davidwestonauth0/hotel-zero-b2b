import "server-only"
import { auth0 } from "@/lib/auth0"
import { connectMcp } from "@/lib/agent/mcp-client"

const GATEWAY_SCOPE = "access:agent-gateway:all"

/** Gateway audience, e.g. https://<tenant>/gateway. Unset = gateway disabled. */
const GATEWAY_AUDIENCE = process.env.AGENT_GATEWAY_AUDIENCE

export function gatewayEnabled() {
  return !!GATEWAY_AUDIENCE && process.env.AGENT_GATEWAY_ENABLED !== "false"
}

/**
 * Opens an MCP session against the Auth0 Agent Gateway. The token is minted
 * from the signed-in user's org session (MRRT), so the gateway resolves tools
 * and Token Vault credentials for that user's organization only.
 *
 * Never throws: the gateway is additive, so the agent keeps working with its
 * local tools if the gateway is unconfigured, unreachable, or the user's org
 * has nothing enabled.
 */
export async function openGatewaySession() {
  if (!auth0 || !gatewayEnabled()) return null
  try {
    const { token } = await auth0.getAccessToken({
      audience: GATEWAY_AUDIENCE,
      scope: GATEWAY_SCOPE,
      refresh: true,
    })
    return await connectMcp({
      url: new URL(`${GATEWAY_AUDIENCE!.replace(/\/+$/, "")}/mcp`),
      accessToken: token,
      clientName: "hotelzero-b2b-trip-desk",
    })
  } catch (err) {
    console.error("[agent-gateway] unavailable, continuing without gateway tools:", err)
    return null
  }
}
