import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as v from '../js/validate.js';
import { ERRORS, errorText } from '../js/texts.js';
import { COUNTRIES, LANGUAGES, NICHES } from '../js/options.js';

const TODAY = new Date(2026, 11, 28);

const accepts = (fn, input, value = input) => assert.deepEqual(fn(input), { ok: true, value }, JSON.stringify(input));
const rejects = (result, error, input) => {
  assert.equal(result.ok, false, `should reject ${JSON.stringify(input)}`);
  if (error) assert.equal(result.error, error, JSON.stringify(input));
  assert.doesNotMatch(errorText(result), /undefined|\{/);
};

test('international names are accepted', () => {
  for (const name of ["O'Brien", 'O’Brien', 'Jean-Luc Picard', 'Nguyễn Văn A', 'Edgars Dūdiņš', 'محمد', '李', 'Sammy Davis, Jr.', 'क्‍ष']) {
    accepts(v.legalName, name);
  }
});

test('findings of the review stay fixed', () => {
  accepts(v.legalName, 'Gal·la Marcel·lí');
  accepts(v.city, 'Col·lbató');
  accepts(v.phone, '(+371) 2000 0000', '+37120000000');
  rejects(v.legalName('\u3164'), 'required');
  rejects(v.stageName('\u2800'), 'required');
});

test('text is normalised and spaces collapsed', () => {
  accepts(v.legalName, '  Anna \t  Bērziņa  ', 'Anna Bērziņa');
  accepts(v.legalName, 'Ze\u0301', 'Zé');
});

test('hidden, control and direction characters are rejected', () => {
  for (const bad of ['a\u0000b', 'abc\u202Egpj', 'a\u200Bb', '\uFEFFAnna', 'a\uD800', 'a\nb', 'Z\u0301\u0301\u0301\u0301\u0301\u0301']) {
    rejects(v.stageName(bad), 'characters', bad);
  }
});

test('blank and invisible names count as missing', () => {
  for (const blank of ['', '   ', '\u3000', '\u200D\u200D', undefined, null]) {
    rejects(v.legalName(blank), 'required', blank);
  }
});

test('markup is not a name', () => {
  for (const bad of ['<script>alert(1)</script>', '"><img src=x onerror=alert(1)>', "' OR 1=1--", '{{7*7}}', 'R2D2']) {
    rejects(v.legalName(bad), 'nameCharacters', bad);
  }
});

test('stage names may use symbols and emoji, within the limit', () => {
  for (const name of ['Ke$ha', 'deadmau5', 'P!nk', '21 Savage', '✨ Luna ✨']) accepts(v.stageName, name);
  accepts(v.stageName, '', '');
  accepts(v.stageName, '😀'.repeat(50));
  rejects(v.stageName('a'.repeat(51)), 'tooLong');
  rejects(v.legalName('a'.repeat(100_000)), 'tooLong');
});

test('wrong types do not crash', () => {
  for (const bad of [42, {}, [], true]) {
    rejects(v.legalName(bad), 'characters', bad);
    rejects(v.email(bad), 'characters', bad);
    rejects(v.webUrl(bad), 'characters', bad);
  }
});

test('city', () => {
  for (const name of ['Rīga', "'s-Hertogenbosch", 'Washington, D.C.', 'Å']) accepts(v.city, name);
  accepts(v.city, '', '');
  rejects(v.city('<b>'), 'cityCharacters');
  rejects(v.city('12345'), 'cityCharacters');
});

test('pitch keeps ordinary punctuation and line breaks as plain text', () => {
  accepts(v.pitch, 'I <3 TikTok & dance, "daily" <script>.');
  accepts(v.pitch, 'First line of my pitch\r\n\r\n\r\n\r\n\r\nSecond', 'First line of my pitch\n\n\nSecond');
  rejects(v.pitch('too short'), 'tooShort');
  rejects(v.pitch('a'.repeat(301)), 'tooLong');
});

test('date of birth: real dates and ages only', () => {
  const born = (day, month, year, today = TODAY) => v.dateOfBirth({ day, month, year }, today);
  assert.deepEqual(born('5', '3', '1999'), { ok: true, value: '1999-03-05' });
  assert.equal(born('28', '12', '2008').ok, true, '18th birthday today');
  rejects(born('29', '12', '2008'), 'underAge');
  assert.equal(born('29', '2', '2004').ok, true, 'leap day');
  rejects(born('29', '2', '2004', new Date(2022, 1, 28)), 'underAge');
  rejects(born('29', '2', '2003'), 'dateInvalid');
  rejects(born('31', '4', '2000'), 'dateInvalid');
  rejects(born('1', '13', '2000'), 'dateInvalid');
  rejects(born('1', '1', '0000'), 'dateInvalid');
  rejects(born('31', '12', '9999'), 'dateFuture');
  rejects(born('29', '12', '2026'), 'dateFuture');
  rejects(born('1', '1', '1900'), 'dateTooOld');
  rejects(born('1', '1', '99'), 'dateIncomplete');
  rejects(born('-1', '1', '2000'), 'dateIncomplete');
  rejects(born('', '', ''), 'required');
  rejects(v.dateOfBirth(undefined, TODAY), 'required');
});

test('contract end is this month or later', () => {
  const end = (month, year) => v.contractEnd({ month, year }, TODAY);
  assert.deepEqual(end('', ''), { ok: true, value: '' });
  assert.deepEqual(end('12', '2026'), { ok: true, value: '2026-12' });
  rejects(end('11', '2026'), 'endPast');
  rejects(end('1', '2099'), 'endTooFar');
  rejects(end('13', '2027'), 'endInvalid');
});

test('email', () => {
  for (const address of ['a+tag@sub.example.co.uk', "o'brien@example.ie", 'x@example.photography']) accepts(v.email, address);
  accepts(v.email, ' Anna@EXAMPLE.com ', 'Anna@example.com');
  for (const bad of ['anna', 'anna@localhost', 'a@@b.com', 'a b@c.com', 'a@-b.com', 'a@b.com%0ABcc:x@y.com',
    'a@b.com\nBcc:x@y.com', `${'a'.repeat(65)}@b.com`, `a@${'b'.repeat(250)}.com`]) {
    rejects(v.email(bad), undefined, bad);
  }
});

test('phone is optional and returned as E.164', () => {
  accepts(v.phone, '', '');
  accepts(v.phone, '+371 2000 0000', '+37120000000');
  accepts(v.phone, '00371-2000-0000', '+37120000000');
  accepts(v.phone, '+44 (0)20 7946 0958', '+442079460958');
  for (const bad of ['20000000', '+0 123 456 789', '+371 abc', '=1+1', '+1234567890123456', '++37120000000']) {
    rejects(v.phone(bad), 'phoneFormat', bad);
  }
});

test('handles accept a name, @name or profile link', () => {
  const value = (platform, input) => v.handle(platform, input).value;
  const anna = { handle: 'anna.b', url: 'https://www.instagram.com/anna.b' };
  for (const input of ['anna.b', '@anna.b', 'instagram.com/anna.b', 'http://www.instagram.com/anna.b/?igsh=1']) {
    assert.deepEqual(value('instagram', input), anna, input);
  }
  assert.equal(value('tiktok', 'https://www.tiktok.com/@anna_b').handle, 'anna_b');
  assert.equal(value('twitch', 'https://twitch.tv/anna_b').handle, 'anna_b');
  assert.equal(value('youtube', '@Anna-B').url, 'https://www.youtube.com/@Anna-B');
  assert.equal(value('youtube', '李').handle, '李');
  const channel = `UC${'a'.repeat(22)}`;
  assert.equal(value('youtube', `https://youtube.com/channel/${channel}`).url, `https://www.youtube.com/channel/${channel}`);
});

test('handles from other sites or with bad characters are rejected', () => {
  const bad = [
    'https://instagram.com.evil.com/anna', 'https://evilinstagram.com/anna', 'https://instagram.com@evil.com/anna',
    'https://evil.com@instagram.com/anna', 'https://instagram.com:8080/anna', 'https://instagram.com/p/abc',
    'https://instagram.com/%zz', '//evil.com', 'javascript:alert(1)', '<img>', 'anna..b', '.anna', 'a'.repeat(31),
  ];
  for (const input of bad) rejects(v.handle('instagram', input), 'handleFormat', input);
  rejects(v.handle('tiktok', 'anna.'), 'handleFormat');
  rejects(v.handle('tiktok', 'tiktok.com/anna'), 'handleFormat');
  rejects(v.handle('youtube', 'ab'), 'handleFormat');
  rejects(v.handle('youtube', '-anna'), 'handleFormat');
  rejects(v.handle('twitch', 'an na'), 'handleFormat');
  rejects(v.handle('twitch', ''), 'required');
  rejects(v.handle('__proto__', 'anna'), 'notAnOption');
});

test('follower counts', () => {
  for (const [input, value] of [['0', 0], ['12500', 12500], ['12 500', 12500], ['12,500', 12500], ['1.000.000', 1e6]]) {
    accepts(v.count, input, value);
  }
  for (const bad of ['-1', '1e9', '1.5', '12K', '١٢٣', '1,000.000', '1,00', 'NaN', '0x10']) {
    rejects(v.count(bad), 'numberFormat', bad);
  }
  rejects(v.count('99999999999999999'), 'numberTooBig');
  rejects(v.count(''), 'required');
  assert.deepEqual(v.count('', { required: false }), { ok: true, value: null });
});

test('choices accept only listed values', () => {
  assert.equal(v.choice('LV', COUNTRIES).ok, true);
  rejects(v.choice('XX', COUNTRIES), 'notAnOption');
  rejects(v.choice('__proto__', NICHES), 'notAnOption');
  rejects(v.choice('', NICHES), 'choose');
  assert.deepEqual(v.choices(['lv', 'lv', 'en'], LANGUAGES), { ok: true, value: ['lv', 'en'] });
  rejects(v.choices([], LANGUAGES), 'choose');
  rejects(v.choices(['lv', 'xx'], LANGUAGES), 'notAnOption');
  rejects(v.choices(['gaming', 'food'], NICHES, { max: 1 }), 'tooMany');
  assert.equal(new Set(COUNTRIES).size, 249);
});

test('consent must be exactly true', () => {
  accepts(v.consent, true);
  for (const bad of [false, 'true', 'on', 1, undefined]) rejects(v.consent(bad), 'consent', bad);
});

test('links are https and public', () => {
  accepts(v.webUrl, 'https://example.com/video?id=1#t=2');
  accepts(v.webUrl, 'example.com/work', 'https://example.com/work');
  accepts(v.webUrl, 'HTTPS://Example.com', 'https://example.com/');
  accepts(v.webUrl, 'https://exämple.com/ū', 'https://xn--exmple-cua.com/%C5%AB');
  rejects(v.webUrl('http://example.com'), 'urlInsecure');
  for (const bad of ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'java\tscript:alert(1)', 'data:text/html,<script>',
    'vbscript:x', 'file:///c:/x', '//evil.com', 'https://localhost', 'https://127.0.0.1', 'https://2130706433',
    'https://0x7f.1', 'https://[::1]', 'https://printer.local', 'https://user:pass@example.com',
    'https://example.com:8080', 'https://exa mple.com', 'https:\\\\evil.com', `https://example.com/${'a'.repeat(2048)}`]) {
    rejects(v.webUrl(bad), undefined, bad);
  }
});

