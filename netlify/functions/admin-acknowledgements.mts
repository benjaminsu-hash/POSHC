import { getDatabase } from "@netlify/database"
import type { Config } from "@netlify/functions"
import { requireAdmin } from "../lib/auth.mts"

export default async (req: Request) => {
  if (req.method !== "GET") return new Response("Method not allowed", { status: 405 })
  const denied = await requireAdmin(req)
  if (denied) return denied

  const db = getDatabase()
  const acknowledgements = await db.sql`
    SELECT id,
           received_at    AS "receivedAt",
           service,
           family_name    AS "familyName",
           parent_names   AS "parentNames",
           children_names AS "childrenNames",
           signature,
           signature_image AS "signatureImage"
    FROM acknowledgements
    ORDER BY received_at DESC
    LIMIT 2000`

  return Response.json({ acknowledgements }, { headers: { "Cache-Control": "no-store" } })
}

export const config: Config = { path: "/api/admin/acknowledgements" }
