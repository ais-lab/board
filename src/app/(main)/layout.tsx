"use client"

import { QueryProvider } from "@/components/common/query-provider"
import { SiteNav } from "@/components/common/site-nav"

export default function WebAppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <QueryProvider>
      <SiteNav />
      {children}
    </QueryProvider>
  )
}
