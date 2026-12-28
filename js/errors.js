// Shows what is wrong: a message beside each field and a summary at the top of the step.
// Text is only ever added with textContent.
import { photoResult } from './photo.js';
import { LISTS, TICKS, checkStep } from './rules.js';
import { errorText } from './texts.js';

const element = (tag, props = {}) => Object.assign(document.createElement(tag), props);
const inputs = (names) => names.flatMap((name) => [...document.getElementsByName(name)]);

export function answers(form) {
  const data = new FormData(form);
  const result = Object.fromEntries(data);
  for (const name of LISTS) result[name] = data.getAll(name);
  for (const name of TICKS) result[name] = data.has(name);
  result.photo = photoResult();
  return result;
}

const checks = (step) => checkStep(step.id, answers(step.closest('form')));

// The element that carries the error: a fieldset, a field, or the wrapper of one consent box.
function container(key) {
  const target = document.getElementById(key);
  if (target.tagName === 'FIELDSET') return target;
  return target.closest(target.type === 'checkbox' ? '.consent' : '.field');
}

function describe(node, id, add) {
  const ids = new Set((node.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean));
  ids[add ? 'add' : 'delete'](id);
  if (ids.size) node.setAttribute('aria-describedby', [...ids].join(' '));
  else node.removeAttribute('aria-describedby');
}

// Where aria-describedby goes: the fieldset for a group, otherwise the input itself.
const described = (key, controls) => {
  const target = document.getElementById(key);
  return target.tagName === 'FIELDSET' ? [target] : inputs(controls);
};

function clear({ key, controls }) {
  const id = `${key}-error`;
  document.getElementById(id)?.remove();
  container(key).classList.remove('has-error');
  for (const node of described(key, controls)) describe(node, id, false);
  for (const node of inputs(controls)) node.removeAttribute('aria-invalid');
  document.querySelector(`.error-summary li[data-key="${key}"]`)?.remove();
}

function mark({ key, controls, result }) {
  const id = `${key}-error`;
  const message = errorText(result);
  const box = container(key);
  let note = document.getElementById(id);
  if (!note) {
    note = element('p', { id, className: 'error' });
    note.dataset.controls = controls.join(' ');
    note.append(element('span', { className: 'visually-hidden', textContent: 'Error: ' }), '');
    if (box.tagName === 'FIELDSET') box.querySelector(':scope > .hint, :scope > legend:not(:has(~ .hint))').after(note);
    else if (box.className.includes('consent')) box.prepend(note);
    else box.querySelector('input, select, textarea').before(note);
  }
  note.lastChild.textContent = message;
  box.classList.add('has-error');
  for (const node of described(key, controls)) describe(node, id, true);
  for (const node of inputs(controls)) {
    if (node.type !== 'checkbox' && node.type !== 'radio') node.setAttribute('aria-invalid', 'true');
  }
  const link = document.querySelector(`.error-summary li[data-key="${key}"] a`);
  if (link) link.textContent = message;
}

// The first control that is shown: an unticked platform has no main-platform button.
const firstShown = (controls) => inputs(controls).find((node) => !node.closest('label[hidden]')) ?? inputs(controls)[0];

export function goTo(key, controls) {
  const first = firstShown(controls);
  const folded = first.closest('details');
  if (folded) folded.open = true;
  first.focus({ preventScroll: true });
  container(key).scrollIntoView();
}

function summary(step, failures) {
  const box = element('div', { className: 'error-summary', tabIndex: -1 });
  box.setAttribute('role', 'group');
  box.setAttribute('aria-labelledby', `${step.id}-problem`);
  const list = element('ul');
  for (const { key, controls, result } of failures) {
    const item = element('li');
    item.dataset.key = key;
    const link = element('a', { href: `#${firstShown(controls).id}`, textContent: errorText(result) });
    link.addEventListener('click', (event) => {
      event.preventDefault();
      goTo(key, controls);
    });
    item.append(link);
    list.append(item);
  }
  box.append(element('h2', { id: `${step.id}-problem`, textContent: 'There is a problem' }), list);
  return box;
}

// A valid date that is under 18 leads to the stop screen instead of an ordinary error.
export const isUnderAge = (step) => checks(step).some((item) => item.result.error === 'underAge');

export const isValid = (step) => checks(step).every((item) => item.result.ok);

// Checks a whole step. Returns true if it can be left.
export function checkAndShow(step, { focus = true } = {}) {
  const results = checks(step);
  step.querySelector('.error-summary')?.remove();
  for (const item of results) (item.result.ok ? clear : mark)(item);
  const failures = results.filter((item) => !item.result.ok);
  if (!failures.length) return true;

  for (const { controls } of failures) {
    const folded = inputs(controls)[0].closest('details');
    if (folded) folded.open = true;
  }
  const box = summary(step, failures);
  step.prepend(box);
  if (focus) {
    box.focus({ preventScroll: true });
    box.scrollIntoView();
    document.title = document.title.startsWith('Error: ') ? document.title : `Error: ${document.title}`;
  }
  return false;
}

// While typing, errors are only removed, never added.
function clearFixed(step, updateTitle) {
  const results = new Map(checks(step).map((item) => [item.key, item]));
  for (const note of step.querySelectorAll('.error[data-controls]')) {
    const key = note.id.replace(/-error$/, '');
    const item = results.get(key);
    // A field that no longer applies, such as an unticked platform's, has no result.
    if (!item) clear({ key, controls: note.dataset.controls.split(' ') });
    else if (item.result.ok) clear(item);
  }
  dropEmptySummary(step, updateTitle);
}

function dropEmptySummary(step, updateTitle) {
  const box = step.querySelector('.error-summary');
  if (box && !box.querySelector('li')) {
    box.remove();
    updateTitle();
  }
}

// Shows or clears one field's error at once, for a check that finishes by itself.
export function showField(step, key, updateTitle) {
  const item = checks(step).find((entry) => entry.key === key);
  (item.result.ok ? clear : mark)(item);
  dropEmptySummary(step, updateTitle);
}

// Checks a field once the applicant leaves it, but not one they only passed through.
function checkLeft(step, control) {
  const item = checks(step).find((entry) => entry.controls.includes(control.name));
  if (!item || ['checkbox', 'radio', 'file'].includes(control.type)) return;
  if (inputs(item.controls).every((input) => input.value.trim() === '')) return;
  (item.result.ok ? clear : mark)(item);
}

export function watchFields(form, updateTitle) {
  // A message appearing between press and release would move the button being clicked.
  let pressed = false;
  let waiting = null;
  form.ownerDocument.addEventListener('mousedown', () => { pressed = true; }, true);
  form.ownerDocument.addEventListener('mouseup', () => {
    pressed = false;
    setTimeout(() => { waiting?.(); waiting = null; });
  }, true);

  form.addEventListener('focusout', (event) => {
    const control = event.target;
    const step = control.closest('.step');
    if (!control.name || !step) return;
    const run = () => {
      const item = checks(step).find((entry) => entry.controls.includes(control.name));
      // Moving between the boxes of one date is not leaving it.
      if (step.hidden || item?.controls.includes(document.activeElement.name)) return;
      checkLeft(step, control);
    };
    if (pressed) waiting = run;
    else setTimeout(run);
  });

  for (const type of ['input', 'change']) {
    form.addEventListener(type, (event) => {
      const step = event.target.closest('.step');
      if (step) clearFixed(step, updateTitle);
    });
  }
}
