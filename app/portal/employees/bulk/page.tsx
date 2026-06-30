"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import { ArrowLeft, Upload, Download, CheckCircle2, XCircle, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ROLE_DISPLAY, PORTAL_ROLES } from "@/lib/auth0-management"

interface CsvRow {
  email: string
  given_name: string
  family_name: string
  role?: string
  status?: "pending" | "success" | "error"
  message?: string
}

function parseCsv(text: string): CsvRow[] {
  const lines = text.trim().split("\n")
  if (lines.length < 2) return []
  const header = lines[0].toLowerCase().split(",").map((h) => h.trim().replace(/"/g, ""))
  return lines.slice(1).map((line) => {
    const vals = line.split(",").map((v) => v.trim().replace(/"/g, ""))
    const row: Record<string, string> = {}
    header.forEach((h, i) => { row[h] = vals[i] ?? "" })
    return {
      email: row.email ?? row["email address"] ?? "",
      given_name: row.given_name ?? row.firstname ?? row["first name"] ?? "",
      family_name: row.family_name ?? row.lastname ?? row["last name"] ?? "",
      role: row.role ?? "",
      status: "pending" as const,
    }
  }).filter((r) => r.email)
}

export default function BulkUploadPage() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [rows, setRows] = useState<CsvRow[]>([])
  const [defaultRole, setDefaultRole] = useState("self-booker")
  const [uploading, setUploading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const text = ev.target?.result as string
      setRows(parseCsv(text))
      setDone(false)
      setError(null)
    }
    reader.readAsText(file)
  }

  const handleUpload = async () => {
    if (rows.length === 0) return
    setUploading(true)
    setError(null)

    const updatedRows = [...rows]
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]
      const role = row.role || defaultRole
      try {
        const res = await fetch("/api/portal/members", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            email: row.email,
            given_name: row.given_name,
            family_name: row.family_name,
            role,
          }),
        })
        const data = await res.json()
        updatedRows[i] = {
          ...row,
          status: res.ok ? "success" : "error",
          message: res.ok ? "Added" : data.error,
        }
      } catch (e: any) {
        updatedRows[i] = { ...row, status: "error", message: e.message }
      }
      setRows([...updatedRows])
    }

    setUploading(false)
    setDone(true)
  }

  const downloadTemplate = () => {
    const csv = "given_name,family_name,email,role\nJane,Smith,jane@company.com,booker\nJohn,Doe,john@company.com,self-booker"
    const blob = new Blob([csv], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "employees-template.csv"
    a.click()
    URL.revokeObjectURL(url)
  }

  const succeeded = rows.filter((r) => r.status === "success").length
  const failed = rows.filter((r) => r.status === "error").length

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/portal/employees" className="text-muted-foreground hover:text-foreground">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-2xl font-bold">Add multiple employees via bulk upload</h1>
      </div>

      <p className="text-muted-foreground text-sm mb-6">
        Upload a CSV file with your employees&apos; details. Download our template to get started.
      </p>

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {done && (
        <Alert variant={failed === 0 ? "success" : "default"} className="mb-4">
          <AlertDescription>
            {succeeded} employee{succeeded !== 1 ? "s" : ""} added successfully.
            {failed > 0 && ` ${failed} failed — see details below.`}
          </AlertDescription>
        </Alert>
      )}

      <div className="border rounded-lg p-5 bg-card space-y-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="space-y-1">
            <h2 className="font-semibold text-sm">Upload CSV file</h2>
            <p className="text-xs text-muted-foreground">
              Columns: given_name, family_name, email, role (optional)
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={downloadTemplate}>
            <Download className="w-4 h-4 mr-2" />
            Download template
          </Button>
        </div>

        <div
          className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
          onClick={() => fileRef.current?.click()}
        >
          <Upload className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
          <p className="text-sm font-medium">Click to upload a CSV file</p>
          <p className="text-xs text-muted-foreground mt-1">or drag and drop</p>
          <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={handleFile} className="hidden" />
        </div>

        {rows.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <p className="text-sm font-medium">{rows.length} rows found</p>
              <div className="flex items-center gap-3">
                <Label htmlFor="default-role" className="text-sm">Default role</Label>
                <Select value={defaultRole} onValueChange={setDefaultRole}>
                  <SelectTrigger id="default-role" className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PORTAL_ROLES.map((r) => (
                      <SelectItem key={r} value={r}>{ROLE_DISPLAY[r]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead className="w-24">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row, i) => (
                    <TableRow key={i}>
                      <TableCell className="text-sm">
                        {row.given_name} {row.family_name}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{row.email}</TableCell>
                      <TableCell className="text-sm">
                        {ROLE_DISPLAY[row.role as keyof typeof ROLE_DISPLAY] ?? ROLE_DISPLAY[defaultRole as keyof typeof ROLE_DISPLAY]}
                      </TableCell>
                      <TableCell>
                        {row.status === "success" && <CheckCircle2 className="w-4 h-4 text-green-600" />}
                        {row.status === "error" && (
                          <div className="flex items-center gap-1">
                            <XCircle className="w-4 h-4 text-destructive shrink-0" />
                            <span className="text-xs text-destructive truncate max-w-[100px]" title={row.message}>{row.message}</span>
                          </div>
                        )}
                        {row.status === "pending" && (
                          uploading
                            ? <div className="h-4 w-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                            : <AlertCircle className="w-4 h-4 text-muted-foreground" />
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {!done && (
              <Button onClick={handleUpload} disabled={uploading} className="w-full">
                {uploading ? `Adding employees… (${succeeded + failed}/${rows.length})` : `Add ${rows.length} employees`}
              </Button>
            )}
            {done && (
              <Link href="/portal/employees">
                <Button variant="outline" className="w-full">Back to employee list</Button>
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
