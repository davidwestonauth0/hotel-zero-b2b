"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { Loader2, LockKeyhole, Check } from "lucide-react"

// ─── Constants ────────────────────────────────────────────────────────────────

const STEPUP_ACTIONS = [
  { id: "manage:employees", label: "Manage employees" },
  { id: "manage:company", label: "Company details" },
  { id: "manage:federation", label: "Security & federation" },
  { id: "manage:security_policy", label: "Security policies" },
  { id: "make:booking", label: "Make a booking" },
]

const FACTORS = [
  { id: "phone", label: "Phone", description: "OTP to verified phone" },
  { id: "otp", label: "One-time Password", description: "OTP using Google Authenticator or similar." },
  { id: "webauthn-platform", label: "Security Keys", description: "WebAuthn-compliant security keys (like FIDO2)." },
  { id: "email", label: "Email", description: "Email" },
  { id: "recovery-code", label: "Recovery Code", description: "Recovery Code" },
]

const STEP_UP_SCOPES = "openid offline_access profile email manage:2fa manage:property_members"

// ─── Types ────────────────────────────────────────────────────────────────────

interface SecurityPolicy {
  enforce: boolean
  allowRemember: boolean
  interval: number
  stepupActions: string[]
  ipAllowList: string
  ipDenyList: string
  sessionTimeout: number
  sessionIdleTimeout: number
}

const DEFAULT_POLICY: SecurityPolicy = {
  enforce: false,
  allowRemember: false,
  interval: 15,
  stepupActions: [],
  ipAllowList: "",
  ipDenyList: "",
  sessionTimeout: 120,
  sessionIdleTimeout: 60,
}

// ─── Row components ───────────────────────────────────────────────────────────

function ToggleRow({
  label,
  description,
  checked,
  onCheckedChange,
}: {
  label: string
  description: string
  checked: boolean
  onCheckedChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between py-4">
      <div>
        <p className="font-medium text-sm">{label}</p>
        <p className="text-sm text-muted-foreground mt-0.5">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  )
}

function FieldRow({
  label,
  description,
  children,
}: {
  label: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label className="font-medium">{label}</Label>
      {children}
      {description && <p className="text-sm text-muted-foreground">{description}</p>}
    </div>
  )
}

// ─── Step-up gate ─────────────────────────────────────────────────────────────

function StepUpGate({ orgId }: { orgId?: string }) {
  const handleStepUp = () => {
    const loginUrl = new URL("/auth/login", window.location.origin)
    loginUrl.searchParams.set("returnTo", "/portal/security")
    loginUrl.searchParams.set("scope", STEP_UP_SCOPES)
    if (orgId) loginUrl.searchParams.set("organization", orgId)
    window.location.href = loginUrl.toString()
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
          <LockKeyhole className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Security policies</h1>
          <p className="text-sm text-muted-foreground">Manage the security policies of your organisation</p>
        </div>
      </div>

      <div className="border rounded-lg p-6 bg-card space-y-4">
        <div className="flex items-start gap-3">
          <LockKeyhole className="w-5 h-5 text-muted-foreground mt-0.5 shrink-0" />
          <div>
            <h2 className="font-semibold">Additional verification required</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Managing security policies requires re-authentication with multi-factor authentication to protect
              sensitive settings.
            </p>
          </div>
        </div>
        <Button onClick={handleStepUp}>Verify identity to continue</Button>
      </div>
    </div>
  )
}

// ─── Main form ────────────────────────────────────────────────────────────────

