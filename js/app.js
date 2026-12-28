// Shows one step at a time. Without this script all steps stay visible on one page.
import { watchConditions } from './conditional.js';
import { watchCounter } from './counter.js';
import { clearDraft, fillForm, loadDraft, saveDraft } from './draft.js';
import { checkAndShow, goTo, isUnderAge, isValid, showField, watchFields } from './errors.js';
import { watchPhoto } from './photo.js';
import { newReference } from './reference.js';
import { renderAnswers } from './review.js';
import { watchTyping } from './typing.js';

const form = document.getElementById('application');
const steps = [...form.querySelectorAll('.step')];
const progress = document.getElementById('progress');
const progressText = document.getElementById('progress-text');
const segments = [...progress.querySelectorAll('.progress__bar span')];
const baseTitle = document.title;
const intro = document.getElementById('intro');
const lead = document.querySelector('.lead');
const draftBar = document.getElementById('draft');
const panels = [document.getElementById('too-young'), document.getElementById('done')];
const [tooYoung, done] = panels;
const sendButton = form.querySelector('[type="submit"]');

let current = 1;
let returning = false; // editing one answer, after which "Continue" goes back to the review
let sending = null;
let sent = false;

const stepUrl = (number) => (number === 1 ? location.pathname + location.search : `#${steps[number - 1].id}`);

// Shows the form, or one of the screens that replace it.
function swap(panel = null) {
  for (const node of [form, progress, lead, intro, draftBar]) node.hidden = panel !== null;
  for (const node of panels) node.hidden = node !== panel;
}

function showPanel(panel) {
  swap(panel);
  const heading = panel.querySelector('h2');
  document.title = `${heading.textContent} | ${baseTitle}`;
  heading.focus({ preventScroll: true });
  panel.scrollIntoView();
}

// The stop screen follows step 1 in the history, so Back returns to the date of birth.
function stop() {
  clearDraft();
  if (current !== 1) go(1);
  history.pushState({ tooYoung: true }, '', '#too-young');
  showPanel(tooYoung);
}

function stopSending() {
  clearTimeout(sending);
  sending = null;
  sendButton.disabled = false;
  sendButton.textContent = 'Send application';
  document.getElementById('send-status').textContent = '';
}

function show(number, { focus = true } = {}) {
  current = number;
  stopSending();
  swap();
  // The introduction is read once; later steps start higher up.
  lead.hidden = number > 1;
  intro.hidden = number > 1;
  steps.forEach((step, i) => { step.hidden = i !== number - 1; });
  segments.forEach((segment, i) => {
    segment.classList.toggle('is-done', i < number - 1);
    segment.classList.toggle('is-current', i === number - 1);
  });
  if (number === steps.length) {
    returning = false;
    renderAnswers(document.getElementById('review-answers'), form, { withChange: true });
  }
  for (const button of form.querySelectorAll('[data-action="next"]')) {
    button.textContent = returning ? 'Back to review' : 'Continue';
  }

  const heading = steps[number - 1].querySelector(':scope > h2');
  progressText.textContent = `Step ${number} of ${steps.length}: ${heading.textContent}`;
  updateTitle();

  if (focus) {
    heading.focus({ preventScroll: true });
    progress.scrollIntoView();
  }
}

// The title says where the applicant is, and starts with "Error: " while the step has errors.
function updateTitle() {
  const step = steps[current - 1];
  const heading = step.querySelector(':scope > h2').textContent;
  const title = current === 1 ? baseTitle : `Step ${current} of ${steps.length}: ${heading} | ${baseTitle}`;
  document.title = step.querySelector('.error-summary') ? `Error: ${title}` : title;
}

function go(number) {
  history.pushState({ step: number }, '', stepUrl(number));
  show(number);
  persist();
}

function forward() {
  if (current === steps.length) return;
  if (isUnderAge(steps[current - 1])) stop();
  else if (checkAndShow(steps[current - 1])) go(returning ? steps.length : current + 1);
}

function back() {
  // Use the browser's history when it holds this step, so both Back buttons agree.
  if (history.state?.step === current) history.back();
  else go(current - 1);
}

function change({ step, key, controls }) {
  returning = true;
  go(Number(step));
  goTo(key, controls.split(' '));
}

