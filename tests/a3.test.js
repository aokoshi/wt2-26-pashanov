const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
let app, cleanup;
const teamId = '11111111-1111-4111-8111-111111111101';
before(async () => {
  cleanup = await require('./helpers/database').createTestDatabase();
  app = require('../app');
});
after(async () => { if (cleanup) await cleanup(); });

test('list, detail and roster return the documented shapes', async () => {
  const list = await request(app).get('/api/teams?format=vgc&page=1&limit=2');
  assert.equal(list.status, 200);
  assert.equal(list.body.meta.limit, 2);
  assert.ok(list.body.data.length > 0);
  const detail = await request(app).get('/api/teams/' + teamId);
  assert.equal(detail.status, 200);
  assert.ok(detail.body.pokemon.length >= 2);
  const roster = await request(app).get('/api/teams/' + teamId + '/pokemon');
  assert.deepEqual(roster.body, detail.body.pokemon);
});

test('create, update, add, duplicate and delete a team', async () => {
  const data = { name: 'A3 Test Team', format: 'singles', generation: 9,
    description: 'Test roster', isPublic: true, createdAt: '2025-01-01' };
  const created = await request(app).post('/api/teams').send(data);
  assert.equal(created.status, 201);
  assert.equal(created.headers.location, '/api/teams/' + created.body.id);
  const url = created.headers.location;
  const updated = await request(app).put(url).send({ ...data, name: 'A3 Updated Team' });
  assert.equal(updated.status, 200);
  const pokemonId = (await request(app).get('/api/teams/' + teamId)).body.pokemon[0].id;
  const added = await request(app).post(url + '/pokemon').send({ pokemonId, slot: 1, nickname: 'Ace' });
  assert.equal(added.status, 201);
  const duplicate = await request(app).post(url + '/pokemon').send({ pokemonId, slot: 1 });
  assert.equal(duplicate.status, 409);
  const detail = await request(app).get(url);
  assert.equal(detail.body.pokemon.length, 1);
  assert.equal((await request(app).delete(url)).status, 409);
  assert.equal((await request(app).delete(url + '/pokemon/1')).status, 204);
  assert.equal((await request(app).delete(url)).status, 204);
  assert.equal((await request(app).get(url)).status, 404);
});

test('validation and report', async () => {
  assert.equal((await request(app).post('/api/teams').send({ name: 'X' })).status, 400);
  assert.equal((await request(app).get('/api/teams/not-a-uuid')).status, 400);
  assert.equal((await request(app).get('/api/external/pokemon?q=')).status, 400);
  const report = await request(app).get('/api/reports/team-roster');
  assert.equal(report.status, 200);
  assert.ok(report.body.every(row => Number.isInteger(row.pokemonCount)));
});

test('a failed slot insert rolls back the imported catalog row', async () => {
  const pool = require('../db/pool');
  const team = await request(app).post('/api/teams').send({
    name: 'Rollback Team', format: 'singles', generation: 9,
    isPublic: true, createdAt: '2025-01-01',
  });
  const url = '/api/teams/' + team.body.id;
  const existing = (await request(app).get('/api/teams/' + teamId)).body.pokemon[0].id;
  assert.equal((await request(app).post(url + '/pokemon').send({ pokemonId: existing, slot: 1 })).status, 201);
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({
    id: 999999, name: 'rollback-example', types: [{ type: { name: 'normal' } }],
    stats: [{ stat: { name: 'hp' }, base_stat: 10 }], sprites: { front_default: null },
  }) });
  try {
    const result = await request(app).post(url + '/pokemon').send({ nameOrId: 'rollback-example', slot: 1 });
    assert.equal(result.status, 409);
    const count = await pool.query('SELECT count(*) FROM pokemon WHERE pokedex_id=$1', [999999]);
    assert.equal(Number(count.rows[0].count), 0);
  } finally { globalThis.fetch = originalFetch; }
});
