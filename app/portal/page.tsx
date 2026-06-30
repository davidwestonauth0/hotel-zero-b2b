import { redirect } from "next/navigation"
import { auth0 } from "@/lib/auth0"

export default async function PortalPage() {
  const session = await auth0.getSession()
  if (!session) redirect("/auth/login?returnTo=/portal")
  if (!session.user.org_id) redirect("/auth/register")
  redirect("/portal/employees")
}
