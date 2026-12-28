const cache = new Map();
const TTL = 10 * 60 * 1000;
const baseUrl = () => (process.env.POKEAPI_BASE_URL || 'https://pokeapi.co/api/v2').replace(/\/$/, '');
const { TYPES } = require('../lib/types');

function failure(status, message) {
  return Object.assign(new Error(message), { status });
}

async function lookup(path, project) {
  const key = baseUrl() + path;
  const saved = cache.get(key);
  if (saved && Date.now() - saved.time < TTL) return saved.value;
  let body;
  try {
    const response = await fetch(key, { signal: AbortSignal.timeout(5000) });
    if (response.status === 404) throw failure(404, 'PokéAPI resource not found');
    if (!response.ok) throw failure(502, 'PokéAPI returned an error');
    body = await response.json();
  } catch (err) {
    if (err.status) throw err;
    if (err.name === 'TimeoutError' || err.name === 'AbortError') throw failure(504, 'PokéAPI timed out');
    throw failure(502, 'PokéAPI is unavailable or returned invalid JSON');
  }
  try {
    const value = project(body);
    cache.set(key, { time: Date.now(), value });
    return value;
  } catch {
    throw failure(502, 'PokéAPI returned an unexpected response');
  }
}

async function lookupPokemon(raw) {
  if (typeof raw !== 'string' || !/^(?:[a-z][a-z0-9-]{0,49}|[1-9][0-9]{0,5})$/.test(raw.trim().toLowerCase())) {
    throw failure(400, 'Provide a Pokémon name or Pokédex number');
  }
  return lookup('/pokemon/' + raw.trim().toLowerCase(), body => {
    const types = body.types.map(entry => entry.type.name);
    const value = {
      pokedexId: body.id, name: body.name, types,
      baseStats: Object.fromEntries(body.stats.map(entry => [entry.stat.name, entry.base_stat])),
      spriteUrl: body.sprites.front_default, typeCount: types.length,
    };
    if (!Number.isInteger(value.pokedexId) || !value.name || !types.length) throw new Error('Invalid response');
    return value;
  });
}
async function lookupType(raw) {
  if (typeof raw !== 'string' || !TYPES.includes(raw.toLowerCase().trim())) {
    throw failure(400, 'Provide a valid Pokémon type');
  }
  return lookup('/type/' + raw.toLowerCase().trim(), body => {
    const names = list => list.map(entry => entry.name);
    const r = body.damage_relations;
    return {
      id: body.id, name: body.name,
      doubleDamageFrom: names(r.double_damage_from), halfDamageFrom: names(r.half_damage_from),
      noDamageFrom: names(r.no_damage_from), doubleDamageTo: names(r.double_damage_to),
      halfDamageTo: names(r.half_damage_to), noDamageTo: names(r.no_damage_to),
      weaknessCount: r.double_damage_from.length,
    };
  });
}
module.exports = { lookupPokemon, lookupType };
