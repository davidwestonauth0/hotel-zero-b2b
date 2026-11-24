"use client"

import Link from "next/link"
import { useCallback, useMemo } from "react"
import { useRouter } from "next/navigation"
import { OrganizationMemberManagement } from "@auth0/universal-components-react"
import { Button } from "@/components/ui/button"
import { UserPlus, Upload } from "lucide-react"

// Member list, invitations and role assignment are Auth0's Organizations
// self-service component, backed by the My Organization API. "Add employee"
// and "Bulk upload" stay as our own flows: they create user accounts, which
// the My Organization API doesn't do.
export default function EmployeesPage() {
  const router = useRouter()

  const handleViewMemberDetails = useCallback(
    ({ userId, tab }: { userId: string; tab?: string }) => {
      router.push(`/portal/employees/${encodeURIComponent(userId)}${tab ? `?tab=${tab}` : ""}`)
    },
    [router],
  )
  const viewMemberDetailsAction = useMemo(() => ({ onAfter: handleViewMemberDetails }), [handleViewMemberDetails])

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold mb-1">Manage employees</h1>
          <p className="text-sm text-muted-foreground">Invite employees and assign their booking roles.</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/portal/employees/add">
              <UserPlus className="w-4 h-4 mr-2" />
              Add employee
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/portal/employees/bulk">
              <Upload className="w-4 h-4 mr-2" />
              Bulk upload
            </Link>
          </Button>
        </div>
      </div>
      <OrganizationMemberManagement viewMemberDetailsAction={viewMemberDetailsAction} />
    </div>
  )
}
