"use client"

import { useEffect, useState } from "react"
import { useRouter, useParams } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Loader2, ChevronLeft } from "lucide-react"
import { PORTAL_ROLES, ROLE_DISPLAY, type PortalRole } from "@/lib/auth0-management"

interface MemberInfo {
  name?: string
  email?: string
  role: string | null
}

export default function EditMemberRolePage() {
  const router = useRouter()
  const { memberId } = useParams<{ memberId: string }>()
  const [member, setMember] = useState<MemberInfo | null>(null)
  const [role, setRole] = useState<string>("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch(`/api/portal/members/${encodeURIComponent(memberId)}`)
      .then((r) => r.json())
      .then((data) => {
        setMember(data)
        setRole(data.role ?? "")
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [memberId])

  const handleSave = async () => {
    setSaving(true)
    setError(null)
    try {
      const res = await fetch(`/api/portal/members/${encodeURIComponent(memberId)}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ role }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      router.push("/portal/employees")
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <Link
          href="/portal/employees"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to employees
        </Link>
        <h1 className="text-2xl font-bold">Edit role</h1>
        {member && (
          <p className="text-sm text-muted-foreground mt-1">
            {member.name ?? member.email}
          </p>
        )}
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="border rounded-lg bg-card p-5 space-y-4">
          <Label className="font-medium">Role</Label>
          <RadioGroup value={role} onValueChange={setRole} className="space-y-3">
            {PORTAL_ROLES.map((r) => (
              <div key={r} className="flex items-center gap-3">
                <RadioGroupItem value={r} id={r} />
                <Label htmlFor={r} className="cursor-pointer font-normal">
                  {ROLE_DISPLAY[r as PortalRole]}
                </Label>
              </div>
            ))}
          </RadioGroup>
        </div>
      )}

      <div className="flex gap-3">
        <Button onClick={handleSave} disabled={saving || loading || !role}>
          {saving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Saving…</> : "Save"}
        </Button>
        <Button variant="outline" asChild>
          <Link href="/portal/employees">Cancel</Link>
        </Button>
      </div>
    </div>
  )
}
