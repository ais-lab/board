"use client"

import React, { useEffect, useState } from "react"
import { useDisplayItems } from "@/apis/gdrive/use-display-items"
import AppIcon from "@assets/icon.png"

import { siteConfig } from "@/config/site"
import { cn } from "@/lib/utils"
import { duration } from "@/lib/utils/duration"
import { Label } from "@/components/ui/label"
import LoadingPage from "@/components/layouts/loading"
import { BoardMenu } from "@/components/modules/dashboard/board-menu"
import EventSlideShow from "@/components/modules/dashboard/event-slideshow"
import Slideshow from "@/components/modules/dashboard/slideshow"
import WeatherBadge from "@/components/modules/dashboard/weather-badge"

const formatAgo = (ms: number): string => {
  const seconds = Math.floor(ms / 1000)
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  return `${hours}h`
}

const isDemoMode = (): boolean => {
  if (typeof window === "undefined") return false
  return new URL(window.location.href).searchParams.get("mode") === "demo"
}

export default function MainPage() {
  // Every two minutes: each check is a Drive request, and Google blocks
  // networks that send too many. Contents are only fetched again when a file
  // changes (see displayItemKeys).
  const refetchInterval = isDemoMode()
    ? duration.seconds(10)
    : duration.minutes(2)

  const {
    data: displayItems,
    isLoading: isDisplayItemsLoading,
    error,
    dataUpdatedAt,
    failureCount,
  } = useDisplayItems({
    refetchInterval,
    retry: 2,
  })

  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!error) return
    const id = setInterval(() => setNow(Date.now()), 5000)
    return () => clearInterval(id)
  }, [error])
  const lastSuccessAgo = dataUpdatedAt ? formatAgo(now - dataUpdatedAt) : null

  useEffect(() => {
    const TWELVE_HOURS = 12 * 60 * 60 * 1000
    const id = setTimeout(() => window.location.reload(), TWELVE_HOURS)
    return () => clearTimeout(id)
  }, [])

  const events = displayItems?.filter((item) => item.type === "event") ?? []
  const hasEvents = events.length > 0

  const slideShowItems = displayItems?.filter((item) => item.type !== "event")
  const hasSlideShowItems = slideShowItems && slideShowItems.length > 0

  const hasNothingToDisplay =
    !hasEvents && !hasSlideShowItems && !isDisplayItemsLoading

  if (isDisplayItemsLoading) return <LoadingPage />

  return (
    <div className="mx-auto flex h-screen w-screen flex-col">
      <WeatherBadge latitude={34.8} longitude={135.56} />
      {error && (
        <div className="border-destructive/40 bg-destructive/90 fixed left-1/2 top-12 z-20 -translate-x-1/2 rounded-md border px-4 py-2 text-center text-xs text-destructive-foreground shadow-lg backdrop-blur">
          Can&rsquo;t reach Drive (retry {failureCount})
          {lastSuccessAgo && ` · last success ${lastSuccessAgo} ago`} / Driveに
          接続できません{lastSuccessAgo && ` · 最終取得 ${lastSuccessAgo}前`}
        </div>
      )}
      {hasNothingToDisplay && (
        <div className="flex h-full w-full flex-col items-center justify-center gap-4 pb-8">
          <img
            className="w-40 rounded-md invert"
            src={AppIcon.src}
            alt="Logo"
          />
          <Label className="text-center text-6xl">Welcome to AIS Lab</Label>
        </div>
      )}
      {hasEvents && (
        <EventSlideShow
          displayItems={events}
          type={hasSlideShowItems ? "normal" : "fullscreen"}
        />
      )}
      {hasSlideShowItems && (
        <div className="flex-1 overflow-hidden">
          <Slideshow displayItems={slideShowItems} />
        </div>
      )}
      <div className="fixed bottom-0 left-0 flex w-screen flex-col items-center justify-end gap-1 py-2">
        <img
          className={cn(
            "w-[72px] rounded-md",
            !hasSlideShowItems && "invert",
            hasNothingToDisplay && "hidden"
          )}
          src={AppIcon.src}
          alt="Logo"
        />
        <Label
          className={cn(
            "text-center text-xs",
            hasSlideShowItems && "text-white opacity-95",
            hasNothingToDisplay && "text-base"
          )}
        >
          {siteConfig.name} © {new Date().getFullYear()}
        </Label>
      </div>

      <BoardMenu />
    </div>
  )
}
