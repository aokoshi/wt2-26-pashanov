'use strict';

// Small PokeAPI client on the built-in fetch (no dependencies) with an two-level cache:
// memory, then files on disk, so every resource is asked from PokeAPI only once.
const fs = require('node:fs/promises');
const path = require('node:path');

const BASE = 'https://pokeapi.co/api/v2';
const NAME_PATTERN = /^[a-z0-9-]{1,50}$/; // also keeps user input from changing the URL path

class PokeApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function createPokeApi(fetchFn = fetch, cacheDir) {
  const cache = new Map(); // key -> promise, so parallel requests share one download

  async function download(url) {
    let res;
    let data;
    try {
      res = await fetchFn(`${BASE}${url}`, { signal: AbortSignal.timeout(8000) });
      if (res.ok) data = await res.json();
    } catch {
      throw new PokeApiError(502, 'PokeAPI is not available. You can still enter the numbers by hand.');
    }
    if (res.status === 404) throw new PokeApiError(404, 'Not found in PokeAPI');
    if (!res.ok) throw new PokeApiError(502, 'PokeAPI returned an error');
    return data;
  }

  // Only the fields we need (made by `slim`) are saved, not the whole large answer.
  async function load(url, slim) {
    const file = cacheDir && path.join(cacheDir, `${url.replace(/[^a-z0-9-]+/g, '_')}.json`);
    if (file) {
      try {
        return JSON.parse(await fs.readFile(file, 'utf8'));
      } catch {
        // not cached yet (or a broken file): download it again
      }
    }
    const value = slim(await download(url));
    if (file) {
      try {
        await fs.mkdir(cacheDir, { recursive: true });
        await fs.writeFile(`${file}.tmp`, JSON.stringify(value));
        await fs.rename(`${file}.tmp`, file);
      } catch (err) {
        console.error(`PokeAPI cache was not saved: ${err.message}`);
      }
    }
    return value;
  }

  function get(url, slim) {
    if (!cache.has(url)) {
      const promise = load(url, slim);
      cache.set(url, promise);
      promise.catch(() => cache.delete(url)); // do not remember errors
    }
    return cache.get(url);
  }

  function checkName(name, what) {
    if (!NAME_PATTERN.test(name || '')) throw new PokeApiError(400, `Choose a valid ${what}`);
    return name;
  }

  function list() {
    return get('/pokemon?limit=2000', (d) => d.results.map((p) => p.name));
  }

  async function pokemon(name) {
    return get(`/pokemon/${checkName(name, 'Pokémon')}`, (p) => ({
      name: p.name,
      sprite: p.sprites.front_default,
      types: p.types.map((t) => t.type.name),
      stats: Object.fromEntries(p.stats.map((s) => [s.stat.name, s.base_stat])),
      moves: p.moves.map((m) => m.move.name).sort(),
    }));
  }

  // Turns "attacker uses move on defender" into the numbers of the calculator form.
  // Stats at the chosen level assume IV 31, EV 0 and a neutral nature.
  async function matchup({ attacker, defender, move, level, defenderLevel = level }) {
    const lvl = Number(level);
    if (!Number.isInteger(lvl) || lvl < 1 || lvl > 100) throw new PokeApiError(400, 'Level must be between 1 and 100');
    const foe = Number(defenderLevel);
    if (!Number.isInteger(foe) || foe < 1 || foe > 100) throw new PokeApiError(400, 'Defender level must be between 1 and 100');
    const [a, d, m] = await Promise.all([
      pokemon(attacker),
      pokemon(defender),
      get(`/move/${checkName(move, 'move')}`, (x) => ({ power: x.power, type: x.type.name, damageClass: x.damage_class.name })),
    ]);
    if (!m.power) throw new PokeApiError(422, 'This move has no base power. Choose a damaging move.');
    const stat = (base, at) => Math.floor(((2 * base + 31) * at) / 100) + 5;
    const special = m.damageClass === 'special';
    return {
      attack: stat(a.stats[special ? 'special-attack' : 'attack'], lvl),
      defense: stat(d.stats[special ? 'special-defense' : 'defense'], foe),
      power: m.power,
      stab: a.types.includes(m.type) ? 'yes' : 'no',
      defenderType1: d.types[0],
      defenderType2: d.types[1] || '',
      moveType: m.type,
      damageClass: m.damageClass,
    };
  }

  return { list, pokemon, matchup };
}

module.exports = { createPokeApi, PokeApiError, NAME_PATTERN };
