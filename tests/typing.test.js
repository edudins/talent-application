import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fit } from '../js/typing.js';

test('date boxes take only digits, up to their length', () => {
  for (const [id, value] of [['birthDay', '27'], ['birthMonth', '3'], ['birthYear', '1999'], ['endYear', '2027'], ['birthDay', '']]) {
    assert.equal(fit(id, value), value);
  }
  assert.equal(fit('birthDay', ' 27 '), '27');
  for (const [id, value] of [['birthDay', 'a'], ['birthDay', '-1'], ['birthDay', '1.'], ['birthDay', '123'],
    ['birthMonth', 'May'], ['birthYear', '19999'], ['endMonth', '1e'], ['birthDay', '27.03.1999']]) {
    assert.equal(fit(id, value), null, `${id} ${value}`);
  }
});

test('number and phone boxes keep their separators but no letters', () => {
  assert.equal(fit('tiktokFollowers', '12 500'), '12 500');
  assert.equal(fit('youtubeViews', '12,500 '), '12,500 ');
  assert.equal(fit('phone', '+371 '), '+371 ');
  assert.equal(fit('phone', '(+371) 2000-0000'), '(+371) 2000-0000');
  assert.equal(fit('twitchFollowers', '12K'), null);
  assert.equal(fit('phone', 'call me'), null);
  assert.equal(fit('legalName', 'Anna 3'), 'Anna 3');
});
