import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkStep } from '../js/rules.js';
import { errorText } from '../js/texts.js';

const TODAY = new Date(2026, 11, 28);
const failing = (step, answers) => checkStep(step, answers, TODAY).filter((c) => !c.result.ok);
const keys = (step, answers) => failing(step, answers).map((c) => c.key);

test('empty steps list exactly the required fields', () => {
  assert.deepEqual(keys('step-about', {}), ['legalName', 'dateOfBirth', 'country', 'languages', 'email']);
  assert.deepEqual(keys('step-platforms', {}), ['platforms']);
  assert.deepEqual(keys('step-content', {}), ['niche', 'bestLink', 'pitch', 'goals', 'represented']);
  assert.deepEqual(keys('step-review', {}), ['accurate', 'privacy']);
});

test('a complete application passes', () => {
  const steps = {
    'step-about': { legalName: 'Anna Bērziņa', birthDay: '1', birthMonth: '2', birthYear: '2000', country: 'LV', languages: ['lv'], email: 'a@example.com' },
    'step-platforms': { platforms: ['tiktok'], tiktokHandle: '@anna', tiktokFollowers: '12 500', tiktokViews: '900' },
    'step-content': { niche: 'food', bestLink: 'https://example.com/v', pitch: 'I cook Latvian food on camera.', goals: ['live'], represented: 'no' },
    'step-review': { accurate: true, privacy: true },
  };
  for (const [step, answers] of Object.entries(steps)) assert.deepEqual(keys(step, answers), [], step);
});

test('fields that depend on an answer are checked only then', () => {
  assert.deepEqual(keys('step-platforms', { platforms: ['youtube', 'twitch'] }),
    ['youtubeHandle', 'youtubeFollowers', 'youtubeViews', 'twitchHandle', 'twitchFollowers', 'twitchViews', 'mainPlatform']);
  assert.ok(keys('step-content', { represented: 'yes' }).includes('agencyName'));
  assert.ok(!keys('step-content', { represented: 'no' }).includes('agencyName'));
});

test('summary lines can be told apart', () => {
  const answers = {
    platforms: ['youtube', 'twitch'], youtubeFollowers: 'x', twitchFollowers: 'x', youtubeViews: 'x', twitchViews: 'x',
  };
  const messages = failing('step-platforms', answers).map((c) => errorText(c.result));
  assert.equal(new Set(messages).size, messages.length);
});

test('every checked field and input exists in the page', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const everything = { platforms: ['youtube', 'tiktok', 'instagram', 'twitch'], represented: 'yes' };
  for (const step of ['step-about', 'step-platforms', 'step-content', 'step-review']) {
    for (const { key, controls } of checkStep(step, everything)) {
      assert.match(html, new RegExp(`id="${key}"`), key);
      for (const name of controls) assert.match(html, new RegExp(`name="${name}"`), name);
    }
  }
});
