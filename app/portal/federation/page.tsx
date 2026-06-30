"use client"

import { useEffect, useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import {
  Shield,
  Plus,
  Trash2,
  RefreshCw,
  Copy,
  CheckCircle2,
  Loader2,
  ExternalLink,
  Info,
} from "lucide-react"

interface Connection {
  connection_id: string
  connection: {
    id: string
    name: string
    strategy: string
    display_name?: string
  }
  assign_membership_on_login: boolean
}

interface ScimConfig {
  tenant_name: string
  connection_id: string
  strategy: string
  token_endpoint: string
  user_id_attribute: string
}

// ─── SSO Connection Form ──────────────────────────────────────────────────────

function SamlForm({ onSuccess }: { onSuccess: () => void }) {
  const [form, setForm] = useState({ name: "", signInUrl: "", x509cert: "" })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = (f: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((p) => ({ ...p, [f]: e.target.value }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const res = await fetch("/api/portal/connections", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "saml", ...form }),
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error); setLoading(false); return }
    setLoading(false)
    onSuccess()
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1.5">
        <Label>Connection name</Label>
        <Input value={form.name} onChange={set("name")} required placeholder="company-saml" />
        <p className="text-xs text-muted-foreground">Lowercase letters, numbers and hyphens only</p>
      </div>
      <div className="space-y-1.5">
        <Label>Identity Provider Sign-In URL</Label>
        <Input value={form.signInUrl} onChange={set("signInUrl")} required placeholder="https://idp.company.com/sso/saml" type="url" />
      </div>
      <div className="space-y-1.5">
        <Label>X.509 Signing Certificate</Label>
        <Textarea
          value={form.x509cert}
          onChange={set("x509cert")}
          required
          placeholder="-----BEGIN CERTIFICATE-----&#10;...&#10;-----END CERTIFICATE-----"
          rows={5}
          className="font-mono text-xs"
        />
      </div>
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      <Button type="submit" disabled={loading}>
        {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Adding…</> : "Add SAML connection"}
      </Button>
    </form>
  )
}

function OidcForm({ onSuccess }: { onSuccess: () => void }) {
  const [form, setForm] = useState({ name: "", discoveryUrl: "", clientId: "", clientSecret: "" })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = (f: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((p) => ({ ...p, [f]: e.target.value }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const res = await fetch("/api/portal/connections", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "oidc", ...form }),
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error); setLoading(false); return }
    setLoading(false)
    onSuccess()
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1.5">
        <Label>Connection name</Label>
        <Input value={form.name} onChange={set("name")} required placeholder="company-oidc" />
      </div>
      <div className="space-y-1.5">
        <Label>OIDC Discovery URL</Label>
        <Input value={form.discoveryUrl} onChange={set("discoveryUrl")} required placeholder="https://idp.company.com/.well-known/openid-configuration" type="url" />
      </div>
      <div className="space-y-1.5">
        <Label>Client ID</Label>
        <Input value={form.clientId} onChange={set("clientId")} required />
      </div>
      <div className="space-y-1.5">
        <Label>Client Secret</Label>
        <Input value={form.clientSecret} onChange={set("clientSecret")} required type="password" />
      </div>
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      <Button type="submit" disabled={loading}>
        {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Adding…</> : "Add OIDC connection"}
      </Button>
    </form>
  )
}

// ─── SCIM Panel ───────────────────────────────────────────────────────────────