// Nothing is sent anywhere: a short wait stands in for the request a real service would make.
function finish() {
  sent = true;
  sending = null;
  clearDraft();
  document.getElementById('reference').textContent = newReference();
  renderAnswers(document.getElementById('done-answers'), form, { withChange: false });
  history.replaceState({ done: true }, '', '#done');
  showPanel(done);
}

// Browser "Forward" can pass a step edited since it was checked, so sending checks them all.
function send() {
  if (sending || sent) return undefined;
  if (steps.some(isUnderAge)) return stop();
  const bad = steps.findIndex((step) => !checkAndShow(step, { focus: false }));
  if (bad !== -1) {
    if (bad !== current - 1) go(bad + 1);
    return checkAndShow(steps[bad]);
  }
  sendButton.disabled = true;
  sendButton.textContent = 'Sending…';
  document.getElementById('send-status').textContent = 'Sending your application…';
  sending = setTimeout(finish, 1200);
  return undefined;
}

// Saved as the applicant types, never for someone under 18.
function persist() {
  if (sent) return;
  if (steps.some(isUnderAge)) clearDraft();
  else saveDraft(form, current);
}

// Starting again reloads the page, which empties every field and message.
function startOver() {
  sent = true; // stops anything from saving the old answers on the way out
  clearDraft();
  location.replace(location.pathname + location.search);
}

document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  const action = target?.dataset.action;
  if (action === 'next') forward();
  if (action === 'back') back();
  if (action === 'change') change(target.dataset);
  if (action === 'correct') history.back();
  if (action === 'print') window.print();
  if (action === 'restart') startOver();
  if (action === 'clear' && window.confirm('Clear all your answers? This cannot be undone.')) startOver();
});

// Pressing Enter in a field submits the form: before the last step that means "Continue".
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (current < steps.length) forward();
  else send();
});

window.addEventListener('popstate', (event) => {
  if (sent) {
    // Back must not reopen a sent application.
    history.replaceState({ done: true }, '', '#done');
    return showPanel(done);
  }
  const state = event.state ?? {};
  // The date may have been corrected since the stop screen was added to the history.
  if (state.tooYoung && isUnderAge(steps[0])) return showPanel(tooYoung);
  const number = state.tooYoung ? 1 : state.step;
  if (number && (number !== current || form.hidden)) {
    show(number);
    persist();
  }
  return undefined;
});

// Moves focus without adding a history entry, which would get in the way of Back.
document.querySelector('.skip-link').addEventListener('click', (event) => {
  event.preventDefault();
  document.getElementById('main').focus();
});

// Set after a reload: the earlier steps are then already in the history.
const reloadedStep = history.state?.step;
history.scrollRestoration = 'manual';
history.replaceState({ step: 1 }, '', stepUrl(1));
watchTyping(form);
watchConditions(form);
watchCounter(form);
watchFields(form, updateTitle);
watchPhoto(form, () => showField(document.getElementById('step-content'), 'photo', updateTitle));
for (const step of steps) step.querySelector(':scope > h2').setAttribute('aria-describedby', 'progress-text');
progress.hidden = false;
draftBar.hidden = false;
show(1, { focus: false });

const draft = loadDraft();
if (draft) {
  fillForm(form, draft.fields);
  form.dispatchEvent(new Event('change'));
  // Return to where the applicant was, but not past a step that is no longer complete.
  const incomplete = steps.findIndex((step) => !isValid(step)) + 1;
  const target = Math.max(1, Math.min(draft.step, incomplete || steps.length, steps.length));
  if (reloadedStep) {
    history.replaceState({ step: target }, '', stepUrl(target));
  } else {
    for (let number = 2; number <= target; number += 1) {
      history.pushState({ step: number }, '', stepUrl(number));
    }
  }
  show(target, { focus: false });
  document.getElementById('draft-restored').textContent = 'Your earlier answers are back. Add your photo again if you had one.';
}

for (const type of ['input', 'change']) {
  form.addEventListener(type, () => {
    // Editing while "Sending…" cancels it, so that nothing unchecked is ever "sent".
    if (sending) stopSending();
    persist();
  });
}
