import { getDatabase } from "@netlify/database"
import { purgeCache } from "@netlify/functions"
import type { Config } from "@netlify/functions"
import { requireAdminUser } from "../lib/auth.mts"
import { cleanHtml, KEY, MAX_HTML } from "../lib/content.mts"

const KEEP_VERSIONS = 40

async function refreshPublicCache() {
  try { await purgeCache({ tags: ["poshc-content"] }) } catch (err) { console.error("Could not clear the content cache:", err) }
}

// GET    /api/admin/content                           who last edited each section
// PUT    /api/admin/content?key=...   body { html }   save a section (goes live straight away)
// DELETE /api/admin/content?key=...                   go back to the original text of that section
export default async (req: Request) => {
  if (req.method !== "GET" && req.method !== "PUT" && req.method !== "DELETE") return new Response("Method not allowed", { status: 405 })
  const { denied, email, name } = await requireAdminUser(req, req.method !== "GET")
  if (denied) return denied

  if (req.method === "GET") {
    const db0 = getDatabase()
    const meta = await db0.sql`
      SELECT key, updated_at AS "updatedAt", updated_by AS "updatedBy", updated_by_name AS "updatedByName" FROM content_sections`
    return Response.json({ meta }, { headers: { "Cache-Control": "no-store" } })
  }

  const key = new URL(req.url).searchParams.get("key") ?? ""
  if (!KEY.test(key)) return Response.json({ error: "Unknown section" }, { status: 400 })
  const db = getDatabase()

  if (req.method === "DELETE") {
    await db.sql`DELETE FROM content_sections WHERE key = ${key}`
    await db.sql`INSERT INTO content_versions (key, html, action, saved_by, saved_by_name) VALUES (${key}, NULL, 'revert', ${email}, ${name})`
    await refreshPublicCache()
    return Response.json({ ok: true })
  }

  let body: any
  try { body = await req.json() } catch { return Response.json({ error: "Bad request" }, { status: 400 }) }
  if (typeof body?.html !== "string" || body.html.length > MAX_HTML) return Response.json({ error: "Too long or missing" }, { status: 400 })
  const html = cleanHtml(body.html)
  if (!html) return Response.json({ error: "A section can't be empty. Use “Back to original” instead." }, { status: 400 })

  await db.sql`
    INSERT INTO content_sections (key, html, updated_by, updated_by_name) VALUES (${key}, ${html}, ${email}, ${name})
    ON CONFLICT (key) DO UPDATE SET html = EXCLUDED.html, updated_at = now(), updated_by = EXCLUDED.updated_by, updated_by_name = EXCLUDED.updated_by_name`
  await db.sql`INSERT INTO content_versions (key, html, action, saved_by, saved_by_name) VALUES (${key}, ${html}, 'save', ${email}, ${name})`
  await db.sql`
    DELETE FROM content_versions WHERE key = ${key} AND id NOT IN (
      SELECT id FROM content_versions WHERE key = ${key} ORDER BY saved_at DESC LIMIT ${KEEP_VERSIONS})`
  await refreshPublicCache()
  return Response.json({ ok: true, html, updatedAt: new Date().toISOString(), updatedBy: email, updatedByName: name })
}

export const config: Config = { path: "/api/admin/content" }
