import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectsPath } from '../js/back.js';

test('the back button follows the language of the portfolio page', () => {
  const site = 'https://www.dudins.lv';
  for (const path of ['/projects/', '/en/projects/', '/de/projects/', '/ru/projects/']) {
    assert.equal(projectsPath(site + path, site), path);
  }
  assert.equal(projectsPath('https://example.com/en/projects/', site), null);
  assert.equal(projectsPath('', site), null);
});
