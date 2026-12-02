# POSHC

One-page landing site for the POSHC out of school hours care program.

Plain HTML/CSS – no build step. Open `index.html` in a browser, or run `python3 -m http.server` and visit http://localhost:8000.

## Site structure
- `/` Welcome page: the POSHC letters artwork (each letter and the circle logo is a separate PNG in `images/welcome/`) that scatters away from the cursor or a tap and springs back, then two stacked buttons: **Cedar College** and **Vacation Care**. The classroom photo (`images/banner.jpg`) sits behind the whole welcome area, under a dark layer. The effect is in `welcome-art.js` (turned off for people who prefer reduced motion). To change how strong it is, edit the numbers in `push()` and `tick()`.
- `/cedar/` and `/vacation-care/` portals with four tabs: **Enrolment**, **Policies & Information** (on desktop the left list drops down to every policy section, with an orange Parent Acknowledgement row at the end; on phones there are Policies and Parent Acknowledgement buttons inside the section), **Spike**, **Current Program**. On desktop it is a list on the left with the chosen section on the right (Enrolment shown first). The script finds tabs by `data-kind` (`policies`, `spike`) rather than by position, so tabs can be reordered in the HTML. On phones it is expandable rows, all closed.
- Headers: the welcome page has none. The portal pages have no header bar; the logo and the "All services" back button float over the photo banner (`site-header--float`). The enquiry, thank-you and admin pages keep the black header bar.
- `handbook/content.html` is the Policies & Information text (formerly the Family Handbook; the folder name is unchanged). Parts marked `data-s="cedar"` or `data-s="vac"` show for that service only. Edit it once and both portals update.
- `acknowledgement/content.html` is the Parent Acknowledgement form. Submissions are saved to the `acknowledgements` table by `netlify/functions/save-submission.mts`. Parents draw a signature (saved as a small PNG in `signature_image`) and also type their name. `__forms.html` is a hidden copy of the form so Netlify detects it at deploy time; keep its field names identical.
- Parent Acknowledgement is promoted three ways (all in `portal.js`): an orange "Action needed" banner above the policies, a button after the last policy section, and a "Required" tag on the list row / phone button. After a family submits, those switch to "Done" on that device only (remembered in the browser). The site has no parent login, so it can't force completion or know who hasn't done it; compare the admin list against enrolments.
- Enrolment tab (first tab): four steps plus a download button. The PDFs are in `forms/` (`POSHC-Cedar-Enrolment-Form.pdf`, `POSHC-Vacation-Care-Enrolment-Form.pdf`). To update a form, replace the file with the same name. The wording is in `cedar/index.html` and `vacation-care/index.html`.
- Welcome Guide tab (both portals, after Policies & Information): content from the "Welcome to POSHC" brochure is in `guide/content.html`. Each `<section>` with an `id` and `data-title` becomes an entry in the dropdown in the left list. Parts marked `data-s="cedar"` or `data-s="vac"` show for that portal only (Where to find us is different for each); a whole section can be hidden for one portal by adding `data-s="cedar"` to the `<section>`. Reception students, Managing your bookings, Green wristband and Vacation Care are Cedar College only.
- `spike/content.html` is the Spike parent app guide. Each `<section>` with a `data-title` becomes an entry in the Spike dropdown in the left list (desktop), so add `id` and `data-title` to any new section.
- Spike content is the Spike parent app guide (Open Spike link taken from the QR code in the Spike presentation)
- `portal.js` loads those two files into the portals and builds the "Jump to" list
- `/enquiry.html?service=cedar|vacation` enquiry form (Netlify Form). Not linked from the portals for now.
- `/admin/` enquiries admin (login required)

- Logo: `images/logo.png` (light green) is used in the black header and as the browser tab icon.

## To do
- Banner photo: `images/banner.jpg` (already cropped to remove the dark door frames on both sides) is used on both portals and the welcome page. To change it, replace the file (about 1800px wide, under 400 KB), or use a different file per portal by editing the `--banner-image` in `cedar/index.html` and `vacation-care/index.html`. `--banner-position` sets which part of the photo shows.
- Add the current program for each service (the Current Program row in `cedar/index.html` and `vacation-care/index.html`)
- Have the client proof-read the Policies & Information text (drafted from the Cedar and Vac Care family handbook PDFs)

