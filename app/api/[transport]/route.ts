import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { createMcpHandler, withMcpAuth } from "mcp-handler"

import { auth0Mcp } from "@/lib/mcp/auth0"
import { registerTools } from "@/lib/mcp/register-tools"

// mcp-handler v1+ requires a dynamic [transport] segment so it can route
// /api/mcp (Streamable HTTP) to the right handler. `basePath: "/api"` tells
// the handler where the transport segment lives. Reachable by external MCP
// clients (Claude.ai, MCP Inspector, etc.) as well as our own in-app agent.
// It only exposes read-only, identity-agnostic tools — see
// lib/mcp/register-tools.ts. book_hotel/list_org_employees/get_customer_
// bookings stay as native, role-checked agent tools (lib/agent/*), never on
// this MCP surface.
const handler = createMcpHandler(
  async (server: McpServer) => {
    registerTools(server)
  },
  {
    serverInfo: {
      name: "HotelZero Business Booking MCP",
      version: "1.0.0",
    },
  },
  {
    basePath: "/api",
    verboseLogs: process.env.NODE_ENV !== "production",
    disableSse: true,
  },
)

const authHandler = withMcpAuth(
  handler,
  async (_req, token) => {
    if (!token) return undefined
    return auth0Mcp.verify(token)
  },
  {
    required: false,
    resourceMetadataPath: "/.well-known/oauth-protected-resource",
  },
)

export { authHandler as GET, authHandler as POST, authHandler as DELETE }
