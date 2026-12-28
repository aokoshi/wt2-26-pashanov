const { test, mock } = require('node:test');
const assert = require('node:assert/strict');
const { lookupPokemon } = require('../services/pokeapi.client');

test('external lookup maps fields and caches successful results', async () => {
  const fetchMock = mock.method(globalThis, 'fetch', async () => ({
    ok: true, status: 200, json: async () => ({
      id: 25, name: 'pikachu', types: [{ type: { name: 'electric' } }],
      stats: [{ stat: { name: 'hp' }, base_stat: 35 }], sprites: { front_default: null },
    }),
  }));
  try {
    const result = await lookupPokemon('pikachu');
    assert.equal(result.typeCount, 1);
    assert.equal(result.baseStats.hp, 35);
    assert.deepEqual(await lookupPokemon('Pikachu'), result);
    assert.equal(fetchMock.mock.callCount(), 1);
  } finally { fetchMock.mock.restore(); }
});

test('external lookup maps upstream failures', async () => {
  const fetchMock = mock.method(globalThis, 'fetch', async () => ({ status: 404, ok: false }));
  try {
    await assert.rejects(lookupPokemon('missing-test'), { status: 404 });
    fetchMock.mock.mockImplementation(async () => ({ status: 503, ok: false }));
    await assert.rejects(lookupPokemon('unavailable-test'), { status: 502 });
    fetchMock.mock.mockImplementation(async () => { throw Object.assign(new Error(), { name: 'TimeoutError' }); });
    await assert.rejects(lookupPokemon('timeout-test'), { status: 504 });
    await assert.rejects(lookupPokemon(''), { status: 400 });
  } finally { fetchMock.mock.restore(); }
});
