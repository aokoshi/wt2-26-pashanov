'use strict';

// Pure function (no I/O). Variant card "Pokemon Team Builder", A1 calculator:
//   base = ((2 * level / 5 + 2) * power * (attack / defense)) / 50 + 2
//   modifier = type multiplier * (1.5 if STAB) * (1.5 if critical)
//   max = floor(base * modifier),  min = floor(max * 0.85)
const { typeMultiplier } = require('./types');

const CATEGORIES = {
  IMMUNE: { key: 'immune', label: 'immune', color: 'grey' },
  NOT_VERY_EFFECTIVE: { key: 'not-very-effective', label: 'not very effective', color: 'red' },
  NEUTRAL: { key: 'neutral', label: 'neutral', color: 'yellow' },
  SUPER_EFFECTIVE: { key: 'super-effective', label: 'super effective', color: 'green' },
};

function categorize(multiplier) {
  if (multiplier === 0) return CATEGORIES.IMMUNE;
  if (multiplier < 1) return CATEGORIES.NOT_VERY_EFFECTIVE;
  if (multiplier === 1) return CATEGORIES.NEUTRAL;
  return CATEGORIES.SUPER_EFFECTIVE;
}

// The epsilon protects floor() against floating point noise like 65.99999999999999.
const floor = (value) => Math.floor(value + 1e-9);

function calculateDamage({ level, power, attack, defense, moveType, defenderType1, defenderType2, stab, crit }) {
  const base = (((2 * level) / 5 + 2) * power * (attack / defense)) / 50 + 2;
  const multiplier = typeMultiplier(moveType, [defenderType1, defenderType2].filter(Boolean));
  const modifier = multiplier * (stab ? 1.5 : 1) * (crit ? 1.5 : 1);
  const maxDamage = floor(base * modifier);
  const category = categorize(multiplier);
  return {
    typeMultiplier: multiplier,
    category: category.key,
    label: category.label,
    color: category.color,
    baseDamage: Math.round(base * 10) / 10, // rounded for display only
    minDamage: floor(maxDamage * 0.85),
    maxDamage,
  };
}

module.exports = { calculateDamage, categorize, CATEGORIES };
