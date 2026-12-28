// Shows one step at a time. Without this script all steps stay visible on one page.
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

  const heading = steps[number - 1].querySelector('h2');
  const position = `Step ${number} of ${steps.length}`;
  progressText.textContent = `${position}: ${heading.textContent}`;
  document.title = number === 1 ? baseTitle : `${position}: ${heading.textContent} | ${baseTitle}`;

  if (focus) {
    heading.focus({ preventScroll: true });
    progress.scrollIntoView();
  }
}

function go(number) {
  history.pushState({ step: number }, '', stepUrl(number));
  show(number);
}

const forward = () => { if (current < steps.length) go(current + 1); };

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

// Pressing Enter in a field submits the form: before the last step that means "Continue".
// Nothing is ever sent anywhere.
form.addEventListener('submit', (event) => {
  event.preventDefault();
  forward();
});

window.addEventListener('popstate', (event) => {
  // Entries without a step, such as the "Skip to content" link, leave the step as it is.
  const number = event.state?.step;
  if (number && number !== current) show(number);
});

history.scrollRestoration = 'manual';
history.replaceState({ step: 1 }, '', stepUrl(1));
for (const step of steps) step.querySelector('h2').setAttribute('aria-describedby', 'progress-text');
progress.hidden = false;
show(1, { focus: false });
