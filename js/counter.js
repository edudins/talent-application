// Shows how many characters the pitch has left. Screen readers hear it after a pause in typing,
// not on every key.
import { PITCH_MAX, cleanText, length } from './validate.js';

export function watchCounter(form) {
  const field = document.getElementById('pitch');
  const shown = document.getElementById('pitch-count');
  const spoken = document.getElementById('pitch-count-status');
  let pause;

  const update = () => {
    // Counted the way the validator counts, so the two never disagree.
    const left = PITCH_MAX - length(cleanText(field.value, { multiline: true }).value ?? field.value);
    const count = Math.abs(left);
    shown.textContent = `${count} ${count === 1 ? 'character' : 'characters'} ${left < 0 ? 'too many' : 'left'}`;
    shown.classList.toggle('error', left < 0);
  };

  field.addEventListener('input', () => {
    update();
    clearTimeout(pause);
    pause = setTimeout(() => { spoken.textContent = shown.textContent; }, 1000);
  });
  form.addEventListener('change', update); // also after a draft is restored
  update();
}
