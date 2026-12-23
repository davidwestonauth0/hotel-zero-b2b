"use client"

import { useEffect, useState } from "react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Check, Hotel, Loader2, MapPin, ShieldCheck, Users } from "lucide-react"

interface PolicyHotel {
  id: string
  name: string
  location: string
  rating: number
  priceFrom: number
}

interface OrgMember {
  user_id: string
  email?: string
  name?: string
}

const ROLE_OPTIONS = [
  { relation: "member", label: "All Employees" },
  { relation: "travel_manager", label: "Travel Managers" },
  { relation: "booker", label: "Bookers" },
  { relation: "self_booker", label: "Self-Bookers" },
] as const

export default function HotelPoliciesPage() {
  const [orgId, setOrgId] = useState<string>("")
  const [hotels, setHotels] = useState<PolicyHotel[]>([])
  const [members, setMembers] = useState<OrgMember[]>([])
  const [policies, setPolicies] = useState<Record<string, string[]>>({})
  const [loading, setLoading] = useState(true)
  const [pendingKey, setPendingKey] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch("/api/portal/hotel-policies")
      .then(async (r) => {
        const data = await r.json()
        if (!r.ok) throw new Error(data.error || "Failed to load hotel policies")
        setOrgId(data.orgId)
        setHotels(data.hotels)
        setMembers(data.members)
        setPolicies(data.policies)
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false))
  }, [])

  const toggleSubject = async (hotelId: string, subject: string) => {
    const current = policies[hotelId] ?? []
    const isEnabled = current.includes(subject)
    const key = `${hotelId}:${subject}`

    setPendingKey(key)
    setError(null)
    try {
      const res = await fetch("/api/portal/hotel-policies", {
        method: isEnabled ? "DELETE" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ hotelId, subject }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Failed to update policy")

      setPolicies((prev) => {
        const list = prev[hotelId] ?? []
        return {
          ...prev,
          [hotelId]: isEnabled
            ? list.filter((s) => s !== subject)
            : [...list, subject],
        }
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update policy")
    } finally {
      setPendingKey(null)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
          <Hotel className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Hotel Booking Policies</h1>
          <p className="text-sm text-muted-foreground">
            Control which roles or individual employees are permitted to book each hotel (enforced via Auth0 FGA).
          </p>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-4">
        {hotels.map((hotel) => {
          const allowed = policies[hotel.id] ?? []
          return (
            <div key={hotel.id} className="border rounded-lg bg-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-semibold text-base">{hotel.name}</h2>
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5" />
                    {hotel.location} · From £{hotel.priceFrom}/night
                  </p>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-full bg-muted text-muted-foreground">
                  {allowed.length === 0
                    ? "Restricted (no one permitted)"
                    : `${allowed.length} rule${allowed.length === 1 ? "" : "s"} active`}
                </span>
              </div>

              {/* Role-based grants */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Allow by Organisation Role
                </p>
                <div className="flex flex-wrap gap-2">
                  {ROLE_OPTIONS.map(({ relation, label }) => {
                    const subject = `organization:${orgId}#${relation}`
                    const active = allowed.includes(subject)
                    const busy = pendingKey === `${hotel.id}:${subject}`
                    return (
                      <button
                        key={relation}
                        type="button"
                        disabled={busy}
                        onClick={() => toggleSubject(hotel.id, subject)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                          active
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-muted text-muted-foreground border-border hover:border-foreground hover:text-foreground"
                        }`}
                      >
                        {busy ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          active && <Check className="w-3 h-3" />
                        )}
                        {label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Per-employee grants */}
              {members.length > 0 && (
                <div className="space-y-2 pt-2 border-t">
                  <p className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    Allow Specific Employees
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {members.map((member) => {
                      const subject = `user:${member.user_id}`
                      const active = allowed.includes(subject)
                      const busy = pendingKey === `${hotel.id}:${subject}`
                      return (
                        <button
                          key={member.user_id}
                          type="button"
                          disabled={busy}
                          onClick={() => toggleSubject(hotel.id, subject)}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                            active
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-background text-muted-foreground border-border hover:border-foreground hover:text-foreground"
                          }`}
                        >
                          {busy ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            active && <Check className="w-3 h-3" />
                          )}
                          {member.name || member.email || member.user_id}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
