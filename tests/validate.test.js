'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validateInput, validateLimit } = require('../lib/validate');

const good = { level: '50', power: '80', attack: '100', defense: '100', moveType: 'fire', defenderType1: 'grass', stab: 'yes', crit: 'no' };

test('valid input is converted', () => {
  const r = validateInput(good);
  assert.equal(r.ok, true);
  assert.equal(r.values.level, 50);
  assert.equal(r.values.stab, true);
});

test('all errors are returned at once, empty is not 0', () => {
  const r = validateInput({});
  assert.deepEqual(Object.keys(r.errors).sort(), ['attack', 'crit', 'defenderType1', 'defense', 'level', 'moveType', 'power', 'stab']);
});

test('limits and enums', () => {
  for (const [field, value] of [['level', '0'], ['level', '101'], ['power', '0'], ['attack', '1.5'], ['moveType', 'light'], ['defenderType2', 'grass'], ['defenderLevel', '101']]) {
    assert.ok(validateInput({ ...good, [field]: value }).errors[field], `${field}=${value}`);
  }
});

test('history limit', () => {
  assert.equal(validateLimit(undefined).value, 20);
  assert.equal(validateLimit('0').ok, false);
  assert.equal(validateLimit('101').ok, false);
});
