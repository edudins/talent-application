// Checks the chosen photo and redraws it on a canvas. The redrawn copy carries no EXIF data,
// such as the place it was taken. Neither copy leaves the browser.
import { errorText } from './texts.js';
import { photoFile, photoSize } from './validate.js';

const LONGEST_SIDE = 2048;
const passed = Object.freeze({ ok: true, value: null });
const failed = (error) => ({ ok: false, error, params: {} });

let result = passed;
let cleaned = null;

// What rules.js checks, and the copy of the photo the rest of the form may use.
export const photoResult = () => result;
export const photoBlob = () => cleaned;

async function redraw(file) {
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const kind = photoFile(file, head);
  if (!kind.ok) return kind;

  let bitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    return failed('photoUnreadable');
  }
  const size = photoSize(bitmap.width, bitmap.height);
  if (!size.ok) {
    bitmap.close();
    return size;
  }

  const scale = Math.min(1, LONGEST_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = Object.assign(document.createElement('canvas'), {
    width: Math.round(bitmap.width * scale),
    height: Math.round(bitmap.height * scale),
  });
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff'; // JPEG has no transparency
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
  return blob ? { ok: true, value: { blob, width: canvas.width, height: canvas.height } } : failed('photoUnreadable');
}

// `changed` is called once a choice has been checked, to show or clear the field's error.
export function watchPhoto(form, changed) {
  const input = document.getElementById('photo');
  const status = document.getElementById('photo-status');
  const preview = document.getElementById('photo-preview');
  const image = document.getElementById('photo-image');
  let latest = 0; // a slow check of an earlier file must not overwrite a newer one

  function reset() {
    latest += 1;
    result = passed;
    cleaned = null;
    if (image.src) URL.revokeObjectURL(image.src);
    image.removeAttribute('src');
    image.hidden = true;
    preview.hidden = true;
    status.textContent = '';
    status.classList.remove('visually-hidden');
  }

  input.addEventListener('change', async () => {
    reset();
    const [file] = input.files;
    if (!file) return changed();

    const turn = latest;
    preview.hidden = false;
    result = failed('photoBusy');
    status.textContent = 'Checking your photo…';
    const outcome = await redraw(file).catch(() => failed('photoUnreadable'));
    if (turn !== latest) return;

    result = outcome.ok ? passed : outcome;
    if (outcome.ok) {
      const { blob, width, height } = outcome.value;
      cleaned = blob;
      image.src = URL.createObjectURL(blob);
      image.hidden = false;
      status.textContent = `Photo ready: ${width} × ${height} pixels. Hidden data was removed.`;
    } else {
      // The message is shown by the field; this copy is only for screen readers.
      status.classList.add('visually-hidden');
      status.textContent = errorText(outcome);
    }
    changed();
  });

  document.getElementById('photo-remove').addEventListener('click', () => {
    input.value = '';
    reset();
    changed();
    input.focus();
  });

  form.addEventListener('reset', reset);
}
