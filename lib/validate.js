'use strict';

// Validation of the raw input (strings from a form or a query string).
// Returns { ok, values, errors }. All errors are returned at once, one per field.
// A value is converted to a number only AFTER it has been checked,
// because Number('') is 0 and would silently pass a range check.

const { NAME_PATTERN } = require('./pokeapi');

const { TYPES } = require('./types');

// No max means "any positive whole number", as in the variant card.
const INTEGER_FIELDS = [
  { name: 'level', label: 'Level', min: 1, max: 100 },
  { name: 'power', label: 'Move power', min: 1 },
  { name: 'attack', label: 'Attack stat', min: 1 },
  { name: 'defense', label: 'Defense stat', min: 1 },
];

const YES_NO_FIELDS = [
  { name: 'stab', label: 'STAB' },
  { name: 'crit', label: 'Critical hit' },
];

const INTEGER_PATTERN = /^\d+$/;

function asText(raw) {
  // Query strings and forms give strings; anything else (undefined, arrays) is treated as missing.
  return typeof raw === 'string' ? raw.trim() : '';
}

function validateInput(raw = {}) {
  const errors = {};
  const values = {};

  for (const field of INTEGER_FIELDS) {
    const text = asText(raw[field.name]);
    const range = field.max ? `between ${field.min} and ${field.max}` : `of at least ${field.min}`;
    const message = `${field.label} must be a whole number ${range}`;
    if (text === '') {
      errors[field.name] = `${field.label} is required`;
    } else if (!INTEGER_PATTERN.test(text)) {
      errors[field.name] = message;
    } else {
      const number = Number(text);
      if (!Number.isSafeInteger(number) || number < field.min || number > (field.max || Infinity)) {
        errors[field.name] = message;
      } else {
        values[field.name] = number;
      }
    }
  }

  for (const field of YES_NO_FIELDS) {
    const text = asText(raw[field.name]).toLowerCase();
    if (text === '') {
      errors[field.name] = `${field.label} is required (yes or no)`;
    } else if (text !== 'yes' && text !== 'no') {
      errors[field.name] = `${field.label} must be "yes" or "no"`;
    } else {
      values[field.name] = text === 'yes';
    }
  }

  // Enum of 18 types. The second defender type is optional.
  for (const [name, label, required] of [
    ['moveType', 'Move type', true],
    ['defenderType1', 'Defender type 1', true],
    ['defenderType2', 'Defender type 2', false],
  ]) {
    const text = asText(raw[name]).toLowerCase();
    if (text === '') {
      if (required) errors[name] = `${label} is required`;
    } else if (!TYPES.includes(text)) {
      errors[name] = `${label} must be one of the 18 Pokemon types`;
    } else {
      values[name] = text;
    }
  }
  if (values.defenderType2 && values.defenderType2 === values.defenderType1) {
    errors.defenderType2 = 'Defender types must be different';
  }

  // Optional names picked in the Pokedex; anything that is not a valid name is ignored.
  for (const name of ['attackerName', 'defenderName', 'moveName']) {
    const text = asText(raw[name]).toLowerCase().replace(/\s+/g, '-');
    if (NAME_PATTERN.test(text)) values[name] = text;
  }

  // Optional: used by the picker to compute the defender's defense stat.
  const foe = asText(raw.defenderLevel);
  if (foe !== '') {
    if (INTEGER_PATTERN.test(foe) && Number(foe) >= 1 && Number(foe) <= 100) values.defenderLevel = Number(foe);
    else errors.defenderLevel = 'Defender level must be a whole number between 1 and 100';
  }

  const ok = Object.keys(errors).length === 0;
  return { ok, values: ok ? values : {}, errors };
}

// The history limit for GET /api/history (1-100, default 20).
function validateLimit(raw) {
  if (raw === undefined || raw === null) return { ok: true, value: 20, errors: {} };
  const text = asText(raw);
  if (!INTEGER_PATTERN.test(text) || Number(text) < 1 || Number(text) > 100) {
    return { ok: false, value: null, errors: { limit: 'Limit must be a whole number between 1 and 100' } };
  }
  return { ok: true, value: Number(text), errors: {} };
}

module.exports = {
  validateInput,
  validateLimit,
  INTEGER_FIELDS,
  YES_NO_FIELDS,
};
