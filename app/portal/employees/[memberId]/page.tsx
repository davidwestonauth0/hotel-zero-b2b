"use client"

import { useCallback } from "react"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import { OrganizationMemberDetail, type OrganizationMemberDetailTab } from "@auth0/universal-components-react"

export default function EmployeeDetailPage() {
  const router = useRouter()
  const params = useParams()
  const searchParams = useSearchParams()
  const userId = decodeURIComponent(params.memberId as string)
  const tab = searchParams.get("tab") as OrganizationMemberDetailTab | null

  const handleBack = useCallback(() => router.push("/portal/employees"), [router])

  return <OrganizationMemberDetail userId={userId} initialTab={tab ?? undefined} onBack={handleBack} />
}
