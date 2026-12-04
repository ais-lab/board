"use client"

import Link from "next/link"

import { AccessGate } from "@/components/modules/upload/access-gate"
import { ItemList } from "@/components/modules/upload/item-list"
import { UploadForm } from "@/components/modules/upload/upload-form"

export default function UploadPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="mb-6 text-3xl font-bold">Post on the lab screen</h1>

      <AccessGate>
        {(account) => (
          <>
            <UploadForm />
            <ItemList account={account} />
          </>
        )}
      </AccessGate>

      <p className="mt-10 text-center text-xs text-muted-foreground">
        <Link href="/privacy/" className="underline">
          Privacy / プライバシー
        </Link>
      </p>
    </div>
  )
}
