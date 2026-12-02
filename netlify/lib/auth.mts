import { getUser, verifyRequestOrigin } from "@netlify/identity"

// Returns a Response to send back if the caller is NOT an allowed admin, otherwise null.
export async function requireAdmin(req: Request, mutating = false): Promise<Response | null> {
  if (mutating) {
    try {
      verifyRequestOrigin(req) // CSRF protection for state-changing requests
    } catch {
      return new Response("Forbidden", { status: 403 })
    }
  }
  const user: any = await getUser()
  if (!user) return new Response("Unauthorized", { status: 401 })
  const roles: string[] = user.roles ?? user.app_metadata?.roles ?? []
  if (!roles.includes("admin")) return new Response("Forbidden", { status: 403 })
  return null
}

// Same check as requireAdmin, but also returns the admin's email (for "saved by").
export async function requireAdminUser(req: Request, mutating = false): Promise<{ denied: Response | null; email: string; name: string }> {
  const denied = await requireAdmin(req, mutating)
  if (denied) return { denied, email: "", name: "" }
  const user: any = await getUser()
  return {
    denied: null,
    email: String(user?.email ?? "").slice(0, 320),
    name: String(user?.name ?? user?.userMetadata?.full_name ?? user?.user_metadata?.full_name ?? "").slice(0, 100),
  }
}