test('portfolio links are optional, deduplicated and limited', () => {
  assert.deepEqual(v.portfolioLinks(['', 'a.com', 'https://a.com/']), { ok: true, value: ['https://a.com/'] });
  assert.deepEqual(v.portfolioLinks(undefined), { ok: true, value: [] });
  assert.equal(v.portfolioLinks(['a.com', 'javascript:x']).index, 1);
  rejects(v.portfolioLinks(['a.com', 'b.com', 'c.com', 'd.com', 'e.com', 'f.com']), 'tooManyLinks');
});

test('photo name, type and content must agree', () => {
  const jpeg = [0xFF, 0xD8, 0xFF, 0xE0];
  const png = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
  const webp = [0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50];
  const file = (name, type, size = 1000) => ({ name, type, size });
  assert.equal(v.photoFile(file('a.JPG', 'image/jpeg'), jpeg).ok, true);
  assert.equal(v.photoFile(file('a.png', 'image/png'), png).ok, true);
  assert.equal(v.photoFile(file('a.webp', 'image/webp'), webp).ok, true);
  rejects(v.photoFile(file('a.png', 'image/png'), [...Buffer.from('<html>')]), 'photoType');
  rejects(v.photoFile(file('x.jpg.php', 'image/jpeg'), jpeg), 'photoType');
  rejects(v.photoFile(file('a.svg', 'image/svg+xml'), [...Buffer.from('<svg>')]), 'photoType');
  rejects(v.photoFile(file('a.jpg', 'image/png'), png), 'photoType');
  rejects(v.photoFile(file('a.jpg', 'image/jpeg', 0), []), 'photoEmpty');
  rejects(v.photoFile(file('a.jpg', 'image/jpeg', 6 * 1024 * 1024), jpeg), 'photoTooBig');
  assert.equal(v.photoSize(400, 8000).ok, true);
  for (const [w, h] of [[399, 1000], [8001, 500], [7000, 7000]]) rejects(v.photoSize(w, h), 'photoDimensions');
});

test('every message fills its placeholders', () => {
  for (const key of Object.keys(ERRORS)) {
    assert.doesNotMatch(errorText({ error: key, params: { what: 'x', name: 'z', min: 1, max: 2, platform: 'y' } }), /\{/);
  }
});
