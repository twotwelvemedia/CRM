/**
 * JOB BRIEF — one-time form builder script
 * ---------------------------------------------------------------
 * Run this once to generate the actual "Job Brief" Google Form, with
 * all 18 questions already in place and titled to match the FIELD map
 * in job-brief-apps-script.gs. You do NOT need to build the form by
 * hand field-by-field — this does it for you.
 *
 * HOW TO USE:
 *   1. Go to script.google.com → New project.
 *   2. Delete the placeholder code, paste this whole file in, save.
 *   3. Pick "buildForm" from the function dropdown and click Run.
 *      Google will ask you to approve permissions (it needs to create
 *      a Form in your account) — approve them; it's your own script.
 *   4. Check the execution log (View → Logs) for a line like
 *      "Edit and publish your form here: https://docs.google.com/forms/...".
 *      Open that link.
 *   5. The form is deliberately left UNPUBLISHED so you can review it
 *      first. Read through the 18 questions, then click Publish in
 *      the Google Forms editor when you're happy with it.
 *   6. Continue with job-brief-form-fields.md from "Link a response
 *      Spreadsheet" onward — that's where the auto-email part gets
 *      wired in via job-brief-apps-script.gs.
 *
 * This script only creates a new Form. It doesn't touch anything else
 * in your Google account, and it's safe to delete the Apps Script
 * project afterward — the Form itself stays.
 */

const PLAN = {
  "collect_email": false,
  "description": "Internal — fill this in per job. The assigned worker gets a branded email automatically the moment you submit.",
  "items": [
    { "required": true, "title": "Worker Name", "type": "short_text" },
    { "help": "The worker's email address — the branded brief is sent here.", "required": true, "title": "Worker Email", "type": "short_text" },
    { "options": ["Lead Photographer", "Second Shooter", "Videographer", "Video + Photo", "Assistant/PA"], "required": true, "title": "Role on This Job", "type": "single_choice" },
    { "help": "Who the worker should reach out to with questions before the shoot — changes per job.", "required": true, "title": "Producer/PM Contact (Name & Phone or Email)", "type": "short_text" },
    { "required": true, "title": "Client / Company Name", "type": "short_text" },
    { "required": true, "title": "Project / Event Name", "type": "short_text" },
    { "options": ["Commercial", "Brand Story", "Conference", "Podcast", "Other"], "required": false, "title": "Project Type", "type": "dropdown" },
    { "required": true, "title": "Shoot Date", "type": "date" },
    { "required": true, "title": "Call Time", "type": "time" },
    { "required": false, "title": "Estimated Wrap Time", "type": "time" },
    { "required": true, "title": "Location Name / Address", "type": "paragraph" },
    { "required": false, "title": "Parking / Access Notes", "type": "paragraph" },
    { "required": false, "title": "On-Site Contact (Name & Phone)", "type": "short_text" },
    { "help": "One line per item, e.g. \"9:00 AM – Crew arrival & setup\"", "required": true, "title": "Timeline / Run of Show", "type": "paragraph" },
    { "help": "One shot per line, e.g. \"Wide establishing shot of venue exterior\"", "required": true, "title": "Shots to Get", "type": "paragraph" },
    { "required": false, "title": "Equipment Needed / Provided", "type": "paragraph" },
    { "required": false, "title": "Talent on Set", "type": "short_text" },
    { "required": false, "title": "Weather / Backup Plan", "type": "paragraph" },
    { "required": false, "title": "Special Notes / Instructions", "type": "paragraph" }
  ],
  "one_response": false,
  "progress_bar": true,
  "title": "Job Brief"
};

function buildForm() {
  const form = FormApp.create(PLAN.title).setTitle(PLAN.title);
  if (form.supportsAdvancedResponderPermissions()) form.setPublished(false);
  if (PLAN.description) form.setDescription(PLAN.description);
  if (PLAN.confirmation) form.setConfirmationMessage(PLAN.confirmation);
  form.setIsQuiz(PLAN.quiz === true);
  form.setCollectEmail(PLAN.collect_email === true);
  form.setShuffleQuestions(PLAN.shuffle_questions === true);
  form.setProgressBar(PLAN.progress_bar === true);
  if (PLAN.one_response) form.setLimitOneResponsePerUser(true);
  addItems_(form, PLAN.items, PLAN.quiz === true);
  Logger.log('Edit and publish your form here: ' + form.getEditUrl());
}

function addItems_(form, items, quiz) {
  const make = {
    short_text: () => form.addTextItem(),
    paragraph: () => form.addParagraphTextItem(),
    single_choice: () => form.addMultipleChoiceItem(),
    checkboxes: () => form.addCheckboxItem(),
    dropdown: () => form.addListItem(),
    scale: () => form.addScaleItem(),
    rating: () => form.addRatingItem(),
    grid: () => form.addGridItem(),
    checkbox_grid: () => form.addCheckboxGridItem(),
    date: () => form.addDateItem(),
    time: () => form.addTimeItem(),
    page_break: () => form.addPageBreakItem()
  };
  const made = items.map(q => make[q.type]().setTitle(q.title));
  const breaks = items.map((q, i) => i).filter(i => items[i].type === 'page_break');
  const page = function (name) {
    if (name === 'submit') return FormApp.PageNavigationType.SUBMIT;
    if (name === 'next') return FormApp.PageNavigationType.CONTINUE;
    return made[breaks.find(i => items[i].title === name)];
  };
  items.forEach(function (q, i) {
    const item = made[i];
    if (q.help) item.setHelpText(q.help);
    if (q.type === 'page_break') {
      const following = breaks[breaks.indexOf(i) + 1];
      if (q.then && following !== undefined) made[following].setGoToPage(page(q.then));
      return;
    }
    item.setRequired(q.required === true);
    if (q.rows) item.setRows(q.rows).setColumns(q.columns);
    if (q.options) {
      const right = q.correct || [];
      item.setChoices(q.options.map(function (o, n) {
        if (q.go_to) return item.createChoice(o, page(q.go_to[n]));
        return right.length ? item.createChoice(o, right.indexOf(o) !== -1) : item.createChoice(o);
      }));
    }
    if (q.type === 'scale') {
      item.setBounds(q.low === 0 ? 0 : 1, q.high || 5);
      item.setLabels(q.low_label || '', q.high_label || '');
    }
    if (q.type === 'rating') item.setRatingScaleLevel(q.high || 5);
    if (quiz && q.points != null) item.setPoints(q.points);
    if (quiz && q.explanation) {
      const note = FormApp.createFeedback().setText(q.explanation).build();
      item.setFeedbackForCorrect(note).setFeedbackForIncorrect(note);
    }
  });
}
