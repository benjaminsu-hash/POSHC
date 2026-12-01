import { getDatabase } from "@netlify/database"
import type { Config, Context } from "@netlify/functions"
import { requireAdmin } from "../lib/auth.mts"

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// DELETE = permanently remove one acknowledgement.
export default async (req: Request, context: Context) => {
  if (req.method !== "DELETE") return new Response("Method not allowed", { status: 405 })
  const denied = await requireAdmin(req, true)
  if (denied) return denied

  const id = context.params.id
  if (!UUID.test(id)) return new Response("Bad id", { status: 400 })

  const db = getDatabase()
  await db.sql`DELETE FROM acknowledgements WHERE id = ${id}::uuid`
  return Response.json({ ok: true })
}

export const config: Config = { path: "/api/admin/acknowledgements/:id" }
