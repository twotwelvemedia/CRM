# Job Brief Form (Google Forms + Apps Script, not Plutio/SuiteDash)

Built entirely on Google Forms, Google Sheets, and Gmail via Apps Script — no dependency on
Plutio, SuiteDash, or any other CRM. Fill this out once per job and the assigned worker
(photographer/videographer) automatically gets a branded email with the full breakdown:
client, date, location, timeline, shots to get, equipment, and notes.

**Who fills it out:** your office/PM, per job — not the worker. The worker only ever receives
the resulting email.

## 1. Build the Google Form

**Fastest way:** run `job-brief-form-builder-script.gs` once — it generates the entire 18-question
Form for you (titled to match the email script below), left unpublished so you can review it
before anyone can submit to it. Full steps are in the comment at the top of that file:
script.google.com → paste it in → run `buildForm` → open the link in the log → review → Publish.

**Manual alternative:** go to forms.google.com → Blank form → title it "Job Brief." Add the
questions below **in this order, with these exact titles** — the Apps Script reads responses
by question title, so a title that doesn't match exactly will come through blank in the email.

| # | Question Title | Type | Required |
|---|---|---|---|
| 1 | Worker Name | Short answer | Yes |
| 2 | Worker Email | Short answer — set Response validation → Text → "Email address" | Yes |
| 3 | Role on This Job | Multiple choice: Lead Photographer, Second Shooter, Videographer, Video + Photo, Assistant/PA | Yes |
| 4 | Client / Company Name | Short answer | Yes |
| 5 | Project / Event Name | Short answer | Yes |
| 6 | Project Type | Dropdown: Commercial, Brand Story, Conference, Podcast, Other | No |
| 7 | Shoot Date | Date | Yes |
| 8 | Call Time | Time | Yes |
| 9 | Estimated Wrap Time | Time | No |
| 10 | Location Name / Address | Paragraph | Yes |
| 11 | Parking / Access Notes | Paragraph | No |
| 12 | On-Site Contact (Name & Phone) | Short answer | No |
| 13 | Timeline / Run of Show | Paragraph — one line per item, e.g. "9:00 AM – Crew arrival & setup" | Yes |
| 14 | Shots to Get | Paragraph — one shot per line, e.g. "Wide establishing shot of venue exterior" | Yes |
| 15 | Equipment Needed / Provided | Paragraph | No |
| 16 | Talent on Set | Short answer | No |
| 17 | Weather / Backup Plan | Paragraph | No (set Yes if an outdoor shoot) |
| 18 | Special Notes / Instructions | Paragraph | No |

In Form Settings, under "Responses," make sure **"Restrict to users in your organization"** is
off (or set correctly for your Workspace) so anyone on your team who needs to send a brief can
access the Form — it's an internal tool, not public.

## 2. Link a response Spreadsheet

Responses tab → click the green Sheets icon → **"Create a new spreadsheet"** (not "Select
existing"). This is required — the Apps Script reads from this Sheet, not from the Form
directly — and letting the Form create its own sheet guarantees the column headers exactly
match the question titles, which is what the email script keys off of.

A separate spreadsheet, "Job Brief — Jobs & Responses," already exists in your Drive with the
same columns laid out by hand. It's there as an optional manual-entry fallback if you ever want
to log or re-send a brief without going through the Form UI — it isn't wired to auto-send on
its own, so for the automated flow, use the sheet the Form creates in this step.

## 3. Install the script

1. Open the linked Spreadsheet → Extensions → Apps Script.
2. Delete the placeholder `myFunction() {}` code.
3. Paste in the entire contents of `job-brief-apps-script.gs`.
4. Save (the project name doesn't matter).

## 4. Brand it

At the top of the script, edit the BRAND / CONFIG constants:

- `STUDIO_NAME` — your studio's name, shown in the email header and sign-off.
- `STUDIO_LOGO_URL` — a hosted image URL (e.g. a logo image uploaded to Drive and shared
  "Anyone with the link," or hosted on your website) for the email header. Leave blank for a
  clean text-only header using `STUDIO_NAME`.
- `BRAND_ACCENT` — hex color for section labels.
- `BRAND_INK` — hex color for the header bar and body text.
- `PM_CONTACT` — who the worker should contact with questions before the shoot (name + phone
  or email).
- `OFFICE_CC_EMAIL` — optional; set this to your own address to get a copy of every brief sent.
  Leave blank to skip.

## 5. Install the trigger (one-time)

In the Apps Script editor, use the function dropdown (top toolbar) to select
`createJobBriefTrigger`, then click **Run**. The first time, Google will ask you to review and
approve permissions (it needs to send Gmail as you, and read the Sheet) — approve them. This
installs an automatic "on form submit" trigger; you only do this once, ever.

## 6. Test it

Submit a test response on the Form — put your own email address in "Worker Email" so you
receive the test. Confirm the email arrives, looks right, and the branding matches. Adjust the
constants or the HTML in `buildHtml_()` in the script as needed, then re-test.

## 7. Day-to-day use

Per job: open the Form, fill in the job's details, hit Submit. The assigned worker gets the
branded Job Brief email within a few seconds — no further action needed. Keep the Form open as
a bookmark for whoever on your team books/assigns jobs.

## Notes

- Each submission is also saved as a row in the linked Spreadsheet, so you have a running log
  of every job brief sent — useful if you ever need to resend one (copy the row's values back
  into a new Form submission, or just forward the original email).
- If you later want this triggered automatically from wherever your jobs actually live (a
  CRM, a scheduling tool, etc.) instead of filled in by hand, the same script can be adapted
  to a webhook-driven `doPost(e)` entry point — ask and this can be built out when you're ready.