function SecurityPolicyForm({ initialData }: { initialData: { securityPolicy: any; factors: any } | null }) {
  const [policy, setPolicy] = useState<SecurityPolicy>(() => ({
    ...DEFAULT_POLICY,
    ...(initialData?.securityPolicy ?? {}),
  }))
  const [factors, setFactors] = useState<string[]>(() => initialData?.factors?.factors ?? [])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const set = <K extends keyof SecurityPolicy>(key: K) => (value: SecurityPolicy[K]) =>
    setPolicy((p) => ({ ...p, [key]: value }))

  const toggleStepupAction = (id: string) =>
    setPolicy((p) => ({
      ...p,
      stepupActions: p.stepupActions.includes(id)
        ? p.stepupActions.filter((a) => a !== id)
        : [...p.stepupActions, id],
    }))

  const toggleFactor = (id: string) =>
    setFactors((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id],
    )

  const handleSave = async () => {
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      const res = await fetch("/api/portal/security-policy", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          securityPolicy: policy,
          factors: { factors },
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
          <LockKeyhole className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Security policies</h1>
          <p className="text-sm text-muted-foreground">Manage the security policies of your organisation</p>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Security policies card */}
      <div className="border rounded-lg bg-card overflow-hidden">
        <div className="px-5 py-4 border-b">
          <h2 className="font-semibold">Security Policies</h2>
          <p className="text-sm text-muted-foreground mt-0.5">Configure the security policies for your organisation.</p>
        </div>

        <div className="px-5 divide-y">
          <ToggleRow
            label="Require Multi-Factor Authentication"
            description="Users will be required to verify their identity with a second factor."
            checked={policy.enforce}
            onCheckedChange={set("enforce")}
          />
          <ToggleRow
            label="Allow remember device"
            description="Allow users to remember their device for 30 days."
            checked={policy.allowRemember}
            onCheckedChange={set("allowRemember")}
          />
        </div>
      </div>

      {/* MFA settings — only active when enforce is on */}
      <div className={!policy.enforce ? "opacity-50 pointer-events-none" : ""}>
        <div className="space-y-6">
          {/* MFA interval */}
          <div className="border rounded-lg bg-card p-5 space-y-4">
            <FieldRow label="MFA interval" description="Select the time in minutes between 2FA requests">
              <Input
                type="number"
                min={1}
                value={policy.interval}
                onChange={(e) => set("interval")(Number(e.target.value))}
                className="max-w-xs"
                disabled={!policy.enforce}
              />
            </FieldRow>
          </div>

          {/* Stepup actions */}
          <div className="border rounded-lg bg-card p-5 space-y-3">
            <div>
              <Label className="font-medium">Actions requiring 2FA</Label>
              <p className="text-sm text-muted-foreground mt-0.5">
                Accessing these actions will trigger a step-up MFA challenge.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {STEPUP_ACTIONS.map(({ id, label }) => {
                const active = policy.stepupActions.includes(id)
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleStepupAction(id)}
                    disabled={!policy.enforce}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium border transition-colors ${
                      active
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-muted text-muted-foreground border-border hover:border-foreground hover:text-foreground"
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                    {label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* MFA providers */}
          <div className="border rounded-lg bg-card p-5 space-y-4">
            <div>
              <Label className="font-medium">Select which MFA providers your users are allowed to use</Label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {FACTORS.map(({ id, label, description }) => {
                const checked = factors.includes(id)
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleFactor(id)}
                    disabled={!policy.enforce}
                    className={`flex items-start gap-3 p-3 rounded-lg border text-left transition-colors ${
                      checked
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-muted-foreground"
                    }`}
                  >
                    <div
                      className={`w-4 h-4 mt-0.5 shrink-0 rounded border-2 flex items-center justify-center ${
                        checked ? "bg-primary border-primary" : "border-muted-foreground"
                      }`}
                    >
                      {checked && <Check className="w-2.5 h-2.5 text-primary-foreground" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium leading-tight">{label}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* IP ranges */}
      <div className="border rounded-lg bg-card p-5 space-y-5">
        <FieldRow label="Only allow logins from the following IP ranges" description="Enter a comma-separated list of IP ranges.">
          <Textarea
            value={policy.ipAllowList}
            onChange={(e) => set("ipAllowList")(e.target.value)}
            placeholder="e.g. 192.168.1.0/24, 10.0.0.1"
            rows={3}
          />
        </FieldRow>
        <Separator />
        <FieldRow label="Deny logins from the following IP ranges" description="Enter a comma-separated list of IP ranges.">
          <Textarea
            value={policy.ipDenyList}
            onChange={(e) => set("ipDenyList")(e.target.value)}
            placeholder="e.g. 192.168.1.0/24, 10.0.0.1"
            rows={3}
          />
        </FieldRow>
      </div>

      {/* Session timeouts */}
      <div className="border rounded-lg bg-card p-5 space-y-5">
        <FieldRow label="Session Timeout" description="The session timeout in minutes.">
          <Input
            type="number"
            min={1}
            value={policy.sessionTimeout}
            onChange={(e) => set("sessionTimeout")(Number(e.target.value))}
            className="max-w-xs"
          />
        </FieldRow>
        <Separator />
        <FieldRow label="Session Idle Timeout" description="The idle session timeout in minutes.">
          <Input
            type="number"
            min={1}
            value={policy.sessionIdleTimeout}
            onChange={(e) => set("sessionIdleTimeout")(Number(e.target.value))}
            className="max-w-xs"
          />
        </FieldRow>
      </div>

      {/* Save */}
      <div className="flex justify-end gap-3">
        {saved && (
          <span className="text-sm text-muted-foreground flex items-center gap-1.5">
            <Check className="w-4 h-4 text-green-600" /> Saved
          </span>
        )}
        <Button onClick={handleSave} disabled={saving}>
          {saving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Saving…</> : "Save"}
        </Button>
      </div>
    </div>
  )
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function SecurityPage() {
  const [state, setState] = useState<"loading" | "step_up" | "error" | "ready">("loading")
  const [initialData, setInitialData] = useState<{ securityPolicy: any; factors: any } | null>(null)
  const [stepUpOrgId, setStepUpOrgId] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const loadPolicy = () => {
    setState("loading")
    setLoadError(null)
    fetch("/api/portal/security-policy")
      .then(async (r) => {
        const data = await r.json()
        if (r.status === 403 && data.error === "step_up_required") {
          setStepUpOrgId(data.org_id ?? null)
          setState("step_up")
          return
        }
        if (!r.ok) {
          setLoadError(data.error || `Failed to load security policy (${r.status})`)
          setState("error")
          return
        }
        setInitialData(data)
        setState("ready")
      })
      .catch((e) => {
        setLoadError(e instanceof Error ? e.message : "Failed to load security policy")
        setState("error")
      })
  }

  useEffect(() => {
    loadPolicy()
  }, [])

  if (state === "loading") {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (state === "step_up") return <StepUpGate orgId={stepUpOrgId ?? undefined} />

  if (state === "error") {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <Alert variant="destructive">
          <AlertDescription>{loadError}</AlertDescription>
        </Alert>
        <Button variant="outline" onClick={loadPolicy}>
          Retry
        </Button>
      </div>
    )
  }

  return <SecurityPolicyForm initialData={initialData} />
}
