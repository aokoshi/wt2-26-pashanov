'use strict';

// Type chart (generation 6+). For each attacking type: defender types that take x2, x0.5 and x0.
const CHART = {
  normal: ['', 'rock steel', 'ghost'],
  fire: ['grass ice bug steel', 'fire water rock dragon', ''],
  water: ['fire ground rock', 'water grass dragon', ''],
  electric: ['water flying', 'electric grass dragon', 'ground'],
  grass: ['water ground rock', 'fire grass poison flying bug dragon steel', ''],
  ice: ['grass ground flying dragon', 'fire water ice steel', ''],
  fighting: ['normal ice rock dark steel', 'poison flying psychic bug fairy', 'ghost'],
  poison: ['grass fairy', 'poison ground rock ghost', 'steel'],
  ground: ['fire electric poison rock steel', 'grass bug', 'flying'],
  flying: ['grass fighting bug', 'electric rock steel', ''],
  psychic: ['fighting poison', 'psychic steel', 'dark'],
  bug: ['grass psychic dark', 'fire fighting poison flying ghost steel fairy', ''],
  rock: ['fire ice flying bug', 'fighting ground steel', ''],
  ghost: ['psychic ghost', 'dark', 'normal'],
  dragon: ['dragon', 'steel', 'fairy'],
  dark: ['psychic ghost', 'fighting dark fairy', ''],
  steel: ['ice rock fairy', 'fire water electric steel', ''],
  fairy: ['fighting dragon dark', 'fire poison steel', ''],
};
const TYPES = Object.keys(CHART);

// Product of the matchups against every defender type.
function typeMultiplier(moveType, defenderTypes) {
  const [double, half, zero] = CHART[moveType].map((list) => list.split(' '));
  return defenderTypes.reduce((total, type) => {
    if (zero.includes(type)) return 0;
    if (double.includes(type)) return total * 2;
    if (half.includes(type)) return total * 0.5;
    return total;
  }, 1);
}

module.exports = { TYPES, typeMultiplier };