function ScimPanel({ connectionId }: { connectionId: string }) {
  const [config, setConfig] = useState<ScimConfig | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [provisioning, setProvisioning] = useState(false)
  const [rotating, setRotating] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch(`/api/portal/connections/${connectionId}/scim`)
      .then((r) => r.json())
      .then((data) => setConfig(data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [connectionId])

  const enableScim = async () => {
    setProvisioning(true)
    setError(null)
    const res = await fetch(`/api/portal/connections/${connectionId}/scim`, { method: "POST" })
    const data = await res.json()
    if (!res.ok) { setError(data.error); setProvisioning(false); return }
    setConfig(data)
    setProvisioning(false)
  }

  const rotateToken = async () => {
    setRotating(true)
    const res = await fetch(`/api/portal/connections/${connectionId}/scim`, { method: "PUT" })
    const data = await res.json()
    if (!res.ok) { setError(data.error); setRotating(false); return }
    setToken(data.token)
    setRotating(false)
  }

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text)
    setCopied(key)
    setTimeout(() => setCopied(null), 2000)
  }

  if (loading) return <div className="flex justify-center py-4"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>

  if (!config) {
    return (
      <div className="space-y-4">
        <Alert variant="info">
          <Info className="w-4 h-4" />
          <AlertDescription>
            SCIM provisioning is not yet enabled for this connection. Enable it to automatically sync
            users from your identity provider.
          </AlertDescription>
        </Alert>
        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
        <Button onClick={enableScim} disabled={provisioning}>
          {provisioning ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Enabling…</> : "Enable SCIM provisioning"}
        </Button>
      </div>
    )
  }

  const scimUrl = config.token_endpoint

  return (
    <div className="space-y-4">
      <Alert variant="success">
        <CheckCircle2 className="w-4 h-4" />
        <AlertDescription>SCIM provisioning is enabled for this connection.</AlertDescription>
      </Alert>
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">SCIM Base URL</Label>
          <div className="flex items-center gap-2">
            <Input value={scimUrl ?? "—"} readOnly className="font-mono text-xs" />
            <Button variant="outline" size="sm" onClick={() => scimUrl && copyToClipboard(scimUrl, "url")}>
              {copied === "url" ? <CheckCircle2 className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
            </Button>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Bearer Token</Label>
          {token ? (
            <div className="flex items-center gap-2">
              <Input value={token} readOnly className="font-mono text-xs" />
              <Button variant="outline" size="sm" onClick={() => copyToClipboard(token, "token")}>
                {copied === "token" ? <CheckCircle2 className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Input value="••••••••••••••••••••••••" readOnly className="font-mono text-xs" />
              <Button variant="outline" size="sm" onClick={rotateToken} disabled={rotating}>
                {rotating ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              </Button>
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            {token ? "Copy this token now — it will not be shown again." : "Click the refresh button to generate a new bearer token."}
          </p>
        </div>
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function FederationPage() {
  const [connections, setConnections] = useState<Connection[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showAdd, setShowAdd] = useState<"saml" | "oidc" | null>(null)
  const [expandedScim, setExpandedScim] = useState<string | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)

  const fetchConnections = async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/portal/connections")
      if (!res.ok) throw new Error((await res.json()).error)
      setConnections(await res.json())
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchConnections() }, [])

  const handleRemove = async (connectionId: string) => {
    if (!confirm("Remove this connection? Users will no longer be able to sign in via this provider.")) return
    setRemoving(connectionId)
    try {
      const res = await fetch(`/api/portal/connections/${connectionId}`, { method: "DELETE" })
      if (!res.ok) throw new Error((await res.json()).error)
      await fetchConnections()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setRemoving(null)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
          <Shield className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Security &amp; federation</h1>
          <p className="text-sm text-muted-foreground">Configure SSO and SCIM provisioning for your organisation</p>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="sso">
        <TabsList>
          <TabsTrigger value="sso">Single Sign-On</TabsTrigger>
          <TabsTrigger value="domain">Domain verification</TabsTrigger>
        </TabsList>

        {/* ── SSO Tab ── */}
        <TabsContent value="sso" className="space-y-4 pt-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Add enterprise identity provider connections to enable SSO for your employees.
            </p>
            {showAdd === null && (
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setShowAdd("saml")}>
                  <Plus className="w-4 h-4 mr-1" /> SAML
                </Button>
                <Button variant="outline" size="sm" onClick={() => setShowAdd("oidc")}>
                  <Plus className="w-4 h-4 mr-1" /> OIDC
                </Button>
              </div>
            )}
          </div>

          {showAdd === "saml" && (
            <div className="border rounded-lg p-5 bg-card space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Add SAML 2.0 Connection</h3>
                <Button variant="ghost" size="sm" onClick={() => setShowAdd(null)}>Cancel</Button>
              </div>
              <Separator />
              <SamlForm onSuccess={() => { setShowAdd(null); fetchConnections() }} />
            </div>
          )}

          {showAdd === "oidc" && (
            <div className="border rounded-lg p-5 bg-card space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Add OIDC Connection</h3>
                <Button variant="ghost" size="sm" onClick={() => setShowAdd(null)}>Cancel</Button>
              </div>
              <Separator />
              <OidcForm onSuccess={() => { setShowAdd(null); fetchConnections() }} />
            </div>
          )}

          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : connections.length === 0 ? (
            <div className="border rounded-lg p-8 text-center text-muted-foreground bg-card">
              <Shield className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm">No SSO connections yet. Add a SAML or OIDC connection above.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {connections.map((c) => (
                <div key={c.connection_id} className="border rounded-lg bg-card overflow-hidden">
                  <div className="flex items-center justify-between p-4 gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center text-xs font-bold text-primary uppercase">
                        {c.connection.strategy.slice(0, 2)}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{c.connection.display_name ?? c.connection.name}</p>
                        <p className="text-xs text-muted-foreground">{c.connection.strategy.toUpperCase()} · {c.connection.name}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-xs">Active</Badge>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setExpandedScim(expandedScim === c.connection.id ? null : c.connection.id)}
                      >
                        SCIM
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        disabled={removing === c.connection.id}
                        onClick={() => handleRemove(c.connection.id)}
                      >
                        {removing === c.connection.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      </Button>
                    </div>
                  </div>

                  {expandedScim === c.connection.id && (
                    <div className="border-t p-4 bg-muted/30">
                      <h4 className="text-sm font-semibold mb-3">SCIM Provisioning</h4>
                      <ScimPanel connectionId={c.connection.id} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ── Domain Verification Tab ── */}
        <TabsContent value="domain" className="space-y-4 pt-4">
          <Alert variant="info">
            <Info className="w-4 h-4" />
            <AlertDescription>
              <p className="font-medium mb-1">Domain verification enables home realm discovery</p>
              <p className="text-sm">
                When a verified domain is configured, users signing in with a matching email address are
                automatically routed to your SSO connection. Verification is managed in your Auth0 tenant
                under <strong>Authentication → Enterprise</strong>.
              </p>
            </AlertDescription>
          </Alert>

          <div className="border rounded-lg p-5 bg-card space-y-4">
            <h3 className="font-semibold text-sm">How to verify your domain</h3>
            <Separator />
            <ol className="text-sm space-y-3 text-muted-foreground list-decimal list-inside">
              <li>
                Open your Auth0 dashboard and navigate to{" "}
                <strong className="text-foreground">Authentication → Enterprise</strong>
              </li>
              <li>
                Select your SSO connection from the list above
              </li>
              <li>
                Add your domain (e.g. <code className="bg-muted px-1 rounded text-xs">company.com</code>) under
                the <strong className="text-foreground">Login Experience</strong> tab
              </li>
              <li>
                Add the provided TXT record to your domain&apos;s DNS settings
              </li>
              <li>
                Click <strong className="text-foreground">Verify</strong> once the DNS record has propagated
              </li>
            </ol>
            <Button variant="outline" size="sm" asChild>
              <a href="https://auth0.com/docs/authenticate/identity-providers/enterprise-identity-providers" target="_blank" rel="noopener noreferrer">
                <ExternalLink className="w-4 h-4 mr-2" />
                Auth0 enterprise docs
              </a>
            </Button>
          </div>

          {connections.length > 0 && (
            <div className="border rounded-lg p-5 bg-card space-y-3">
              <h3 className="font-semibold text-sm">Configured connections</h3>
              <Separator />
              {connections.map((c) => (
                <div key={c.connection_id} className="flex items-center justify-between text-sm">
                  <span className="font-medium">{c.connection.display_name ?? c.connection.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{c.connection.strategy.toUpperCase()}</span>
                    <Badge variant="outline" className="text-xs">
                      {c.assign_membership_on_login ? "Auto-join" : "Invite only"}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
