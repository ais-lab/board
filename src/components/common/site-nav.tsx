"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { siteConfig } from "@/config/site"
import { cn } from "@/lib/utils"

// Top bar for every page except the board itself and the full-screen tour.

const NAV_LINKS = [
  { href: "/", label: "Board" },
  { href: "/upload/", label: "Post" },
  { href: "/admin/", label: "Admin" },
] as const

const normalize = (path: string) => (path.endsWith("/") ? path : `${path}/`)

export const SiteNav = () => {
  const pathname = normalize(usePathname() ?? "/")
  if (pathname === "/" || pathname.startsWith("/tour/")) return null

  return (
    <header className="border-b">
      <nav className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-6 py-3">
        <Link href="/" className="text-sm font-semibold">
          {siteConfig.name}
        </Link>
        <div className="flex gap-1">
          {NAV_LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                pathname === href && "bg-muted font-medium text-foreground"
              )}
            >
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  )
}
