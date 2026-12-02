import { getDatabase } from "@netlify/database"
import type { Config } from "@netlify/functions"
import { requireAdmin } from "../lib/auth.mts"
import { KEY } from "../lib/content.mts"

// GET /api/admin/content-versions?key=...  the saved versions of one section, newest first
export default async (req: Request) => {
  if (req.method !== "GET") return new Response("Method not allowed", { status: 405 })
  const denied = await requireAdmin(req)
  if (denied) return denied
  const key = new URL(req.url).searchParams.get("key") ?? ""
  if (!KEY.test(key)) return Response.json({ error: "Unknown section" }, { status: 400 })
  const db = getDatabase()
  const versions = await db.sql`
    SELECT id, action, html, saved_at AS "savedAt", saved_by AS "savedBy", saved_by_name AS "savedByName"
    FROM content_versions WHERE key = ${key} ORDER BY saved_at DESC LIMIT 40`
  return Response.json({ versions }, { headers: { "Cache-Control": "no-store" } })
}

export const config: Config = { path: "/api/admin/content-versions" }
