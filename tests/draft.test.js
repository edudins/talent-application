import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseDraft, toDraft } from '../js/draft.js';
import { newReference } from '../js/reference.js';

test('a draft keeps answers, but no consents or photo', () => {
  const entries = [
    ['legalName', 'Anna'], ['languages', 'lv'], ['languages', 'en'], ['city', ''],
    ['accurate', 'yes'], ['privacy', 'yes'], ['talentPool', 'yes'], ['photo', 'x.jpg'],
  ];
  assert.deepEqual(parseDraft(toDraft(entries, 2)), {
    step: 2, fields: { legalName: ['Anna'], languages: ['lv', 'en'] },
  });
});

test('anything that is not a draft is ignored', () => {
  for (const bad of [null, '', 'x', '{}', '[]', 'null', '{"version":2,"step":1,"fields":{"a":["b"]}}',
    '{"version":1,"step":"1","fields":{"a":["b"]}}', '{"version":1,"step":1,"fields":{}}',
    '{"version":1,"step":1,"fields":{"a":"b"}}', '{"version":1,"step":1,"fields":{"a":[1]}}',
    '{"version":1,"step":1,"fields":{"privacy":["yes"]}}']) {
    assert.equal(parseDraft(bad), null, bad);
  }
});

test('reference numbers have a fixed shape and differ', () => {
  const numbers = Array.from({ length: 50 }, newReference);
  for (const number of numbers) assert.match(number, /^BW-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/);
  assert.equal(new Set(numbers).size, 50);
});
