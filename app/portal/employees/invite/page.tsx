"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowLeft, Info } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ROLE_DISPLAY, PORTAL_ROLES } from "@/lib/auth0-management"

export default function InviteEmployeePage() {
  const [email, setEmail] = useState("")
  const [role, setRole] = useState("self-booker")
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<{ succeeded: number; failed: number } | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const res = await fetch("/api/portal/invitations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ emails: [email.trim()], role }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setResult(data)
      setEmail("")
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
        <h1 className="text-2xl font-bold">Invite employees to add themselves</h1>
      </div>

      {result && result.succeeded > 0 && (
        <Alert variant="success" className="mb-4">
          <AlertDescription>
            Invitation sent to <strong>{email || "the employee"}</strong>. They will receive an email with an
            activation link.
          </AlertDescription>
        </Alert>
      )}
      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-1.5">
          <Label htmlFor="email">
            Company email <span className="text-destructive">*</span>
          </Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="employee@company.com"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="role">Account role</Label>
          <Select value={role} onValueChange={setRole}>
            <SelectTrigger id="role">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PORTAL_ROLES.map((r) => (
                <SelectItem key={r} value={r}>
                  {ROLE_DISPLAY[r]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>Payment type</Label>
          <Select defaultValue="none">
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None</SelectItem>
              <SelectItem value="invoice">Invoice</SelectItem>
              <SelectItem value="card">Credit card</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button type="submit" disabled={loading} className="w-full">
          {loading ? "Sending invite…" : "Send invite"}
        </Button>
      </form>

      <Alert variant="info" className="mt-6">
        <Info className="w-4 h-4" />
        <AlertDescription>
          <p className="font-medium mb-1">We'll send an activation email to your employee</p>
          <p className="text-sm">
            Employees you invite will be added to your company&apos;s HotelZero Business account and bookings
            can be made for them. To access HotelZero Business themselves and make their own bookings,
            employees will need to click the activation link in their email.
          </p>
        </AlertDescription>
      </Alert>
    </div>
  )
}
