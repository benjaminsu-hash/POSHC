// Emails a copy of a Parent Acknowledgement to the parent who filled it out.
// Sent through the poshc@futures.family Google mailbox using a small Google Apps Script. Needs two
// environment variables in Netlify:
//   MAILER_URL     the Apps Script web app URL (ends in /exec)
//   MAILER_SECRET  a long random password shared with the script
// If either is missing the email is skipped quietly; the acknowledgement is still saved.

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

export const isEmail = (s: string) => /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(s) && s.length <= 320

export interface AckCopy {
  to: string
  service: string
  family: string
  parents: string
  children: string
  signature: string
  signatureImage: string | null // PNG data URL
}

export function buildAckEmail(a: AckCopy, when = new Date()) {
  const place = a.service === "vacation" ? "Vacation Care" : a.service === "cedar" ? "Cedar College" : "POSHC"
  const date = when.toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric", timeZone: "Australia/Adelaide" })
  const rows: [string, string][] = [
    ["Service", place],
    ["Family name", a.family],
    ["Parent name/s", a.parents],
    ["Children name/s", a.children],
    ["Signed (typed name)", a.signature],
    ["Date", date],
  ]
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;color:#111;max-width:560px">
<h2 style="margin:0 0 12px">Thank you, we’ve received your Parent Acknowledgement</h2>
<p>This is your copy, so you know it has been completed. You don’t need to do anything else.</p>
<table style="border-collapse:collapse;width:100%">${rows
    .map(([k, v]) => `<tr><td style="padding:6px 10px 6px 0;color:#555;vertical-align:top">${esc(k)}</td><td style="padding:6px 0"><strong>${esc(v)}</strong></td></tr>`)
    .join("")}</table>
<p style="margin-top:16px"><strong>By completing the form you confirmed that:</strong></p>
<ul>
<li>You agree to notify POSHC of any changes that may affect the education and care of your child.</li>
<li>You have read the Policies &amp; Information and understand the commitment POSHC is undertaking and your responsibilities to the Service.</li>
<li>You have completed the enrolment form at the Service and agree to comply with the requirements in the Policies &amp; Information and the Service’s policies.</li>
</ul>
${a.signatureImage ? "<p>Your drawn signature is attached to this email.</p>" : ""}
<p>If any of your details change, please let us know: <a href="mailto:poshc@futures.family">poshc@futures.family</a> or 0420 244 150.</p>
<p>POSHC, 57 Darley Rd, Paradise SA 5075</p>
</div>`
  const attachments = a.signatureImage
    ? [{ filename: "signature.png", content: a.signatureImage.replace(/^data:image\/png;base64,/, "") }]
    : []
  return { subject: "Your copy of the POSHC Parent Acknowledgement", html, attachments }
}

// Returns true if the email was handed to the mailer. Never throws.
// The mailer is a small Google Apps Script web app that runs as the poshc@futures.family mailbox
// (see google-apps-script/ack-mailer.gs), so the email comes from that address.
export async function sendAckCopy(a: AckCopy, env: Record<string, string | undefined>, fetchFn: typeof fetch = fetch): Promise<boolean> {
  const url = env.MAILER_URL
  const secret = env.MAILER_SECRET
  if (!url || !secret || !isEmail(a.to)) return false
  try {
    const { subject, html, attachments } = buildAckEmail(a)
    const res = await fetchFn(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" }, // text/plain avoids a CORS preflight; the script reads it as JSON
      body: JSON.stringify({ secret, to: a.to, subject, html, signaturePng: attachments[0]?.content ?? null }),
      redirect: "follow",
    })
    const body: any = await res.json().catch(() => null)
    const ok = res.ok && body?.ok === true
    if (!ok) console.error("Acknowledgement copy not sent:", res.status, body?.error ?? "")
    return ok
  } catch (err) {
    console.error("Acknowledgement copy not sent:", err)
    return false
  }
}
