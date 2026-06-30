"use client"

import { useState } from "react"
import { useUser } from "@auth0/nextjs-auth0/client"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, Search, Hotel, CheckSquare, Square } from "lucide-react"

interface AddressResult {
  formatted_address: string[]
  thoroughfare: string
  dependent_locality: string
  post_town: string
  postcode: string
  country: string
}

export default function RegisterPage() {
  const { user, isLoading } = useUser()

  const [form, setForm] = useState({
    email: "",
    company_name: "",
    postcode: "",
    address_line1: "",
    address_line2: "",
    city: "",
    country: "United Kingdom",
    marketing_consent: false,
  })
  const [addresses, setAddresses] = useState<AddressResult[]>([])
  const [searchingAddress, setSearchingAddress] = useState(false)
  const [showManual, setShowManual] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((p) => ({ ...p, [field]: e.target.value }))

  const findAddress = async () => {
    if (!form.postcode) return
    setSearchingAddress(true)
    try {
      const res = await fetch(
        `https://api.postcodes.io/postcodes/${encodeURIComponent(form.postcode)}`
      )
      const data = await res.json()
      if (data.status === 200 && data.result) {
        const r = data.result
        const synthetic: AddressResult = {
          formatted_address: [r.admin_district, r.region].filter(Boolean),
          thoroughfare: "",
          dependent_locality: r.admin_ward ?? "",
          post_town: r.admin_district ?? "",
          postcode: r.postcode,
          country: "United Kingdom",
        }
        setAddresses([synthetic])
        setForm((p) => ({
          ...p,
          city: r.admin_district ?? p.city,
          country: "United Kingdom",
        }))
      } else {
        setError("Postcode not found. Please enter your address manually.")
        setShowManual(true)
      }
    } catch {
      setError("Could not look up postcode. Please enter your address manually.")
      setShowManual(true)
    } finally {
      setSearchingAddress(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    const metadata = {
      address_line1: form.address_line1,
      address_line2: form.address_line2,
      city: form.city,
      postcode: form.postcode,
      country: form.country,
      marketing_consent: String(form.marketing_consent),
    }

    if (!user) {
      try {
        const res = await fetch("/api/portal/org/provision", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ company_name: form.company_name, email: form.email, metadata }),
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error)
        window.location.href = data.invitation_url
      } catch (e: any) {
        setError(e.message)
        setSubmitting(false)
      }
      return
    }

    try {
      const res = await fetch("/api/portal/org/create", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ display_name: form.company_name, metadata }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      window.location.href = `/auth/login?organization=${data.id}&returnTo=/portal`
    } catch (e: any) {
      setError(e.message)
      setSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Simple header */}
      <header className="border-b bg-card py-4 px-6">
        <Link href="/" className="flex items-center gap-2 font-bold text-foreground w-fit">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <Hotel className="w-4 h-4 text-primary-foreground" />
          </div>
          <span>HotelZero Business</span>
        </Link>
      </header>

      <main className="max-w-lg mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold mb-2">Create your HotelZero Business account</h1>
        <p className="text-muted-foreground text-sm mb-1">
          Setting up an account is quick and easy – we&apos;ll just need a little bit about you and your business.
        </p>

        {!user && (
          <p className="text-sm text-muted-foreground mb-6">
            Already have a HotelZero Business account?{" "}
            <Link href="/auth/login?returnTo=/portal" className="text-primary underline">
              Log in
            </Link>
          </p>
        )}

        {user && (
          <Alert variant="info" className="mb-6">
            <AlertDescription>
              Signed in as <strong>{user.email}</strong>. This account will become the admin of your new business account.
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
            <Label htmlFor="email">Your business email address</Label>
            <Input
              id="email"
              type="email"
              value={user ? user.email ?? "" : form.email}
              onChange={user ? undefined : set("email")}
              readOnly={!!user}
              required={!user}
              placeholder="you@company.com"
              className={user ? "bg-muted" : ""}
            />
            {!user && (
              <p className="text-xs text-muted-foreground">
                You&apos;ll be asked to sign in or create an account after filling in your company details.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="company_name">
              Company name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="company_name"
              value={form.company_name}
              onChange={set("company_name")}
              required
              placeholder="Acme Ltd"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="postcode">Postcode</Label>
            <div className="flex gap-2">
              <Input
                id="postcode"
                value={form.postcode}
                onChange={set("postcode")}
                placeholder="e.g. SW1A 1AA"
                className="flex-1"
              />
              <Button
                type="button"
                variant="outline"
                onClick={findAddress}
                disabled={searchingAddress || !form.postcode}
              >
                {searchingAddress ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <><Search className="w-4 h-4 mr-1" />Find address</>
                )}
              </Button>
            </div>
          </div>

          {addresses.length > 0 && !showManual && (
            <div className="space-y-1.5">
              <Label>Select address</Label>
              <div className="border rounded-md p-3 bg-muted/30 text-sm">
                {addresses[0].post_town && <p>{addresses[0].post_town}</p>}
                <p>{addresses[0].postcode}</p>
                <p>{addresses[0].country}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowManual(true)}
                className="text-xs text-primary underline"
              >
                Enter address manually
              </button>
            </div>
          )}

          {(showManual || addresses.length === 0) && form.postcode && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="address_line1">Address line 1</Label>
                <Input id="address_line1" value={form.address_line1} onChange={set("address_line1")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="address_line2">Address line 2</Label>
                <Input id="address_line2" value={form.address_line2} onChange={set("address_line2")} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="city">City</Label>
                  <Input id="city" value={form.city} onChange={set("city")} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="country">Country</Label>
                  <Input id="country" value={form.country} onChange={set("country")} />
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            className="flex items-start gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
            onClick={() => setForm((p) => ({ ...p, marketing_consent: !p.marketing_consent }))}
          >
            {form.marketing_consent ? (
              <CheckSquare className="w-4 h-4 mt-0.5 text-primary shrink-0" />
            ) : (
              <Square className="w-4 h-4 mt-0.5 shrink-0" />
            )}
            <span>
              Tick this box to stay up to date with the latest hotel openings, our business solutions and
              more.
            </span>
          </button>

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Creating account…</>
            ) : user ? (
              "Create business account"
            ) : (
              "Continue to sign up"
            )}
          </Button>
        </form>
      </main>
    </div>
  )
}
