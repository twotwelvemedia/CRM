/**
 * JOB BRIEF — auto-email script
 * ---------------------------------------------------------------
 * Fill out the linked "Job Brief" Google Form for each job; on submit,
 * this script emails the assigned worker a branded breakdown of the
 * job (client, date, location, timeline, shot list, etc). Nothing here
 * depends on your CRM platform — it's plain Google Forms + Sheets +
 * Gmail, so it works the same regardless of what else you use.
 *
 * SETUP — full walkthrough in templates/forms/job-brief-form-fields.md.
 * Short version:
 *   1. Build the Google Form with the exact question titles listed in
 *      job-brief-form-fields.md (titles must match the FIELD map below).
 *   2. Open the Form's Responses tab → click the Sheets icon to create
 *      a linked response Spreadsheet.
 *   3. In that Spreadsheet: Extensions → Apps Script, delete the
 *      placeholder code, paste this whole file in, and save.
 *   4. Update the BRAND / CONFIG constants directly below.
 *   5. In the Apps Script editor, pick "createJobBriefTrigger" from the
 *      function dropdown and click Run once. Approve the permissions
 *      it asks for (send Gmail, read the Sheet) — this installs the
 *      on-submit trigger. You only do this once.
 *   6. Submit a test response on the Form (use your own email as
 *      Worker Email) to confirm it arrives and looks right.
 *   7. From then on: fill out the Form per job, hit submit, done — the
 *      assigned worker gets the branded brief automatically.
 */

// ---------- BRAND / CONFIG — Two Twelve Media ----------
const STUDIO_NAME = "Two Twelve Media";
const STUDIO_LOGO_URL = "https://lh3.googleusercontent.com/d/1tEvWKNZCUbud0SmhepoJcIZRIsS8rzxf";
const BRAND_ACCENT = "#C8B08D";       // section-label / accent color — brand tan/gold
const BRAND_INK = "#19191A";          // header bar + body text color — brand near-black
const OFFICE_CC_EMAIL = "";           // optional: your own address, CC'd on every brief sent — leave blank to skip
// Note: who the worker should contact with questions ("PM Contact") is NOT a
// constant — it changes per job, so it's its own Form question instead (see FIELD.pmContact).
// -------------------------------------------------------------------

// Google Form question titles -> internal keys. If you rename a question in
// the Form, update its title here to match, or that field will come through blank.
const FIELD = {
  workerName: "Worker Name",
  workerEmail: "Worker Email",
  role: "Role on This Job",
  pmContact: "Producer/PM Contact (Name & Phone or Email)",
  client: "Client / Company Name",
  project: "Project / Event Name",
  projectType: "Project Type",
  shootDate: "Shoot Date",
  callTime: "Call Time",
  wrapTime: "Estimated Wrap Time",
  location: "Location Name / Address",
  parking: "Parking / Access Notes",
  onsiteContact: "On-Site Contact (Name & Phone)",
  timeline: "Timeline / Run of Show",
  shotList: "Shots to Get",
  equipment: "Equipment Needed / Provided",
  talent: "Talent on Set",
  weather: "Weather / Backup Plan",
  notes: "Special Notes / Instructions"
};

function onJobBriefSubmit(e) {
  const v = readResponse_(e);
  if (!v[FIELD.workerEmail]) return; // no recipient on this response, nothing to send

  const subject = "Job Brief: " + (v[FIELD.project] || "Untitled Job") +
    (v[FIELD.shootDate] ? " — " + v[FIELD.shootDate] : "");

  GmailApp.sendEmail(v[FIELD.workerEmail], subject, buildText_(v), {
    htmlBody: buildHtml_(v),
    name: STUDIO_NAME,
    cc: OFFICE_CC_EMAIL || undefined
  });
}

function createJobBriefTrigger() {
  // Run this once, manually, from the Apps Script editor to install the trigger.
  removeExistingJobBriefTriggers_();
  ScriptApp.newTrigger("onJobBriefSubmit")
    .forSpreadsheet(SpreadsheetApp.getActive())
    .onFormSubmit()
    .create();
  Logger.log("Trigger installed — new Form submissions will now send a Job Brief email.");
}

function removeExistingJobBriefTriggers_() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === "onJobBriefSubmit") ScriptApp.deleteTrigger(t);
  });
}

function readResponse_(e) {
  const out = {};
  const named = e && e.namedValues ? e.namedValues : {};
  Object.keys(named).forEach(function (title) {
    out[title] = (named[title][0] || "").trim();
  });
  return out;
}

