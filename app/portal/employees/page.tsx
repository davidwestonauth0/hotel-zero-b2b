"use client"

import { useEffect, useState, useCallback } from "react"
import Link from "next/link"
import { useUser } from "@auth0/nextjs-auth0/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { UserPlus, Download, Search, MoreHorizontal, Trash2, UserCog, Info, Loader2 } from "lucide-react"
import { useStepupGuard } from "@/hooks/use-stepup-guard"

interface Member {
  user_id: string
  name: string
  email: string
  picture?: string
  role: string | null
  roleDisplay: string
}

const roleBadgeVariant: Record<string, "default" | "secondary" | "outline"> = {
  "travel-manager": "default",
  booker: "secondary",
  "self-booker": "outline",
  guest: "outline",
}

function initials(name: string) {
  return name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase()
}

export default function ManageEmployeesPage() {
  const { checking, unauthorized } = useStepupGuard("manage:employees")
  const { user } = useUser()
  const [members, setMembers] = useState<Member[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)

  const fetchMembers = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/api/portal/members")
      if (!res.ok) throw new Error((await res.json()).error)
      const data = await res.json()
      setMembers(data.members)
      setTotal(data.total)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchMembers() }, [fetchMembers])

  const filtered = members.filter(
    (m) =>
      m.name?.toLowerCase().includes(search.toLowerCase()) ||
      m.email?.toLowerCase().includes(search.toLowerCase())
  )

  const handleRemove = async (memberId: string) => {
    if (!confirm("Remove this employee from your organisation?")) return
    setRemoving(memberId)
    try {
      const res = await fetch(`/api/portal/members/${encodeURIComponent(memberId)}`, { method: "DELETE" })
      if (!res.ok) throw new Error((await res.json()).error)
      await fetchMembers()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setRemoving(null)
    }
  }

  const handleDownloadCsv = () => {
    const header = "Name,Email,Role\n"
    const rows = members.map((m) => `"${m.name}","${m.email}","${m.roleDisplay}"`).join("\n")
    const blob = new Blob([header + rows], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "employees.csv"
    a.click()
    URL.revokeObjectURL(url)
  }

  if (checking) return <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
  if (unauthorized) return <div className="py-16 text-center text-muted-foreground">You are not authorised to access this page.</div>

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Manage employees</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {total} employee{total !== 1 ? "s" : ""} in your organisation
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={handleDownloadCsv} disabled={members.length === 0}>
            <Download className="w-4 h-4 mr-2" />
            Download (.csv)
          </Button>
          <Link href="/portal/employees/add">
            <Button size="sm">
              <UserPlus className="w-4 h-4 mr-2" />
              Add employee
            </Button>
          </Link>
        </div>
      </div>

      {/* Quick action links (matching screenshot style) */}
      <div className="flex gap-3 flex-wrap">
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

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
        <Input
          placeholder="Search by name or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Info className="w-10 h-10 mx-auto mb-3 opacity-40" />
          {search ? "No employees match your search." : "No employees yet. Add your first employee above."}
        </div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>Name</TableHead>
                <TableHead className="hidden md:table-cell">Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((member) => (
                <TableRow key={member.user_id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8 shrink-0">
                        <AvatarImage src={member.picture} alt={member.name} />
                        <AvatarFallback className="text-xs bg-primary/10 text-primary">
                          {initials(member.name ?? member.email)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-sm">{member.name}</p>
                        <p className="text-xs text-muted-foreground md:hidden">{member.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                    {member.email}
                  </TableCell>
                  <TableCell>
                    <Badge variant={roleBadgeVariant[member.role ?? ""] ?? "outline"} className="text-xs">
                      {member.roleDisplay}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {member.user_id !== user?.sub && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link href={`/portal/employees/${encodeURIComponent(member.user_id)}/edit`}>
                              <UserCog className="w-4 h-4 mr-2" />
                              Edit role
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            disabled={removing === member.user_id}
                            onClick={() => handleRemove(member.user_id)}
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            {removing === member.user_id ? "Removing…" : "Remove employee"}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
