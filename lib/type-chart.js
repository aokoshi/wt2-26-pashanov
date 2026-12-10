'use strict';

// Generation VI+ type matchups, encoded as the attacking type's weaknesses,
// resistances and immunities. Dual-type multipliers are multiplied together.
// Reference: https://pokeapi.co/docs/v2#types
const TYPE_NAMES = Object.freeze([
  'normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison',
  'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark',
  'steel', 'fairy',
]);

const MATCHUPS = Object.freeze({
  normal:   { double: [], half: ['rock', 'steel'], zero: ['ghost'] },
  fire:     { double: ['grass', 'ice', 'bug', 'steel'], half: ['fire', 'water', 'rock', 'dragon'], zero: [] },
  water:    { double: ['fire', 'ground', 'rock'], half: ['water', 'grass', 'dragon'], zero: [] },
  electric: { double: ['water', 'flying'], half: ['electric', 'grass', 'dragon'], zero: ['ground'] },
  grass:    { double: ['water', 'ground', 'rock'], half: ['fire', 'grass', 'poison', 'flying', 'bug', 'dragon', 'steel'], zero: [] },
  ice:      { double: ['grass', 'ground', 'flying', 'dragon'], half: ['fire', 'water', 'ice', 'steel'], zero: [] },
  fighting: { double: ['normal', 'ice', 'rock', 'dark', 'steel'], half: ['poison', 'flying', 'psychic', 'bug', 'fairy'], zero: ['ghost'] },
  poison:   { double: ['grass', 'fairy'], half: ['poison', 'ground', 'rock', 'ghost'], zero: ['steel'] },
  ground:   { double: ['fire', 'electric', 'poison', 'rock', 'steel'], half: ['grass', 'bug'], zero: ['flying'] },
  flying:   { double: ['grass', 'fighting', 'bug'], half: ['electric', 'rock', 'steel'], zero: [] },
  psychic:  { double: ['fighting', 'poison'], half: ['psychic', 'steel'], zero: ['dark'] },
  bug:      { double: ['grass', 'psychic', 'dark'], half: ['fire', 'fighting', 'poison', 'flying', 'ghost', 'steel', 'fairy'], zero: [] },
  rock:     { double: ['fire', 'ice', 'flying', 'bug'], half: ['fighting', 'ground', 'steel'], zero: [] },
  ghost:    { double: ['psychic', 'ghost'], half: ['dark'], zero: ['normal'] },
  dragon:   { double: ['dragon'], half: ['steel'], zero: ['fairy'] },
  dark:     { double: ['psychic', 'ghost'], half: ['fighting', 'dark', 'fairy'], zero: [] },
  steel:    { double: ['ice', 'rock', 'fairy'], half: ['fire', 'water', 'electric', 'steel'], zero: [] },
  fairy:    { double: ['fighting', 'dragon', 'dark'], half: ['fire', 'poison', 'steel'], zero: [] },
});

function getTypeMultiplier(moveType, defenderTypes) {
  const matchup = MATCHUPS[moveType];
  if (!matchup || !Array.isArray(defenderTypes) || defenderTypes.length < 1 || defenderTypes.length > 2) {
    throw new TypeError('A valid move type and one or two defender types are required');
  }

  return defenderTypes.reduce((multiplier, defenderType) => {
    if (!TYPE_NAMES.includes(defenderType)) throw new TypeError(`Unknown Pokémon type: ${defenderType}`);
    if (matchup.zero.includes(defenderType)) return 0;
    if (multiplier === 0) return 0;
    if (matchup.double.includes(defenderType)) return multiplier * 2;
    if (matchup.half.includes(defenderType)) return multiplier * 0.5;
    return multiplier;
  }, 1);
}

module.exports = { TYPE_NAMES, getTypeMultiplier };
