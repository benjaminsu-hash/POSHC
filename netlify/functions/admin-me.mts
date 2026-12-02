import { getUser } from "@netlify/identity"
import type { Config } from "@netlify/functions"
import { requireAdmin } from "../lib/auth.mts"

// GET /api/admin/me  who is logged in (used for the "Hello …" greeting on the admin page)
export default async (req: Request) => {
  if (req.method !== "GET") return new Response("Method not allowed", { status: 405 })
  const denied = await requireAdmin(req)
  if (denied) return denied
  const user: any = await getUser()
  return Response.json(
    {
      name: String(user?.name ?? user?.userMetadata?.full_name ?? user?.user_metadata?.full_name ?? "").slice(0, 100),
      email: String(user?.email ?? "").slice(0, 320),
    },
    { headers: { "Cache-Control": "no-store" } },
  )
}

export const config: Config = { path: "/api/admin/me" }
