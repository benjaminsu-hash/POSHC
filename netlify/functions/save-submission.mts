import { getDatabase } from "@netlify/database"
import { sendAckCopy } from "../lib/ack-email.mts"

const clip = (v: unknown, max: number) => {
  const s = (Array.isArray(v) ? v.join(", ") : String(v ?? "")).trim()
  return s ? s.slice(0, max) : null
}

// Runs automatically each time a Netlify form is submitted.
// Saves the submission to the database: enquiries, or parent acknowledgements.
export default {
  async formSubmitted(event: any) {
    const d = event?.data ?? {}
    const service = ["cedar", "vacation"].includes(String(d.service)) ? String(d.service) : "general"
    const db = getDatabase()

    // Parent acknowledgement form
    if (d["record-type"] === "acknowledgement") {
      const family = clip(d["family-name"], 200)
      const parents = clip(d["parent-names"], 300)
      const children = clip(d["children-names"], 500)
      const signature = clip(d.signature, 200)
      if (!family || !parents || !children || !signature || d.agree !== "yes") return // incomplete: ignore
      // Drawn signature: only accept a reasonably small PNG data URL
      const img = String(d["signature-image"] ?? "")
      const signatureImage = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(img) && img.length <= 200_000 ? img : null
      await db.sql`
        INSERT INTO acknowledgements (service, family_name, parent_names, children_names, signature, signature_image)
        VALUES (${service}, ${family}, ${parents}, ${children}, ${signature}, ${signatureImage})`
      // Email the parent a copy (their email address is used only to send this and is not saved by us)
      const to = clip(d.email, 320)
      if (to) await sendAckCopy({ to, service, family, parents, children, signature, signatureImage }, process.env)
      return
    }

    // Enquiry form
    const careRaw = d.care
    const care: string[] = (Array.isArray(careRaw) ? careRaw : careRaw ? [careRaw] : [])
      .map((c: unknown) => String(c).slice(0, 40))
      .slice(0, 5)
    const startDate = /^\d{4}-\d{2}-\d{2}$/.test(String(d["start-date"] ?? "")) ? String(d["start-date"]) : null

    await db.sql`
      INSERT INTO enquiries (service, parent_name, email, phone, child_first_name, year_level, care, start_date, message)
      VALUES (
        ${service},
        ${clip(d["parent-name"], 200) ?? "(no name)"},
        ${clip(d.email, 320) ?? ""},
        ${clip(d.phone, 50)},
        ${clip(d["child-first-name"], 100)},
        ${clip(d["year-level"], 50)},
        ${care}::text[],
        ${startDate}::date,
        ${clip(d.message, 5000)}
      )`
  },
}
