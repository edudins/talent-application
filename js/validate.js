// Pure validation and clean-up functions. Each returns { ok: true, value }
// or { ok: false, error, params }, where `error` is a key in texts.js.
// These are for the applicant's convenience: a real server must repeat every check.

const pass = (value) => ({ ok: true, value });
const fail = (error, params = {}) => ({ ok: false, error, params });

// Controls, text-direction overrides, zero-width space, word joiner, byte order mark, lone surrogates.
// The joiners U+200C and U+200D stay: Persian, Indic scripts and emoji need them.
const FORBIDDEN = /[\p{Cc}\p{Cs}\u061C\u200B\u200E\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/u;
const STACKED_MARKS = /\p{M}{5,}/u;
// Some letters and symbols draw nothing, such as the Hangul filler and the empty Braille pattern.
const VISIBLE = /[^\p{Z}\p{C}\p{M}\p{Default_Ignorable_Code_Point}\u2800]/u;

export const length = (text) => [...text].length;

export function cleanText(raw, { multiline = false } = {}) {
  if (raw === undefined || raw === null) return pass('');
  if (typeof raw !== 'string') return fail('characters');
  let text = raw.normalize('NFC').replace(/\r\n?/g, '\n').replace(/\t/g, ' ');
  const checked = multiline ? text.replace(/\n/g, ' ') : text;
  if (FORBIDDEN.test(checked) || STACKED_MARKS.test(checked)) return fail('characters');
  if (multiline) {
    text = text.replace(/[^\S\n]+\n/g, '\n').replace(/\n{4,}/g, '\n\n\n');
  } else {
    text = text.replace(/\s+/g, ' ');
  }
  return pass(text.trim());
}

// The shared part of every text field: clean, then check presence and length.
function text(raw, { what, name = what, required = true, min = 1, max, multiline = false }) {
  const cleaned = cleanText(raw, { multiline });
  if (!cleaned.ok) return cleaned;
  const { value } = cleaned;
  if (value === '') return required ? fail('required', { what }) : pass('');
  if (!VISIBLE.test(value)) return fail('required', { what });
  if (length(value) < min) return fail('tooShort', { name, min });
  if (length(value) > max) return fail('tooLong', { name, max });
  return cleaned;
}

export function legalName(raw) {
  const result = text(raw, { what: 'your full name', max: 100 });
  if (!result.ok) return result;
  const allowed = /^[\p{L}\p{M} '’\-.,·\u200C\u200D]+$/u.test(result.value) && /\p{L}/u.test(result.value);
  return allowed ? result : fail('nameCharacters');
}

export const stageName = (raw) => text(raw, { what: 'your stage name', required: false, max: 50 });

export function city(raw) {
  const result = text(raw, { what: 'your city', required: false, max: 85 });
  if (!result.ok || result.value === '') return result;
  const allowed = /^[\p{L}\p{M}\p{N} '’\-.,·()/\u200C\u200D]+$/u.test(result.value) && /\p{L}/u.test(result.value);
  return allowed ? result : fail('cityCharacters');
}

export const agencyName = (raw) => text(raw, { what: 'the agency name', min: 2, max: 80 });

export const PITCH_MAX = 300;

export function pitch(raw) {
  return text(raw, { what: 'a short pitch', name: 'your pitch', min: 20, max: PITCH_MAX, multiline: true });
}

const daysInMonth = (year, month) => new Date(Date.UTC(year, month, 0)).getUTCDate();

export function dateOfBirth({ day, month, year } = {}, today = new Date()) {
  const parts = [day, month, year].map((part) => String(part ?? '').trim());
  if (parts.every((part) => part === '')) return fail('required', { what: 'your date of birth' });
  if (!/^\d{1,2}$/.test(parts[0]) || !/^\d{1,2}$/.test(parts[1]) || !/^\d{4}$/.test(parts[2])) {
    return fail('dateIncomplete');
  }
  const [d, m, y] = parts.map(Number);
  if (y < 1 || m < 1 || m > 12 || d < 1 || d > daysInMonth(y, m)) return fail('dateInvalid');

  // Compare calendar parts, never timestamps, so time zones cannot move a birthday.
  const [nowY, nowM, nowD] = [today.getFullYear(), today.getMonth() + 1, today.getDate()];
  const beforeBirthday = nowM < m || (nowM === m && nowD < d);
  const age = nowY - y - (beforeBirthday ? 1 : 0);
  if (y > nowY || age < 0) return fail('dateFuture');
  if (age > 120) return fail('dateTooOld');
  if (age < 18) return fail('underAge');
  return pass(`${parts[2]}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
}

// Optional month and year in which a current contract ends.
export function contractEnd({ month, year } = {}, today = new Date()) {
  const m = String(month ?? '').trim();
  const y = String(year ?? '').trim();
  if (m === '' && y === '') return pass('');
  if (!/^\d{1,2}$/.test(m) || !/^\d{4}$/.test(y) || Number(m) < 1 || Number(m) > 12) return fail('endInvalid');
  const months = (Number(y) - today.getFullYear()) * 12 + Number(m) - (today.getMonth() + 1);
  if (months < 0) return fail('endPast');
  if (months > 240) return fail('endTooFar');
  return pass(`${y}-${m.padStart(2, '0')}`);
}

// The HTML specification's email pattern, with a dot required in the domain.
const EMAIL = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export function email(raw) {
  const cleaned = cleanText(raw);
  if (!cleaned.ok) return cleaned;
  const { value } = cleaned;
  if (value === '') return fail('required', { what: 'your email address' });
  if (value.length > 254 || !EMAIL.test(value)) return fail('emailFormat');
  const at = value.lastIndexOf('@');
  if (at > 64) return fail('emailFormat');
  return pass(value.slice(0, at) + value.slice(at).toLowerCase());
}

// Optional; returns the number in E.164 form.
export function phone(raw) {
  const cleaned = cleanText(raw);
  if (!cleaned.ok) return cleaned;
  if (cleaned.value === '') return pass('');
  const typed = cleaned.value.replace(/^\((\+|00)(\d+)\)/, '$1$2'); // "(+371) 2000 0000"
  if (!/^\+?[\d ().-]+$/.test(typed)) return fail('phoneFormat');
  const number = typed
    .replace(/^(\+|00)(.*)\(0\)/, '$1$2') // "+44 (0)20" is dialled without the 0
    .replace(/[ ().-]/g, '')
    .replace(/^00/, '+');
  return /^\+[1-9]\d{6,14}$/.test(number) ? pass(number) : fail('phoneFormat');
}

const SEPARATOR_AT_END = /^[._·-]|[._·-]$/u;

const PROFILES = {
  instagram: {
    label: 'Instagram',
    hosts: ['instagram.com', 'www.instagram.com'],
    fromPath: (parts) => (parts.length === 1 ? parts[0] : null),
    valid: (name) => /^[A-Za-z0-9._]{1,30}$/.test(name) && !/^\.|\.$|\.\./.test(name),
    url: (name) => `https://www.instagram.com/${name}`,
  },
  tiktok: {
    label: 'TikTok',
    hosts: ['tiktok.com', 'www.tiktok.com'],
    fromPath: (parts) => (parts.length === 1 && parts[0].startsWith('@') ? parts[0] : null),
    valid: (name) => /^[A-Za-z0-9._]{2,24}$/.test(name) && !name.endsWith('.'),
    url: (name) => `https://www.tiktok.com/@${name}`,
  },
  youtube: {
    label: 'YouTube',
    hosts: ['youtube.com', 'www.youtube.com', 'm.youtube.com'],
    fromPath: (parts) => {
      if (parts.length === 1 && parts[0].startsWith('@')) return parts[0];
      if (parts.length === 2 && parts[0] === 'channel' && /^UC[A-Za-z0-9_-]{22}$/.test(parts[1])) return parts[1];
      return null;
    },
    valid: (name) => {
      if (/^UC[A-Za-z0-9_-]{22}$/.test(name)) return true;
      // Some scripts allow shorter handles than the usual 3 characters.
      const min = /[\p{sc=Han}\p{sc=Hangul}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Ethiopic}]/u.test(name) ? 1 : 3;
      return /^[\p{L}\p{M}\p{N}_.·-]+$/u.test(name) && !SEPARATOR_AT_END.test(name)
        && length(name) >= min && length(name) <= 30;
    },
    url: (name) => (/^UC[A-Za-z0-9_-]{22}$/.test(name)
      ? `https://www.youtube.com/channel/${name}`
      : `https://www.youtube.com/@${encodeURIComponent(name)}`),
  },
  twitch: {
    label: 'Twitch',
    hosts: ['twitch.tv', 'www.twitch.tv'],
    fromPath: (parts) => (parts.length === 1 ? parts[0] : null),
    // New names need 4 characters; some older accounts have 3.
    valid: (name) => /^[A-Za-z0-9_]{3,25}$/.test(name),
    url: (name) => `https://www.twitch.tv/${name}`,
  },
};

// Takes a username, "@username" or a profile link. The link returned is always rebuilt here.
export function handle(platform, raw) {
  if (!Object.hasOwn(PROFILES, platform)) return fail('notAnOption');
  const profile = PROFILES[platform];
  const params = { platform: profile.label };
  const cleaned = cleanText(raw);
  if (!cleaned.ok) return cleaned;
  let name = cleaned.value;
  if (name === '') return fail('required', { what: `your ${profile.label} username` });
  if (name.length > 200) return fail('handleFormat', params);

  if (name.includes('/')) {
    let url;
    try {
      url = new URL(/^https?:\/\//i.test(name) ? name : `https://${name}`);
      const parts = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
      const trusted = profile.hosts.includes(url.hostname) && !url.username && !url.password && !url.port;
      name = trusted ? profile.fromPath(parts) : null;
    } catch {
      name = null;
    }
    if (name === null) return fail('handleFormat', params);
  }

  name = name.replace(/^@/, '');
  if (!profile.valid(name)) return fail('handleFormat', params);
  return pass({ handle: name, url: profile.url(name) });
}

// Followers and views. Thousands may be grouped with one kind of separator: 12 500, 12,500, 12.500.
export function count(raw, { what = 'a number', required = true } = {}) {
  const value = String(raw ?? '').trim();
  if (value === '') return required ? fail('required', { what }) : pass(null);
  if (!/^(\d+|\d{1,3}([ ,.\u00A0\u202F])\d{3}(\2\d{3})*)$/.test(value)) return fail('numberFormat', { what });
  const number = Number(value.replace(/\D/g, ''));
  return number <= 1e9 ? pass(number) : fail('numberTooBig', { what });
}

export function choice(raw, allowed, { what = 'an option', required = true } = {}) {
  if (raw === undefined || raw === null || raw === '') {
    return required ? fail('choose', { what }) : pass('');
  }
  return allowed.includes(raw) ? pass(raw) : fail('notAnOption');
}

export function choices(raw, allowed, { what = 'at least one option', min = 1, max = allowed.length } = {}) {
  const list = Array.isArray(raw) ? [...new Set(raw)] : [];
  if (!list.every((item) => allowed.includes(item))) return fail('notAnOption');
  if (list.length < min) return fail('choose', { what });
  return list.length <= max ? pass(list) : fail('tooMany', { max });
}

export const consent = (raw, { what = 'continue' } = {}) => (raw === true ? pass(true) : fail('consent', { what }));

// An https link to a public website. A bare domain gets "https://" added.
export function webUrl(raw, { what = 'a link', required = true } = {}) {
  const cleaned = cleanText(raw);
  if (!cleaned.ok) return cleaned;
  let value = cleaned.value;
  if (value === '') return required ? fail('required', { what }) : pass('');
  const invalid = () => fail('urlFormat', { what });
  if (value.length > 2048 || /[\s\\]/.test(value)) return invalid();
  if (/^[^/?#:@]+\.[^/?#:@]+([/?#].*)?$/.test(value)) value = `https://${value}`;
  if (/^http:\/\//i.test(value)) return fail('urlInsecure', { what });
  if (!/^https:\/\//i.test(value)) return invalid();

  let url;
  try {
    url = new URL(value);
  } catch {
    return invalid();
  }
  // The parser writes every IPv4 form as dotted numbers and IPv6 in brackets,
  // so requiring a non-numeric last label rejects IP addresses.
  const labels = url.hostname.split('.');
  const publicName = labels.length > 1 && labels.every(Boolean) && !/^\d+$/.test(labels.at(-1))
    && !['local', 'localhost', 'internal'].includes(labels.at(-1));
  if (url.username || url.password || url.port || !publicName) return invalid();
  return url.href.length <= 2048 ? pass(url.href) : invalid();
}

// Up to 5 optional links. Blank rows and repeats are dropped; `index` names the bad row.
export function portfolioLinks(raw, { max = 5 } = {}) {
  const links = [];
  for (const [index, item] of (Array.isArray(raw) ? raw : []).entries()) {
    const result = webUrl(item, { required: false });
    if (!result.ok) return { ...result, index };
    if (result.value && !links.includes(result.value)) links.push(result.value);
  }
  return links.length <= max ? pass(links) : fail('tooManyLinks', { max });
}

const PHOTO_TYPES = [
  { mime: 'image/jpeg', extensions: ['jpg', 'jpeg'], signature: [[0, [0xFF, 0xD8, 0xFF]]] },
  { mime: 'image/png', extensions: ['png'], signature: [[0, [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]]] },
  { mime: 'image/webp', extensions: ['webp'], signature: [[0, [0x52, 0x49, 0x46, 0x46]], [8, [0x57, 0x45, 0x42, 0x50]]] },
];

// `head` is the first 12 bytes of the file. Name, declared type and content must agree.
export function photoFile({ name, type, size }, head) {
  if (size === 0) return fail('photoEmpty');
  if (size > 5 * 1024 * 1024) return fail('photoTooBig');
  const extension = String(name).split('.').at(-1).toLowerCase();
  const kind = PHOTO_TYPES.find((entry) => entry.mime === type && entry.extensions.includes(extension));
  const matches = kind?.signature.every(([start, bytes]) => bytes.every((byte, i) => head[start + i] === byte));
  return matches ? pass(kind.mime) : fail('photoType');
}

export function photoSize(width, height) {
  const ok = Math.min(width, height) >= 400 && Math.max(width, height) <= 8000 && width * height <= 40e6;
  return ok ? pass({ width, height }) : fail('photoDimensions');
}
