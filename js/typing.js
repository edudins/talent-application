// Keeps letters and other wrong characters out of date and number boxes. A keystroke or paste
// that does not fit is undone as a whole, never trimmed to something the applicant did not mean.
// type="number" is not used: it takes "e" and "-", adds arrows and changes on scrolling.
const RULES = [
  [/^(birthDay|birthMonth|endMonth)$/, /^\d{0,2}$/],
  [/^(birthYear|endYear)$/, /^\d{0,4}$/],
  [/(Followers|Views)$/, /^[\d ,.\u00A0\u202F]*$/],
  [/^phone$/, /^[\d ()+.-]*$/],
];

// The value to keep, or null if it does not fit. Fields without a rule keep anything.
export function fit(id, value) {
  const rule = RULES.find(([ids]) => ids.test(id))?.[1];
  if (!rule) return value;
  // A copied date part often brings spaces with it; in numbers and phones spaces are allowed.
  const kept = rule.test(value) ? value : value.trim();
  return rule.test(kept) ? kept : null;
}

export function watchTyping(form) {
  const before = new WeakMap();
  form.addEventListener('beforeinput', ({ target }) => {
    before.set(target, { value: target.value, caret: target.selectionStart });
  }, true);
  // Capture phase: this runs before anything else reads the new value.
  form.addEventListener('input', ({ target }) => {
    if (!RULES.some(([ids]) => ids.test(target.id))) return;
    const kept = fit(target.id, target.value);
    if (kept === null) {
      const old = before.get(target) ?? { value: '', caret: 0 };
      target.value = old.value;
      target.setSelectionRange(old.caret, old.caret);
    } else if (kept !== target.value) {
      target.value = kept;
    }
  }, true);
}
