import { getStore } from "@netlify/blobs"
import type { Config, Context } from "@netlify/functions"

const KEY = /^[0-9a-f]{8}-[a-z0-9-]{1,60}\.(?:pdf|png|jpg|gif|webp)$/

// Public: serves the files and pictures uploaded from the admin page.
export default async (req: Request, context: Context) => {
  if (req.method !== "GET") return new Response("Method not allowed", { status: 405 })
  const key = context.params.key
  if (!KEY.test(key)) return new Response("Not found", { status: 404 })
  const hit = await getStore("uploads").getWithMetadata(key, { type: "arrayBuffer" })
  if (!hit) return new Response("Not found", { status: 404 })
  const type = String((hit.metadata as any)?.type ?? "application/octet-stream")
  return new Response(hit.data as ArrayBuffer, {
    headers: {
      "Content-Type": type,
      "Content-Disposition": `inline; filename="${key.slice(9)}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  })
}

export const config: Config = { path: "/uploads/:key" }
