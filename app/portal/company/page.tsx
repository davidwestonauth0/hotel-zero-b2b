"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { Building2, Loader2 } from "lucide-react"
import { useStepupGuard } from "@/hooks/use-stepup-guard"

interface OrgData {
  id: string
  name: string
  display_name: string
  metadata?: Record<string, string>
}

export default function CompanyDetailsPage() {
  const { checking, unauthorized } = useStepupGuard("manage:company")
  const [org, setOrg] = useState<OrgData | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const [form, setForm] = useState({
    display_name: "",
    address_line1: "",
    address_line2: "",
    city: "",
    postcode: "",
    country: "United Kingdom",
    phone: "",
    website: "",
  })

  useEffect(() => {
    fetch("/api/portal/org")
      .then((r) => r.json())
      .then((data) => {
        setOrg(data)
        setForm({
          display_name: data.display_name ?? "",
          address_line1: data.metadata?.address_line1 ?? "",
          address_line2: data.metadata?.address_line2 ?? "",
          city: data.metadata?.city ?? "",
          postcode: data.metadata?.postcode ?? "",
          country: data.metadata?.country ?? "United Kingdom",
          phone: data.metadata?.phone ?? "",
          website: data.metadata?.website ?? "",
        })
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const set = (field: keyof typeof form) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => setForm((prev) => ({ ...prev, [field]: e.target.value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSuccess(false)

    const { display_name, ...rest } = form
    try {
      const res = await fetch("/api/portal/org", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ display_name, metadata: rest }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setSuccess(true)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  if (checking) return <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
  if (unauthorized) return <div className="py-16 text-center text-muted-foreground">You are not authorised to access this page.</div>

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
          <Building2 className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Company details</h1>
          <p className="text-sm text-muted-foreground">Org ID: {org?.id}</p>
        </div>
      </div>

      {success && (
        <Alert variant="success" className="mb-4">
          <AlertDescription>Company details saved successfully.</AlertDescription>
        </Alert>
      )}
      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="border rounded-lg p-5 bg-card space-y-4">
          <h2 className="font-semibold">Organisation name</h2>
          <Separator />
          <div className="space-y-1.5">
            <Label htmlFor="display_name">Company name</Label>
            <Input
              id="display_name"
              value={form.display_name}
              onChange={set("display_name")}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="website">Website</Label>
            <Input
              id="website"
              type="url"
              value={form.website}
              onChange={set("website")}
              placeholder="https://company.com"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="phone">Phone</Label>
            <Input
              id="phone"
              type="tel"
              value={form.phone}
              onChange={set("phone")}
              placeholder="+44 20 0000 0000"
            />
          </div>
        </div>

        <div className="border rounded-lg p-5 bg-card space-y-4">
          <h2 className="font-semibold">Company address</h2>
          <Separator />
          <div className="space-y-1.5">
            <Label htmlFor="address_line1">Address line 1</Label>
            <Input id="address_line1" value={form.address_line1} onChange={set("address_line1")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="address_line2">Address line 2</Label>
            <Input id="address_line2" value={form.address_line2} onChange={set("address_line2")} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="city">City</Label>
              <Input id="city" value={form.city} onChange={set("city")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="postcode">Postcode</Label>
              <Input id="postcode" value={form.postcode} onChange={set("postcode")} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="country">Country</Label>
            <Input id="country" value={form.country} onChange={set("country")} />
          </div>
        </div>

        <Button type="submit" disabled={saving} className="w-full">
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Saving…
            </>
          ) : (
            "Save changes"
          )}
        </Button>
      </form>
    </div>
  )
}