## Editing the website text (`/admin/` → Edit website)
The admin page has an **Edit website** tab: the real Cedar College or Vacation Care page, where the text of every section can be edited in place (Enrolment, each Policies & Information section, each Welcome Guide section, each Spike section and Current Program). Each section has its own **Save this section** bar, and **Save all changes** sits at the top. Saved text goes live straight away (no deploy needed). Every save is also kept in the database (`content_versions`), but there is no History button for now. **Back to original** removes the edit and shows the text from the site files again.
- Under each section the editor shows "Last edited by <name> on <date>" (the name and email of whoever saved it are stored with the edit).
- Edits are stored in the database (`content_sections`, `content_versions`), not in the site files. The page fetches them from `/api/content` (cached on Netlify's CDN for a few minutes, cleared on every save) and swaps them in over the original text (`portal.js`). If that request fails, visitors see the original text.
- Policies, Welcome Guide and Spike text is shared by both services (edit once); parts marked for one service only (for example the Cedar College address) are edited while viewing that service. Enrolment and Current Program are separate for each service.
- Only plain page content is kept (headings, paragraphs, lists, links, tables, pictures). Anything else is removed when saving (`netlify/lib/content.mts`).
- Clicking a button on the edit page opens a small box with two lines, the button text and the link address (a plain link only shows the address) (for example the enrolment form download, Open Spike and the map buttons). The page has no upload button for now. The upload backend is built and ready (`/api/admin/upload`, stored in Netlify Blobs and served from `/uploads/...`) if a button is wanted later.
- The Parent Acknowledgement form and the printed copy are not editable here, because they are what parents agree to.
- Needs a production deploy to be published once so the new database tables are created.

## Enquiries admin (`/admin/`)
Fun touches on the admin page (all in `admin/index.html`): the greeting changes with the time of day (Good morning / afternoon / evening), and on special days the children wear hats and the greeting changes (1 to 25 December: Santa hats and "Merry Christmas,"; all of January: party hats and "Happy New Year,"; Easter weekend, Good Friday to Easter Monday: bunny ears and "Happy Easter,"). The greeting is always one size, chosen so the longest greeting word fits the column; longer greetings wrap onto another line. Add `?theme=santa`, `?theme=easter` or `?theme=party` to the admin address to see a theme on any day. When something is published or saved, a child pops up, waves and says so, with confetti. Acknowledgements that arrived since the browser last looked get a "New!" tag and a child peeking over the card, and an empty list shows a child peeking over a box saying "It's quiet today. Enjoy it!". Term start dates are not built in (they change each year), so there is no first-day-of-term theme yet.

The grey column on the left of the admin page ends with a **Verse of the day** (King James Version, public domain), shown over a photo. There are 365 verses in `admin/verses.js`, one for each date of the year (29 February shows 28 February's), the same for everybody, using Adelaide's date. All are about how God and Jesus love, welcome and care for children, and how God loves his children. The text was taken from a public-domain KJV text file, not typed from memory. To change one, edit its line in that file.

The Enquiries tab is switched off for now (no page links to the enquiry form), so `/admin/` shows only Acknowledgements. To bring it back, set `SHOW_ENQUIRIES = true` near the top of the script in `admin/index.html`.

Enquiry form submissions are saved to a Netlify Database (Postgres) table `enquiries` by `netlify/functions/save-enquiry.mts` (schema in `netlify/database/migrations/`). The admin page reads and manages them behind a Netlify Identity login (role `admin`): change status (new/contacted/enrolled/closed), add internal notes, delete, export CSV.

Enquiries and Parent Acknowledgements older than 12 months are deleted automatically on the 1st of each month (`purge-old-records.mts`, change `RETENTION_MONTHS` to adjust). Export a CSV from the admin page first if a copy is needed. Families will need to complete the acknowledgement again once theirs has been deleted.

One-time Netlify setup (dashboard only, after this is merged and deployed):
1. **Forms → Enable form detection**, then redeploy.
2. **Project configuration → Identity → Enable Identity**, set registration to **Invite only**.
3. **Identity → Users → Invite users** (each admin's email). The emailed link opens an account setup page on `/admin/` asking for full name, email address, password and the password again. After that they log in with their email address and password. (The site root forwards invite and reset links there; the browser code is `admin/identity.js`, a bundle of `@netlify/identity`.) After they set a password, edit the user in Identity and add the role `admin` (it is never granted automatically). Until then they see "hasn't been given admin access yet". "Forgot your password?" on the login page sends a reset link that uses the same page.
4. **Forms → Notifications → Add notification → Email** to `poshc@futures.family`, so each acknowledgement (and enquiry) is also emailed. Do this for the `acknowledgement` form at least.

5. **Emailed copy of the Parent Acknowledgement (not switched on yet).** Right now, after submitting, parents see an on-screen copy with a "Save or print your copy" button. The code to also email them is ready but dormant: it needs an `email` field added back to the form (`acknowledgement/content.html` and `__forms.html`) and the setup below. A copy would be sent from the poshc@futures.family mailbox by a small Google Apps Script (`google-apps-script/ack-mailer.gs`). One-time setup, signed in to Google as poshc@futures.family:
   1. Go to script.google.com, **New project**, name it `POSHC acknowledgement mailer`, and paste in the contents of `google-apps-script/ack-mailer.gs`.
   2. **Project Settings (gear) → Script properties → Add**: name `SECRET`, value a long random password (keep a copy for step 4).
   3. **Deploy → New deployment → Web app**: Execute as **Me**, Who has access **Anyone**. Approve the permission to send email. Copy the web app URL (ends in `/exec`).
   4. In Netlify → Project configuration → Environment variables add `MAILER_URL` (the `/exec` URL) and `MAILER_SECRET` (the same password as `SECRET`, marked secret), then redeploy and publish.
   Until both are set the acknowledgement is still saved, but no email is sent. The password in the script and in Netlify must match or the script refuses the request. Sending limit: about 1,500 recipients a day on Google Workspace. The parent's email is used only to send the copy; Netlify Forms keeps its own copy of each submission in the dashboard.

Only enquiries received after this is deployed appear in `/admin/`; earlier ones stay in the Netlify Forms tab.

The database is provisioned and migrations applied automatically on the first deploy to `main` (needs a Credit-based Netlify plan). Never edit an applied migration; add a new one instead.
