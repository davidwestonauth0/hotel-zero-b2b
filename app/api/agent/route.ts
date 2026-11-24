import {
  streamText,
  convertToModelMessages,
  stepCountIs,
  createUIMessageStream,
  createUIMessageStreamResponse,
  type Tool,
  type UIMessage,
  type UIMessageStreamWriter,
} from "ai"
import { google } from "@ai-sdk/google"
import { createOpenAI } from "@ai-sdk/openai"
import { setAIContext } from "@auth0/ai-vercel"
import { errorSerializer, withInterruptions } from "@auth0/ai-vercel/interrupts"
import { Auth0Interrupt, TokenVaultInterrupt } from "@auth0/ai/interrupts"

import { auth0 } from "@/lib/auth0"
import { openMcpSession } from "@/lib/agent/mcp-client"
import { openGatewaySession } from "@/lib/agent/gateway-client"
import { addBookingToCalendarTool } from "@/lib/agent/calendar-tool"
import { createBookingTool } from "@/lib/agent/booking-tool"
import { createListOrgEmployeesTool, createGetBookingsTool } from "@/lib/agent/org-tools"
import { getUserPrimaryRole, canBookForOthers, canBook } from "@/lib/portal-role"
import { ROLE_DISPLAY, type PortalRole } from "@/lib/auth0-management"

// Use LiteLLM (pointed at Claude) when running locally; fall back to Gemini on Vercel.
const agentModel = process.env.VERCEL
  ? google(process.env.AGENT_MODEL ?? "gemini-2.5-flash")
  : createOpenAI({
      baseURL: process.env.LITELLM_BASE_URL ?? "http://localhost:4000",
      apiKey: process.env.LITELLM_API_KEY ?? "placeholder",
    }).chat(process.env.LITELLM_MODEL ?? "claude-opus-4-8")

function buildSystemPrompt(args: { name: string; email: string; role: PortalRole }) {
  const bookingPermission = !canBook(args.role)
    ? "Their role (guest) does NOT allow booking travel — if they ask to book something, tell them to contact their travel manager."
    : canBookForOthers(args.role)
      ? "As a " + ROLE_DISPLAY[args.role] + ", they can book for themselves OR for a named colleague (use list_org_employees to resolve a name to an email first, then pass book_for_email to book_hotel)."
      : "As a " + ROLE_DISPLAY[args.role] + ", they can only book travel for themselves — do not attempt to book for anyone else."

  return `You are HotelZero Business Booker's AI travel assistant, helping employees search for and book hotels for work travel.

The caller is signed in. Their details:
- Name: ${args.name}
- Email: ${args.email}
- Role: ${ROLE_DISPLAY[args.role]}

Booking permissions: ${bookingPermission}

You have access to:
- search_hotels / get_hotel_details to find hotels and room options.
- list_org_employees to look up a colleague's email by name (only works for bookers/travel managers).
- book_hotel to place a confirmed booking. Always confirm the hotel, room type, dates, total price, and (if booking for a colleague) their name before calling it.
- get_customer_bookings to look up bookings — travel managers see the whole organization's bookings, others see only their own.
- add_booking_to_calendar to add a confirmed booking to the caller's own Google Calendar.
- Any additional tools provided by the caller's organization (for example Jira, Confluence, Slack, email or calendar). These vary per company, so use whatever is available: check the travel policy before suggesting hotels, raise an approval request if a stay exceeds policy, and notify the team after booking. Never assume a specific tool exists, and never claim you notified or filed something unless a tool call succeeded.

Conversation style:
- Be warm, concise, and professional.
- Ask for one piece of missing information at a time.
- Always show prices in GBP (£).`
}

export async function POST(req: Request) {
  if (!auth0) {
    return Response.json({ error: "Auth0 not configured" }, { status: 503 })
  }
  const session = await auth0.getSession()
  if (!session?.user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 })
  }
  const orgId = session.user.org_id as string | undefined
  if (!orgId) {
    return Response.json({ error: "This assistant is only available to business accounts" }, { status: 403 })
  }

  const { id, messages } = (await req.json()) as { id?: string; messages: UIMessage[] }
  setAIContext({ threadID: id ?? crypto.randomUUID() })

  const caller = {
    sub: session.user.sub as string,
    orgId,
    email: session.user.email as string,
    name: (session.user.name as string) ?? (session.user.email as string),
    role: await getUserPrimaryRole(orgId, session.user.sub as string),
  }

  const mcpSession = await openMcpSession()

  const gatewaySession = await openGatewaySession()

  const tools: Record<string, Tool> = {
    // Gateway tools are the org's own connected apps (Jira, Slack, Gmail...).
    // Spread first so our local, role-checked tools always win on name clashes.
    ...(gatewaySession?.tools ?? {}),
    ...mcpSession.tools,
    book_hotel: createBookingTool(caller),
    list_org_employees: createListOrgEmployeesTool(caller),
    get_customer_bookings: createGetBookingsTool(caller),
    add_booking_to_calendar: addBookingToCalendarTool as Tool,
  }

  const stream = createUIMessageStream<UIMessage>({
    originalMessages: messages,
    execute: withInterruptions(
      async ({ writer }: { writer: UIMessageStreamWriter<UIMessage> }) => {
        const modelMessages = await convertToModelMessages(messages)
        const result = streamText({
          model: agentModel,
          system: buildSystemPrompt(caller),
          messages: modelMessages,
          tools,
          stopWhen: stepCountIs(15),
        })
        writer.merge(
          result.toUIMessageStream({
            sendReasoning: true,
            onError: (error) => {
              if (error instanceof Auth0Interrupt) {
                const interrupt =
                  error instanceof TokenVaultInterrupt
                    ? new TokenVaultInterrupt(error.message, {
                        connection: error.connection,
                        scopes: error.scopes,
                        requiredScopes: error.requiredScopes,
                        authorizationParams: error.authorizationParams,
                        behavior: "reload",
                      })
                    : error
                const wrapper = new Error(interrupt.message)
                ;(wrapper as unknown as { cause: Auth0Interrupt }).cause = interrupt
                throw wrapper
              }
              return `Tool error: ${error instanceof Error ? error.message : String(error)}`
            },
          }),
        )
      },
      { messages, tools },
    ),
    onError: errorSerializer((err: unknown) => {
      console.error("[/api/agent] error:", err)
      return `Agent error: ${(err as Error).message}`
    }),
    onFinish: async () => {
      await mcpSession.close()
      await gatewaySession?.close()
    },
  })

  return createUIMessageStreamResponse({ stream })
}
