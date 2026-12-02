import sanitizeHtml from "sanitize-html"

// Which sections of the site can be edited. The key says where the section lives:
//   handbook:<section id>   Policies & Information      guide:<section id>   Welcome Guide
//   spike:<section id>      Spike                       enrol:<service>      Enrolment
//   program:<service>       Current Program             (service = cedar or vacation)
export const KEY = /^(?:(?:handbook|guide|spike):[a-z0-9-]{1,60}|(?:enrol|program):(?:cedar|vacation))$/
export const MAX_HTML = 300_000

// Only plain, safe page content is kept. Scripts, styles, forms, event handlers and odd links are removed.
const options: sanitizeHtml.IOptions = {
  allowedTags: [
    "h2", "h3", "h4", "p", "br", "hr", "ul", "ol", "li", "strong", "b", "em", "i", "u", "s", "strike", "small", "blockquote",
    "a", "img", "div", "span", "address",
    "table", "thead", "tbody", "tr", "th", "td",
  ],
  allowedAttributes: {
    a: ["href", "target", "rel", "download"],
    img: ["src", "alt", "width", "height"],
    th: ["colspan", "rowspan"],
    td: ["colspan", "rowspan"],
    "*": ["class", "id", "data-s"],
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowedSchemesByTag: { img: ["https"] },
  allowProtocolRelative: false,
  // A picture whose address was rejected would be an empty box, so drop it
  exclusiveFilter: (frame) => frame.tag === "img" && !frame.attribs.src,
  transformTags: {
    // Links that open in a new tab get rel="noopener"
    a: (tag, attribs) => ({
      tagName: "a",
      attribs: attribs.target === "_blank" ? { ...attribs, rel: "noopener noreferrer" } : attribs,
    }),
  },
}

export function cleanHtml(input: unknown): string {
  const html = typeof input === "string" ? input : ""
  const clean = sanitizeHtml(html, options)
  return clean
    .replace(/\sclass="\s*"/g, "")
    .replace(/\sid="\s*"/g, "")
    .trim()
}
