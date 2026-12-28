// Shows one step at a time. Without this script all steps stay visible on one page.
import { checkAndShow, watchFields } from './errors.js';

const form = document.getElementById('application');
const steps = [...form.querySelectorAll('.step')];
const progress = document.getElementById('progress');
const progressText = document.getElementById('progress-text');
const segments = [...progress.querySelectorAll('.progress__bar span')];
const baseTitle = document.title;

let current = 1;

const stepUrl = (number) => (number === 1 ? location.pathname + location.search : `#${steps[number - 1].id}`);

function show(number, { focus = true } = {}) {
  current = number;
  steps.forEach((step, i) => { step.hidden = i !== number - 1; });
  segments.forEach((segment, i) => {
    segment.classList.toggle('is-done', i < number - 1);
    segment.classList.toggle('is-current', i === number - 1);
  });

  const heading = steps[number - 1].querySelector(':scope > h2');
  const position = `Step ${number} of ${steps.length}`;
  progressText.textContent = `${position}: ${heading.textContent}`;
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
}

const forward = () => { if (current < steps.length && checkAndShow(steps[current - 1])) go(current + 1); };

function back() {
  // Use the browser's history when it holds this step, so both Back buttons agree.
  if (history.state?.step === current) history.back();
  else go(current - 1);
}

form.addEventListener('click', (event) => {
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (action === 'next') forward();
  if (action === 'back') back();
});

// Browser "Forward" can pass a step edited since it was checked, so sending checks them all.
function send() {
  const bad = steps.findIndex((step) => !checkAndShow(step, { focus: false }));
  if (bad === -1) return;
  if (bad !== current - 1) go(bad + 1);
  checkAndShow(steps[bad]);
}

// Pressing Enter in a field submits the form: before the last step that means "Continue".
// Nothing is ever sent anywhere.
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (current < steps.length) forward();
  else send();
});

window.addEventListener('popstate', (event) => {
  // Entries without a step, such as the "Skip to content" link, leave the step as it is.
  const number = event.state?.step;
  if (number && number !== current) show(number);
});

history.scrollRestoration = 'manual';
history.replaceState({ step: 1 }, '', stepUrl(1));
watchFields(form, updateTitle);
for (const step of steps) step.querySelector(':scope > h2').setAttribute('aria-describedby', 'progress-text');
progress.hidden = false;
show(1, { focus: false });
