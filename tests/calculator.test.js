'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateDamage } = require('../lib/calculator');

// Hand calculation: base = (2*50/5 + 2) * 80 * (100/100) / 50 + 2 = 22*80/50 + 2 = 37.2
const ref = { level: 50, power: 80, attack: 100, defense: 100, moveType: 'electric', defenderType1: 'normal', stab: false, crit: false };

const cases = [
  // name, changes to ref, multiplier, category, min, max
  ['typical: neutral hit', {}, 1, 'neutral', 31, 37], // floor(37.2)=37, floor(37*0.85)=31
  ['typical: STAB and super effective', { defenderType1: 'water', stab: true }, 2, 'super-effective', 94, 111], // 37.2*3=111.6
  ['two weak types give x4', { defenderType1: 'water', defenderType2: 'flying' }, 4, 'super-effective', 125, 148],
  ['not very effective', { defenderType1: 'grass' }, 0.5, 'not-very-effective', 15, 18],
  ['immune deals no damage', { defenderType1: 'water', defenderType2: 'ground', crit: true }, 0, 'immune', 0, 0],
  ['STAB and critical stack', { stab: true, crit: true }, 1, 'neutral', 70, 83], // 37.2*2.25=83.7
  ['boundary: lowest inputs', { level: 1, power: 1, attack: 1, defense: 1 }, 1, 'neutral', 1, 2],
  ['boundary: level 100', { level: 100, power: 100 }, 1, 'neutral', 73, 86], // 42*100/50+2=86
];

for (const [name, changes, multiplier, category, min, max] of cases) {
  test(name, () => {
    const r = calculateDamage({ ...ref, ...changes });
    assert.deepEqual([r.typeMultiplier, r.category, r.minDamage, r.maxDamage], [multiplier, category, min, max]);
  });
}

test('base damage is rounded only for display', () => {
  assert.equal(calculateDamage(ref).baseDamage, 37.2);
});
