"use client"

import { useState } from "react"
import { decodeJwt } from "jose"
import { Copy, Check } from "lucide-react"

// Shared by debug widgets — renders a labeled token value with a jwt.io
// link and a copy-to-clipboard button.

export function isJwt(value: string): boolean {
  try {
    decodeJwt(value)
    return true
  } catch {
    return false
  }
}

// jwt.io expects the token in the URL fragment, not the query string — the
// fragment never leaves the browser (no server logs, no Referer header).
export function jwtIoUrl(token: string): string {
  return `https://jwt.io/#token=${encodeURIComponent(token)}`
}

export function truncate(value: string, length = 24): string {
  return value.length > length ? `${value.slice(0, length)}…` : value
}

function CopyButton({ value, className }: { value: string; className?: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard API unavailable — the raw value is still visible/
      // selectable right next to this button.
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label="Copy token to clipboard"
      title="Copy token"
      className={`inline-flex items-center ${className ?? ""}`}
    >
      {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
    </button>
  )
}

// Renders a truncated token value with a copy-to-clipboard icon button and,
// when the value decodes as a JWT, a jwt.io link. Pass the full,
// untruncated token — truncation for display happens internally.
export function TokenValue({
  token,
  truncateLength = 48,
  linkClassName,
  copyClassName,
}: {
  token: string
  truncateLength?: number
  linkClassName?: string
  copyClassName?: string
}) {
  return (
    <>
      {truncate(token, truncateLength)}
      <CopyButton value={token} className={`ml-2 ${copyClassName ?? ""}`} />
      {isJwt(token) && (
        <a
          href={jwtIoUrl(token)}
          target="_blank"
          rel="noopener noreferrer"
          className={`ml-2 underline ${linkClassName ?? ""}`}
        >
          jwt.io ↗
        </a>
      )}
    </>
  )
}
