import { getDatabase } from "@netlify/database"
import type { Config } from "@netlify/functions"

// Public: the edited sections of the site. The pages fetch this and swap the text in.
// Cached on Netlify's CDN; saving a section clears that cache (see admin-content.mts).
export default async (req: Request) => {
  if (req.method !== "GET") return new Response("Method not allowed", { status: 405 })
  const db = getDatabase()
  const rows = await db.sql`SELECT key, html FROM content_sections`
  const sections: Record<string, string> = {}
  for (const r of rows as any[]) sections[r.key] = r.html
  return Response.json(
    { sections },
    {
      headers: {
        "Cache-Control": "public, max-age=0, must-revalidate",
        "Netlify-CDN-Cache-Control": "public, s-maxage=300, stale-while-revalidate=60",
        "Cache-Tag": "poshc-content",
      },
    },
  )
}

export const config: Config = { path: "/api/content" }
