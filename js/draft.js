// Keeps unfinished answers in this tab only (sessionStorage), so a reload does not lose them.
// Not localStorage: every page on the same domain could read that, long after the visit.
const KEY = 'talent-application-draft';
const NEVER_SAVED = ['accurate', 'privacy', 'talentPool', 'photo'];

export function toDraft(entries, step) {
  const fields = {};
  for (const [name, value] of entries) {
    if (NEVER_SAVED.includes(name) || typeof value !== 'string' || value === '') continue;
    (fields[name] ??= []).push(value);
  }
  return JSON.stringify({ version: 1, step, fields });
}

// Returns null for anything that is not a draft, whoever wrote it.
export function parseDraft(text) {
  try {
    const { version, step, fields } = JSON.parse(text);
    if (version !== 1 || !Number.isInteger(step) || !fields || typeof fields !== 'object') return null;
    const clean = Object.entries(fields).filter(([name, values]) => !NEVER_SAVED.includes(name)
      && Array.isArray(values) && values.every((value) => typeof value === 'string'));
    return clean.length ? { step, fields: Object.fromEntries(clean) } : null;
  } catch {
    return null;
  }
}

// Storage can be switched off; the form must still work then.
const attempt = (action) => {
  try {
    return action();
  } catch {
    return null;
  }
};

export const saveDraft = (form, step) => attempt(() => sessionStorage.setItem(KEY, toDraft(new FormData(form), step)));
export const loadDraft = () => attempt(() => parseDraft(sessionStorage.getItem(KEY)));
export const clearDraft = () => attempt(() => sessionStorage.removeItem(KEY));

export function fillForm(form, fields) {
  for (const control of form.querySelectorAll('input, select, textarea')) {
    if (!Object.hasOwn(fields, control.name) || control.type === 'file') continue;
    const values = fields[control.name];
    if (control.type === 'checkbox' || control.type === 'radio') control.checked = values.includes(control.value);
    else control.value = values[0];
    const used = control.type === 'checkbox' || control.type === 'radio' ? control.checked : control.value;
    const folded = control.closest('details');
    if (used && folded) folded.open = true;
  }
}
