import { getStore } from "@netlify/blobs"
import type { Config } from "@netlify/functions"
import { requireAdmin } from "../lib/auth.mts"

const MAX_BYTES = 5 * 1024 * 1024 // Netlify functions accept up to about 6 MB

// What kind of file is it, judged by its first bytes (not by what the browser says)
function sniff(b: Uint8Array): { type: string; ext: string } | null {
  const starts = (...bytes: number[]) => bytes.every((v, i) => b[i] === v)
  if (starts(0x25, 0x50, 0x44, 0x46)) return { type: "application/pdf", ext: "pdf" }
  if (starts(0x89, 0x50, 0x4e, 0x47)) return { type: "image/png", ext: "png" }
  if (starts(0xff, 0xd8, 0xff)) return { type: "image/jpeg", ext: "jpg" }
  if (starts(0x47, 0x49, 0x46, 0x38)) return { type: "image/gif", ext: "gif" }
  if (starts(0x52, 0x49, 0x46, 0x46) && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return { type: "image/webp", ext: "webp" }
  return null
}

// POST /api/admin/upload   body = the file, header X-Filename = its name. Returns { url }.
// Only PDFs and pictures are accepted.
export default async (req: Request) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 })
  const denied = await requireAdmin(req, true)
  if (denied) return denied

  const bytes = new Uint8Array(await req.arrayBuffer())
  if (!bytes.length) return Response.json({ error: "No file received" }, { status: 400 })
  if (bytes.length > MAX_BYTES) return Response.json({ error: "That file is over 5 MB. Please use a smaller one." }, { status: 413 })
  const kind = sniff(bytes)
  if (!kind) return Response.json({ error: "Only PDF files and pictures (PNG, JPG, GIF, WebP) can be uploaded." }, { status: 415 })

  const rawName = decodeURIComponent(req.headers.get("x-filename") ?? "file").replace(/\.[^.]*$/, "")
  const base = rawName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "file"
  const key = `${crypto.randomUUID().slice(0, 8)}-${base}.${kind.ext}`
  await getStore("uploads").set(key, bytes.buffer as ArrayBuffer, { metadata: { type: kind.type } })
  return Response.json({ url: `/uploads/${key}`, type: kind.type, name: `${base}.${kind.ext}` })
}

export const config: Config = { path: "/api/admin/upload" }