function escapeHtml_(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function linesToHtmlList_(text, prefix) {
  const lines = String(text || "").split("\n").map(function (l) { return l.trim(); }).filter(Boolean);
  if (!lines.length) return '<p style="margin:0;color:#78716C;">—</p>';
  return '<ul style="margin:0;padding-left:20px;">' +
    lines.map(function (l) {
      return '<li style="margin-bottom:6px;">' + (prefix || "") + escapeHtml_(l) + "</li>";
    }).join("") +
    "</ul>";
}

function plainOrDash_(value) {
  return value ? '<p style="margin:0;">' + escapeHtml_(value) + "</p>" : '<p style="margin:0;color:#78716C;">—</p>';
}

function section_(title, bodyHtml) {
  return '<tr><td style="padding:18px 28px 0 28px;">' +
    '<div style="font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:' + BRAND_ACCENT + ';margin-bottom:6px;">' +
    escapeHtml_(title) + "</div>" +
    '<div style="font-size:14px;line-height:1.5;color:' + BRAND_INK + ';">' + bodyHtml + "</div>" +
    "</td></tr>";
}

function row_(label, value) {
  return "<tr>" +
    '<td style="padding:3px 10px 3px 0;color:#78716C;white-space:nowrap;vertical-align:top;">' + escapeHtml_(label) + "</td>" +
    '<td style="padding:3px 0;vertical-align:top;">' + (value ? escapeHtml_(value) : "—") + "</td>" +
    "</tr>";
}

function buildHtml_(v) {
  const logo = STUDIO_LOGO_URL
    ? '<img src="' + STUDIO_LOGO_URL + '" alt="' + escapeHtml_(STUDIO_NAME) + '" style="max-height:36px;display:block;">'
    : '<div style="font-size:18px;font-weight:700;color:#fff;">' + escapeHtml_(STUDIO_NAME) + "</div>";

  const overview =
    '<table style="width:100%;font-size:14px;color:' + BRAND_INK + ';">' +
    row_("Client", v[FIELD.client]) +
    row_("Project", v[FIELD.project]) +
    row_("Project Type", v[FIELD.projectType]) +
    row_("Your Role", v[FIELD.role]) +
    "</table>";

  const dateLocation =
    '<table style="width:100%;font-size:14px;color:' + BRAND_INK + ';">' +
    row_("Date", v[FIELD.shootDate]) +
    row_("Call Time", v[FIELD.callTime]) +
    row_("Est. Wrap", v[FIELD.wrapTime]) +
    row_("Location", v[FIELD.location]) +
    row_("Parking / Access", v[FIELD.parking]) +
    row_("On-Site Contact", v[FIELD.onsiteContact]) +
    "</table>";

  return '<!DOCTYPE html><html><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1"></head>' +
    '<body style="margin:0;padding:0;background:#fff;">' +
    '<div style="font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Helvetica,Arial,sans-serif;max-width:600px;margin:0 auto;background:#fff;">' +
    '<table style="width:100%;border-collapse:collapse;">' +
    '<tr><td style="background:' + BRAND_INK + ';padding:20px 28px;">' + logo +
    '<div style="color:#fff;font-size:22px;font-weight:700;margin-top:10px;">Job Brief</div>' +
    '<div style="color:#D6D3D1;font-size:14px;">' + escapeHtml_(v[FIELD.project] || "") + "</div>" +
    "</td></tr>" +
    section_("Overview", overview) +
    section_("Date, Call Time & Location", dateLocation) +
    section_("Timeline / Run of Show", linesToHtmlList_(v[FIELD.timeline])) +
    section_("Shots to Get", linesToHtmlList_(v[FIELD.shotList], "☐ ")) +
    section_("Equipment", plainOrDash_(v[FIELD.equipment])) +
    section_("Talent on Set", plainOrDash_(v[FIELD.talent])) +
    section_("Weather / Backup Plan", plainOrDash_(v[FIELD.weather])) +
    section_("Special Notes", plainOrDash_(v[FIELD.notes])) +
    '<tr><td style="padding:22px 28px 26px 28px;border-top:1px solid #E7E5E4;margin-top:10px;">' +
    '<p style="margin:0;font-size:13px;color:#78716C;">Questions before the shoot? Contact ' + escapeHtml_(v[FIELD.pmContact] || "the office") + ".</p>" +
    '<p style="margin:8px 0 0 0;font-size:13px;color:#78716C;">— ' + escapeHtml_(STUDIO_NAME) + "</p>" +
    "</td></tr>" +
    "</table></div>" +
    "</body></html>";
}

function buildText_(v) {
  function block(title, body) {
    return title.toUpperCase() + "\n" + (body || "—") + "\n\n";
  }
  function lines(text) {
    const l = String(text || "").split("\n").map(function (x) { return x.trim(); }).filter(Boolean);
    return l.length ? l.join("\n") : "—";
  }
  return "Hi " + (v[FIELD.workerName] || "") + ",\n\n" +
    "Here's the job brief for " + (v[FIELD.project] || "this job") + ".\n\n" +
    block("Client", v[FIELD.client]) +
    block("Project Type / Role", (v[FIELD.projectType] || "") + " — " + (v[FIELD.role] || "")) +
    block("Date", v[FIELD.shootDate]) +
    block("Call Time / Est. Wrap", (v[FIELD.callTime] || "") + " / " + (v[FIELD.wrapTime] || "")) +
    block("Location", v[FIELD.location]) +
    block("Parking / Access", v[FIELD.parking]) +
    block("On-Site Contact", v[FIELD.onsiteContact]) +
    block("Timeline / Run of Show", lines(v[FIELD.timeline])) +
    block("Shots to Get", lines(v[FIELD.shotList])) +
    block("Equipment", v[FIELD.equipment]) +
    block("Talent on Set", v[FIELD.talent]) +
    block("Weather / Backup Plan", v[FIELD.weather]) +
    block("Special Notes", v[FIELD.notes]) +
    "Questions before the shoot? Contact " + (v[FIELD.pmContact] || "the office") + ".\n\n" +
    "— " + STUDIO_NAME;
}
