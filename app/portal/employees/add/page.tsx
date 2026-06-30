"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { ROLE_DISPLAY, PORTAL_ROLES, type PortalRole } from "@/lib/auth0-management"

export default function AddEmployeePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const [form, setForm] = useState({
    given_name: "",
    family_name: "",
    email: "",
    phone_number: "",
    role: "booker" as PortalRole,
  })

  const set = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const res = await fetch("/api/portal/members", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setSuccess(true)
      setTimeout(() => router.push("/portal/employees"), 1500)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/portal/employees" className="text-muted-foreground hover:text-foreground">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-2xl font-bold">Add an employee</h1>
      </div>

      <p className="text-muted-foreground text-sm mb-4">
        Add multiple employees to your account via{" "}
        <Link href="/portal/employees/bulk" className="text-primary underline">
          bulk upload
        </Link>{" "}
        or individually by filling out the fields below.
      </p>

      <div className="flex gap-3 mb-6 flex-wrap">
        <Link
          href="/portal/employees/bulk"
          className="text-sm text-primary underline hover:text-primary/80 border border-primary/30 rounded px-3 py-1.5"
        >
          Add multiple employees via bulk upload
        </Link>
        <Link
          href="/portal/employees/invite"
          className="text-sm text-primary underline hover:text-primary/80 border border-primary/30 rounded px-3 py-1.5"
        >
          Invite employees to add themselves
        </Link>
      </div>

      {success && (
        <Alert variant="info" className="mb-4">
          <AlertDescription>Employee added successfully. Redirecting…</AlertDescription>
        </Alert>
      )}
      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Personal details */}
        <div className="border rounded-lg p-5 space-y-4 bg-card">
          <h2 className="font-semibold text-base">Personal details</h2>
          <Separator />

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="given_name">
                First name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="given_name"
                value={form.given_name}
                onChange={set("given_name")}
                required
                placeholder="First name"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="family_name">
                Last name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="family_name"
                value={form.family_name}
                onChange={set("family_name")}
                required
                placeholder="Last name"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email">
              Email <span className="text-destructive">*</span>
            </Label>
            <Input
              id="email"
              type="email"
              value={form.email}
              onChange={set("email")}
              required
              placeholder="email@company.com"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="phone_number">Contact number</Label>
            <Input
              id="phone_number"
              type="tel"
              value={form.phone_number}
              onChange={set("phone_number")}
              placeholder="+44 7700 000000"
            />
          </div>
        </div>

        {/* Account settings */}
        <div className="border rounded-lg p-5 space-y-4 bg-card">
          <h2 className="font-semibold text-base">Account settings</h2>
          <Separator />

          <div className="space-y-3">
            <Label className="text-sm font-medium">
              Account role <span className="text-destructive">*</span>
            </Label>
            <RadioGroup
              value={form.role}
              onValueChange={(v) => setForm((prev) => ({ ...prev, role: v as PortalRole }))}
              className="space-y-2"
            >
              {PORTAL_ROLES.map((role) => (
                <div key={role} className="flex items-center space-x-3">
                  <RadioGroupItem value={role} id={`role-${role}`} />
                  <Label htmlFor={`role-${role}`} className="cursor-pointer font-normal">
                    {ROLE_DISPLAY[role]}
                  </Label>
                </div>
              ))}
            </RadioGroup>
            <div className="text-xs text-muted-foreground pt-1 space-y-1">
              <p><strong>Travel manager</strong> – can manage accounts and book for all employees</p>
              <p><strong>Booker</strong> – can book for other employees</p>
              <p><strong>Self-booker</strong> – can only book for themselves</p>
              <p><strong>Guest</strong> – profile only, cannot make bookings</p>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <Button type="submit" disabled={loading} className="flex-1">
            {loading ? "Adding employee…" : "Add employee"}
          </Button>
          <Button type="button" variant="outline" className="flex-1" onClick={() => router.back()}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  )
}
