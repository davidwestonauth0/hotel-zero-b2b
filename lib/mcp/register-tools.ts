import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"

import { searchHotelsForAgent, getHotelDetailsForAgent } from "./tools"
import { auth0Mcp } from "./auth0"

// Only read-only, identity-agnostic tools are exposed here. Booking and any
// tool that touches org membership/roles is built as a native AI SDK tool in
// app/api/agent/route.ts instead, so it's built from the server-verified
// session/role rather than trusting LLM-supplied arguments — this endpoint
// is now reachable by external MCP clients too, so anything identity- or
// org-sensitive must not go through it.

const searchHotelsSchema = {
  location: z.string().optional().describe("City or region to search in, e.g. 'London' or 'Scotland'"),
  guests: z.number().optional().describe("Number of guests the room must accommodate"),
  max_price: z.number().optional().describe("Maximum price per night in GBP"),
} as const

const getHotelDetailsSchema = {
  hotel_id: z.string().describe("Hotel UUID, from search_hotels results"),
} as const

function jsonContent(value: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }] }
}

function errorContent(error: unknown) {
  return {
    content: [{ type: "text" as const, text: `Error: ${error instanceof Error ? error.message : "Unknown error"}` }],
    isError: true,
  }
}

export function registerTools(server: McpServer) {
  server.registerTool(
    "search_hotels",
    {
      title: "Search Hotels",
      description: "Search for hotels, optionally filtered by location, guest count, and max price per night.",
      inputSchema: searchHotelsSchema,
      annotations: { readOnlyHint: true },
    },
    auth0Mcp.requireScopes<typeof searchHotelsSchema>(["hotels:read"], async (args) => {
      try {
        return jsonContent(await searchHotelsForAgent(args))
      } catch (error) {
        return errorContent(error)
      }
    }),
  )

  server.registerTool(
    "get_hotel_details",
    {
      title: "Get Hotel Details",
      description: "Get full details for a hotel, including its available room types and prices.",
      inputSchema: getHotelDetailsSchema,
      annotations: { readOnlyHint: true },
    },
    auth0Mcp.requireScopes<typeof getHotelDetailsSchema>(["hotels:read"], async (args) => {
      try {
        return jsonContent(await getHotelDetailsForAgent(args))
      } catch (error) {
        return errorContent(error)
      }
    }),
  )
}
