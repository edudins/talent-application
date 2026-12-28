// Lists the answers, grouped by step, in the words the page itself uses.
// Everything is added with textContent; links are shown as text, never made clickable.
import { answers } from './errors.js';
import { photoBlob } from './photo.js';
import { checkStep } from './rules.js';

const NAMES = { youtube: 'YouTube', tiktok: 'TikTok', instagram: 'Instagram', twitch: 'Twitch' };
const element = (tag, props = {}) => Object.assign(document.createElement(tag), props);

const textWithout = (node) => {
  const copy = node.cloneNode(true);
  copy.querySelector('.optional')?.remove();
  return copy.textContent.trim();
};

function label(key) {
  const platform = key.match(/^(youtube|tiktok|instagram|twitch)(Handle|Followers|Views)$/);
  if (platform) {
    const [, name, part] = platform;
    const own = textWithout(document.querySelector(`label[for="${key}"]`));
    return part === 'Handle' ? `${NAMES[name]} username` : `${NAMES[name]} ${own.toLowerCase()}`;
  }
  if (key.startsWith('portfolio')) return `Other link ${key.slice(9)}`;
  const target = document.getElementById(key);
  return textWithout(target.tagName === 'FIELDSET'
    ? target.querySelector(':scope > legend')
    : document.querySelector(`label[for="${key}"]`));
}

const month = (value, options) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...options })
  .format(new Date(`${value}T00:00:00Z`));

function format(form, { key, controls, result }) {
  if (!result.ok) return 'Check this answer';
  const { value } = result;
  const [first] = form.querySelectorAll(`[name="${controls[0]}"]`);
  if (first.tagName === 'SELECT') return first.value ? first.selectedOptions[0].textContent : '';
  if (first.type === 'checkbox' || first.type === 'radio') {
    return [...form.querySelectorAll(`[name="${controls[0]}"]:checked`)]
      .map((input) => input.closest('label').textContent.trim()).join(', ');
  }
  if (key === 'dateOfBirth') return month(value, { day: 'numeric', month: 'long', year: 'numeric' });
  if (key === 'contractEnd') return value && month(`${value}-01`, { month: 'long', year: 'numeric' });
  if (key.endsWith('Handle')) return `${value.handle} (${value.url})`;
  if (typeof value === 'number') return value.toLocaleString('en-GB');
  return value ?? '';
}

function row(step, item, text, withChange) {
  const name = label(item.key);
  const value = element('dd', { textContent: text || 'Not provided' });
  if (!item.result.ok) value.className = 'error';
  const nodes = [element('dt', { textContent: name }), value];
  if (withChange) {
    const button = element('button', { type: 'button', className: 'link-button', textContent: 'Change' });
    button.append(element('span', { className: 'visually-hidden', textContent: ` ${name.toLowerCase()}` }));
    Object.assign(button.dataset, { action: 'change', step, key: item.key, controls: item.controls.join(' ') });
    const cell = element('dd');
    cell.append(button);
    nodes.push(cell);
  }
  const wrapper = element('div', { className: 'answers__row' });
  wrapper.append(...nodes);
  return wrapper;
}

// `withChange` adds the "Change" buttons and the photo preview; the copy after sending has neither.
export function renderAnswers(target, form, { withChange }) {
  const data = answers(form);
  target.replaceChildren();
  [...form.querySelectorAll('.step')].slice(0, -1).forEach((section, index) => {
    const list = element('dl', { className: 'answers' });
    const items = checkStep(section.id, data);
    const noLinks = items.every((item) => !item.key.startsWith('portfolio') || (item.result.ok && !item.result.value));

    for (const item of items) {
      if (item.key === 'photo') continue;
      if (item.key.startsWith('portfolio') && item.result.ok && !item.result.value) {
        // One "Not provided" line when there are no links, rather than five.
        if (noLinks && item.key === 'portfolio1') {
          const line = row(index + 1, item, '', withChange);
          line.firstChild.textContent = 'Other links';
          list.append(line);
        }
        continue;
      }
      list.append(row(index + 1, item, format(form, item), withChange));
    }

    if (section.id === 'step-content') {
      const item = items.find((entry) => entry.key === 'photo');
      const blob = photoBlob();
      const line = row(index + 1, item, blob ? 'Added' : '', withChange);
      if (blob && withChange) {
        const image = element('img', { alt: 'Your photo', src: URL.createObjectURL(blob), className: 'answers__photo' });
        image.addEventListener('load', () => URL.revokeObjectURL(image.src));
        line.children[1].replaceChildren(image);
      }
      list.append(line);
    }

    const heading = section.querySelector(':scope > h2').textContent;
    target.append(element('h3', { textContent: heading }), list);
  });
}
