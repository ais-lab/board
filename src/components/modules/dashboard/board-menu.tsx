"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Icons } from "@/components/common/icons"

// Hidden on the monitor, where nobody moves a mouse. Any mouse move, tap or
// key press shows it for a few seconds; it stays while the pointer is on it.

const HIDE_AFTER_MS = 4_000

const toggleFullscreen = async () => {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen()
    } else if (document.exitFullscreen) {
      await document.exitFullscreen()
    }
  } catch (err) {
    console.error("Fullscreen request/exit failed:", err)
  }
}

export const BoardMenu = () => {
  const [visible, setVisible] = useState(false)
  const hovering = useRef(false)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const show = () => {
      setVisible(true)
      clearTimeout(timer)
      timer = setTimeout(function hide() {
        if (hovering.current) timer = setTimeout(hide, HIDE_AFTER_MS)
        else setVisible(false)
      }, HIDE_AFTER_MS)
    }
    const events = ["mousemove", "pointerdown", "keydown"] as const
    events.forEach((e) => window.addEventListener(e, show))
    return () => {
      clearTimeout(timer)
      events.forEach((e) => window.removeEventListener(e, show))
    }
  }, [])

  return (
    <div
      className={cn(
        "fixed inset-x-0 bottom-4 z-50 flex items-center justify-between px-4 transition-opacity duration-300",
        visible ? "opacity-100" : "pointer-events-none opacity-0"
      )}
      onMouseEnter={() => (hovering.current = true)}
      onMouseLeave={() => (hovering.current = false)}
    >
      <div className="flex gap-2">
        <Link href="/upload/">
          <Button size="sm">Post on the board</Button>
        </Link>
        <Link href="/admin/">
          <Button variant="outline" size="sm">
            Admin
          </Button>
        </Link>
      </div>
      <Button variant="outline" size="sm" onClick={toggleFullscreen}>
        <Icons.fullScreen className="mr-2 size-4" />
        Fullscreen
      </Button>
    </div>
  )
}
