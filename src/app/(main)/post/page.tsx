"use client"

import { useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"

// Short address that is easy to type (ais-lab.github.io/board/post).
// It only forwards to the upload page.

export default function PostRedirectPage() {
  const router = useRouter()

  useEffect(() => {
    router.replace("/upload/")
  }, [router])

  return (
    <p className="mx-auto max-w-3xl px-6 py-12 text-sm text-muted-foreground">
      Opening the{" "}
      <Link href="/upload/" className="underline">
        upload page
      </Link>
      …
    </p>
  )
}
