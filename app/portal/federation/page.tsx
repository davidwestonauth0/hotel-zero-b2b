"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import {
  Shield,
  Trash2,
  Loader2,
  ExternalLink,
} from "lucide-react"
import { useStepupGuard } from "@/hooks/use-stepup-guard"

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

export default function FederationPage() {
  const { checking, unauthorized } = useStepupGuard("manage:federation")
  const [connections, setConnections] = useState<Connection[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)
  const [launchingSSO, setLaunchingSSO] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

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

  const launchSsoSetup = async () => {
    setLaunchingSSO(true)
    setError(null)
    try {
      const res = await fetch("/api/portal/sso-ticket", { method: "POST" })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      window.location.href = data.ticket_url
    } catch (e: any) {
      setError(e.message)
      setLaunchingSSO(false)
    }
  }

  const handleEdit = async (connectionId: string) => {
    setEditingId(connectionId)
    setError(null)
    try {
      const res = await fetch("/api/portal/sso-ticket", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ connectionId }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      window.location.href = data.ticket_url
    } catch (e: any) {
      setError(e.message)
      setEditingId(null)
    }
  }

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

  if (checking) return <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
  if (unauthorized) return <div className="py-16 text-center text-muted-foreground">You are not authorised to access this page.</div>

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
          <Shield className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Security &amp; federation</h1>
          <p className="text-sm text-muted-foreground">Configure SSO and domain verification for your organisation</p>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* SSO setup */}
      <div className="border rounded-lg p-5 bg-card space-y-3">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-semibold">Single Sign-On &amp; domain verification</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Set up SAML or OIDC connections and verify your domain for home realm discovery.
            </p>
          </div>
          <Button onClick={launchSsoSetup} disabled={launchingSSO} className="shrink-0">
            {launchingSSO
              ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Opening…</>
              : <><ExternalLink className="w-4 h-4 mr-2" />Configure SSO</>}
          </Button>
        </div>
      </div>

      {/* Connections list */}
      <div className="space-y-3">
        <h2 className="font-semibold text-sm">Active connections</h2>

        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : connections.length === 0 ? (
          <div className="border rounded-lg p-8 text-center text-muted-foreground bg-card">
            <Shield className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No SSO connections configured yet.</p>
          </div>
        ) : (
          connections.map((c) => (
            <div key={c.connection_id} className="border rounded-lg bg-card">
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
                  {c.connection.strategy !== "auth0" && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={editingId === (c.connection.id ?? c.connection_id)}
                      onClick={() => handleEdit(c.connection.id ?? c.connection_id)}
                    >
                      {editingId === c.connection.id
                        ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Opening…</>
                        : <><ExternalLink className="w-4 h-4 mr-2" />Edit</>}
                    </Button>
                  )}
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
            </div>
          ))
        )}
      </div>
    </div>
  )
}
