const path = require('path');
const calcModule = require('../lib/calculator');
const { TYPES, typeMultiplier } = require('../lib/types');
const { createPokeApi } = require('../lib/pokeapi');

const pokeapi = createPokeApi(fetch, path.join(__dirname, '..', 'data', 'pokeapi-cache'));

const runCalculator =
  typeof calcModule === 'function'
    ? calcModule
    : calcModule.calculateDamage ||
      calcModule.calculate ||
      Object.values(calcModule).find((v) => typeof v === 'function');

const DEFAULT_VALUES = {
  attackerName: '',
  defenderName: '',
  moveName: '',
  level: '50',
  defenderLevel: '50',
  power: '80',
  attack: '100',
  defense: '100',
  moveType: 'normal',
  defenderType1: 'normal',
  defenderType2: '',
  stab: 'no',
  crit: 'no',
};

function effectivenessCategory(multiplier) {
  if (multiplier === 0) return 'immune';
  if (multiplier < 1) return 'not-very-effective';
  if (multiplier > 1) return 'super-effective';
  return 'neutral';
}

function validateCalcInput(raw = {}) {
  const errors = {};
  const values = {};

  function parseIntField(field, label, min, max, required = true) {
    const val = raw[field] === undefined ? '' : String(raw[field]).trim();
    if (!val) {
      if (required) errors[field] = `${label} is required`;
      return;
    }
    if (!/^-?\d+$/.test(val)) {
      errors[field] = `${label} must be a whole number`;
      return;
    }
    const num = Number(val);
    if (num < min || (max !== undefined && num > max)) {
      errors[field] = max !== undefined
        ? `${label} must be between ${min} and ${max}`
        : `${label} must be at least ${min}`;
      return;
    }
    values[field] = num;
  }

  parseIntField('level', 'Level', 1, 100, true);
  parseIntField('defenderLevel', 'Defender level', 1, 100, false);
  parseIntField('power', 'Move power', 1, undefined, true);
  parseIntField('attack', 'Attack stat', 1, undefined, true);
  parseIntField('defense', 'Defense stat', 1, undefined, true);

  const moveType = String(raw.moveType || '').trim().toLowerCase();
  if (!TYPES.includes(moveType)) {
    errors.moveType = 'Choose a valid move type';
  } else {
    values.moveType = moveType;
  }

  const defenderType1 = String(raw.defenderType1 || '').trim().toLowerCase();
  if (!TYPES.includes(defenderType1)) {
    errors.defenderType1 = 'Choose a valid defender type 1';
  } else {
    values.defenderType1 = defenderType1;
  }

  const defenderType2 = String(raw.defenderType2 || '').trim().toLowerCase();
  if (defenderType2 && defenderType2 !== 'none') {
    if (!TYPES.includes(defenderType2)) {
      errors.defenderType2 = 'Choose a valid defender type 2';
    } else if (defenderType2 === defenderType1) {
      errors.defenderType2 = 'Defender type 2 must differ from defender type 1';
    } else {
      values.defenderType2 = defenderType2;
    }
  }

  const stabRaw = String(raw.stab || '').trim().toLowerCase();
  if (stabRaw !== 'yes' && stabRaw !== 'no' && stabRaw !== 'true' && stabRaw !== 'false') {
    errors.stab = 'STAB must be yes or no';
  } else {
    values.stab = stabRaw === 'yes' || stabRaw === 'true';
  }

  const critRaw = String(raw.crit || '').trim().toLowerCase();
  if (critRaw !== 'yes' && critRaw !== 'no' && critRaw !== 'true' && critRaw !== 'false') {
    errors.crit = 'Critical hit must be yes or no';
  } else {
    values.crit = critRaw === 'yes' || critRaw === 'true';
  }

  return { ok: Object.keys(errors).length === 0, values, errors };
}

function page(req, res) {
  const hasQuery = Object.keys(req.query).length > 0;
  if (!hasQuery) {
    return res.render('calculator', {
      title: 'Damage Calculator',
      types: TYPES,
      values: DEFAULT_VALUES,
      errors: {},
      result: null,
    });
  }

  const check = validateCalcInput(req.query);
  if (!check.ok) {
    return res.status(400).render('calculator', {
      title: 'Damage Calculator',
      types: TYPES,
      values: { ...DEFAULT_VALUES, ...req.query },
      errors: check.errors,
      result: null,
    });
  }

  const result = runCalculator(check.values);
  return res.render('calculator', {
    title: 'Damage Calculator',
    types: TYPES,
    values: { ...DEFAULT_VALUES, ...req.query },
    errors: {},
    result,
  });
}

function apiCalculate(req, res) {
  const check = validateCalcInput(req.query);
  if (!check.ok) {
    return res.status(400).json({
      error: 'ValidationError',
      details: check.errors,
    });
  }

  const result = runCalculator(check.values);
  return res.json({
    input: check.values,
    result,
    calculatedAt: new Date().toISOString(),
  });
}

async function apiPokemonList(req, res) {
  const names = await pokeapi.list();
  return res.json(names);
}

async function apiPokemonInfo(req, res) {
  const info = await pokeapi.pokemon(String(req.query.name || ''));
  return res.json(info);
}

async function apiMatchup(req, res) {
  const data = await pokeapi.matchup({
    attacker: String(req.query.attacker || ''),
    defender: String(req.query.defender || ''),
    move: String(req.query.move || ''),
    level: req.query.level,
    defenderLevel: req.query.defenderLevel || req.query.level,
  });
  return res.json(data);
}

function apiEffectiveness(req, res) {
  const moveType = String(req.query.moveType || '').trim().toLowerCase();
  const defenderType1 = String(req.query.defenderType1 || '').trim().toLowerCase();
  const defenderType2 = String(req.query.defenderType2 || '').trim().toLowerCase();

  if (!TYPES.includes(moveType) || !TYPES.includes(defenderType1)) {
    return res.status(400).json({
      error: 'ValidationError',
      message: 'Choose valid move and defender types.',
    });
  }
  if (defenderType2 && defenderType2 !== 'none') {
    if (!TYPES.includes(defenderType2)) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'Choose a valid second defender type.',
      });
    }
    if (defenderType2 === defenderType1) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'Defender type 2 must differ from defender type 1.',
      });
    }
  }

  const defenderTypes = defenderType2 && defenderType2 !== 'none'
    ? [defenderType1, defenderType2]
    : [defenderType1];
  const multiplier = typeMultiplier(moveType, defenderTypes);
  return res.json({
    multiplier,
    category: effectivenessCategory(multiplier),
  });
}

module.exports = {
  page,
  apiCalculate,
  apiPokemonList,
  apiPokemonInfo,
  apiMatchup,
  apiEffectiveness,
};