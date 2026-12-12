'use strict';
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert');
const { createPokeApi } = require('../lib/pokeapi');

const mon = (name, type) => ({
  name, sprites: {}, moves: [], types: [{ type: { name: type } }],
  stats: ['hp', 'attack', 'defense', 'special-attack', 'special-defense'].map((n) => ({ stat: { name: n }, base_stat: 100 })),
});
const data = {
  '/pokemon/a': mon('a', 'electric'),
  '/pokemon/b': mon('b', 'water'),
  '/move/zap': { power: 90, type: { name: 'electric' }, damage_class: { name: 'special' } },
  '/type/electric': { damage_relations: { double_damage_to: [{ name: 'water' }], half_damage_to: [], no_damage_to: [] } },
};
const fakeFetch = async (url) => {
  const body = data[url.split('/api/v2')[1]];
  return { ok: Boolean(body), status: body ? 200 : 404, json: async () => body };
};

test('matchup fills the calculator values', async () => {
  const m = await createPokeApi(fakeFetch).matchup({ attacker: 'a', defender: 'b', move: 'zap', level: '50' });
  assert.deepStrictEqual([m.attack, m.defense, m.power, m.stab, m.moveType, m.defenderType1], [120, 120, 90, 'yes', 'electric', 'water']);
});

test('unknown and unsafe names are rejected', async () => {
  const api = createPokeApi(fakeFetch);
  await assert.rejects(api.pokemon('zzz'), { status: 404 });
  await assert.rejects(api.pokemon('../type'), { status: 400 });
});

test('defender level changes only the defender numbers', async () => {
  const m = await createPokeApi(fakeFetch).matchup({ attacker: 'a', defender: 'b', move: 'zap', level: '50', defenderLevel: '100' });
  assert.deepStrictEqual([m.attack, m.defense], [120, 236]);
});

test('cached answers survive a restart without PokeAPI', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'poke-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  await createPokeApi(fakeFetch, dir).pokemon('a');
  const offline = createPokeApi(async () => { throw new Error('offline'); }, dir);
  assert.strictEqual((await offline.pokemon('a')).name, 'a');
});
