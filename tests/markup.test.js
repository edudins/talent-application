// Keeps index.html in step with the lists the validators accept.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as options from '../js/options.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const all = (pattern) => [...html.matchAll(pattern)].map((match) => match[1]);
const sorted = (list) => [...list].sort();

const boxes = (name) => all(new RegExp(`name="${name}" value="([^"]*)"`, 'g'));
const select = (name) => {
  const body = html.match(new RegExp(`<select id="${name}"[^>]*>([\\s\\S]*?)</select>`))[1];
  return [...body.matchAll(/value="([^"]+)"/g)].map((match) => match[1]);
};

test('choices in the page match the accepted values', () => {
  const pairs = [
    [select('country'), options.COUNTRIES], [boxes('languages'), options.LANGUAGES],
    [boxes('platforms'), options.PLATFORMS], [boxes('mainPlatform'), options.PLATFORMS],
    [select('niche'), options.NICHES], [select('secondNiche'), options.NICHES],
    [boxes('goals'), options.GOALS], [select('heardFrom'), options.HEARD_FROM],
  ];
  for (const [inPage, accepted] of pairs) assert.deepEqual(sorted(inPage), sorted(accepted));
});

test('ids are unique', () => {
  const ids = all(/\sid="([^"]+)"/g);
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
});

test('every control has a label', () => {
  const labelled = new Set(all(/<label[^>]*\sfor="([^"]+)"/g));
  const controls = all(/<(?:input|select|textarea)\s[^>]*?id="([^"]+)"/g);
  assert.ok(controls.length > 60);
  assert.deepEqual(controls.filter((id) => !labelled.has(id)), []);
});

test('references point at elements that exist', () => {
  const ids = new Set(all(/\sid="([^"]+)"/g));
  const references = all(/(?:aria-describedby|aria-labelledby|for)="([^"]+)"/g).flatMap((value) => value.split(' '));
  assert.deepEqual(references.filter((id) => !ids.has(id)), []);
});

test('the privacy page has the same security policy and is linked before sending', () => {
  const privacy = readFileSync(new URL('../privacy.html', import.meta.url), 'utf8');
  const policy = /http-equiv="Content-Security-Policy"\s+content="([^"]+)"/;
  assert.equal(privacy.match(policy)[1], html.match(policy)[1]);
  assert.ok(html.indexOf('href="privacy.html"') < html.indexOf('type="submit"'));
  assert.doesNotMatch(privacy, /\sstyle="|<style|<script|\son[a-z]+="/i);
});

test('nothing is cut short as it is typed or pasted', () => {
  assert.doesNotMatch(html, /maxlength/);
});

test('no inline code or styles, which the security policy would block', () => {
  assert.doesNotMatch(html, /\sstyle="|<style|\son[a-z]+="|<script(?![^>]*\ssrc=)/i);
});
