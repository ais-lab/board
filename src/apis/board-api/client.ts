import { env } from "@/env.mjs"
import { getToken, setToken } from "@/lib/auth/google-auth"

// Client for the Apps Script web app in apps-script/Code.gs.

export interface Account {
  email: string
  name: string
  picture: string
  role: "admin" | "member"
  status: "none" | "pending" | "approved" | "rejected"
  owner: boolean
}

export interface BoardItem {
  id: string
  name: string
  mimeType: string
  size: number
  createdAt: string
  uploadedBy: string | null
  canEdit: boolean
  // Countdown events only: the date inside the JSON.
  eventDate?: string | null
  // Only set by the local dev server; real items use the Drive API key.
  thumbnailUrl?: string
}

export interface Member {
  email: string
  name: string
  role: "admin" | "member"
  status: "pending" | "approved" | "rejected"
  note?: string
  requestedAt?: string
  decidedAt?: string
  decidedBy?: string
  owner: boolean
}

export class ApiError extends Error {
  code: string
  constructor(code: string, message: string) {
    super(message)
    this.code = code
  }
}

export const isBoardApiConfigured = (): boolean =>
  !!env.NEXT_PUBLIC_API_URL && !!env.NEXT_PUBLIC_GOOGLE_CLIENT_ID

// Google's front end for Apps Script often never answers a request (one in
// four, sometimes more, when this was written). Those requests never reach
// the script, so sending them again is safe, and without a deadline the page
// would wait forever. So reads, and writes that are safe to repeat, send another copy
// whenever the last one is slow, and the first answer wins. Writes wait longer
// before the next copy, so a write that is just slow rarely runs twice.
// Uploads go one at a time and check the list before trying again, since a
// repeated upload is a second file.

type Reply =
  // session: a fresh sign-in session from the script, to use from now on.
  | { ok: true; data: unknown; session?: string }
  | { ok: false; code: string; error: string }

type Hedge = { everyMs: number; copies: number; deadlineMs: number }

const READ_ACTIONS = ["me", "listItems", "getContent", "listMembers"]
const READ_HEDGE: Hedge = { everyMs: 2_500, copies: 6, deadlineMs: 20_000 }
const WRITE_HEDGE: Hedge = { everyMs: 5_000, copies: 5, deadlineMs: 30_000 }
const UPLOAD_ATTEMPTS = 5
const UPLOAD_TIMEOUT_MS = 15_000

const timedOut = () =>
  new ApiError("timeout", "The board service didn't answer. Please try again.")

// One request. Rejects on network and HTTP errors; any answer from the
// script, good or bad, resolves.
const send = async (body: string, signal: AbortSignal): Promise<Reply> => {
  // text/plain keeps this a "simple" request, which Apps Script accepts
  // cross-origin without a CORS preflight.
  const res = await fetch(env.NEXT_PUBLIC_API_URL as string, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body,
    signal,
  })
  if (!res.ok) throw new ApiError("network", `Request failed (${res.status})`)
  return res.json()
}

const sendHedged = (body: string, hedge: Hedge): Promise<Reply> =>
  new Promise((resolve, reject) => {
    const controllers: AbortController[] = []
    const timers: ReturnType<typeof setTimeout>[] = []
    let failures = 0
    let settled = false
    const settle = (finish: () => void) => {
      if (settled) return
      settled = true
      timers.forEach(clearTimeout)
      controllers.forEach((c) => c.abort())
      finish()
    }
    const launch = () => {
      const controller = new AbortController()
      controllers.push(controller)
      send(body, controller.signal).then(
        (reply) => settle(() => resolve(reply)),
        (err) => {
          if (++failures === hedge.copies) settle(() => reject(err))
        }
      )
    }
    for (let i = 0; i < hedge.copies; i++) {
      timers.push(setTimeout(launch, i * hedge.everyMs))
    }
    timers.push(
      setTimeout(() => settle(() => reject(timedOut())), hedge.deadlineMs)
    )
  })

const sendWithTimeout = async (body: string, ms: number): Promise<Reply> => {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), ms)
  try {
    return await send(body, controller.signal)
  } catch (err) {
    throw controller.signal.aborted ? timedOut() : err
  } finally {
    clearTimeout(timer)
  }
}

// Finds the file a timed-out upload may have made after all.
const findUploaded = async (
  filename: unknown,
  startedAt: number
): Promise<Reply | null> => {
  const reply = await sendHedged(
    JSON.stringify({ action: "listItems", token: getToken() }),
    READ_HEDGE
  )
  if (!reply.ok) return null
  const name = String(filename ?? "").trim()
  const item = (reply.data as BoardItem[]).find(
    (i) =>
      i.name === name &&
      i.uploadedBy !== null &&
      // Generous: the browser's and Google's clocks may disagree.
      Date.parse(i.createdAt) > startedAt - 5 * 60_000
  )
  return item ? { ok: true, data: item } : null
}

const sendUpload = async (body: string, filename: unknown): Promise<Reply> => {
  const startedAt = Date.now()
  let lastError: unknown
  for (let attempt = 0; attempt < UPLOAD_ATTEMPTS; attempt++) {
    if (attempt > 0) {
      const found = await findUploaded(filename, startedAt).catch(() => null)
      if (found) return found
    }
    try {
      return await sendWithTimeout(body, UPLOAD_TIMEOUT_MS)
    } catch (err) {
      lastError = err
    }
  }
  throw lastError
}

export const callBoardApi = async <T>(
  action: string,
  args: Record<string, unknown> = {}
): Promise<T> => {
  const body = JSON.stringify({ action, token: getToken(), ...args })
  const reply =
    action === "upload"
      ? await sendUpload(body, args.filename)
      : await sendHedged(
          body,
          READ_ACTIONS.includes(action) ? READ_HEDGE : WRITE_HEDGE
        )
  if (!reply.ok) {
    if (reply.code === "signed_out") setToken(null)
    throw new ApiError(reply.code, reply.error)
  }
  if (reply.session) setToken(reply.session)
  return reply.data as T
}

export const fileToBase64 = (file: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "")
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })

export const textToBase64 = (text: string): Promise<string> =>
  fileToBase64(new Blob([text], { type: "text/plain;charset=utf-8" }))
