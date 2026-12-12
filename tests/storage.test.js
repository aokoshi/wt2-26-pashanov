'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { createStorage, StorageError } = require('../lib/storage');

async function tempFile() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'wt2-storage-'));
  return path.join(dir, 'data', 'history.json');
}

test('a missing file means an empty history, and the file is created on the first write', async () => {
  const file = await tempFile();
  const storage = createStorage(file);
  assert.deepEqual(await storage.list(), []);
  await storage.append({ id: 'a' });
  assert.deepEqual(JSON.parse(await fs.readFile(file, 'utf8')), [{ id: 'a' }]);
});

test('list returns the newest entry first and respects the limit', async () => {
  const storage = createStorage(await tempFile());
  for (const id of ['1', '2', '3']) await storage.append({ id });
  assert.deepEqual((await storage.list()).map((e) => e.id), ['3', '2', '1']);
  assert.deepEqual((await storage.list(2)).map((e) => e.id), ['3', '2']);
});

test('50 simultaneous writes lose no data', async () => {
  const storage = createStorage(await tempFile());
  await Promise.all(Array.from({ length: 50 }, (_, i) => storage.append({ id: String(i) })));
  const ids = (await storage.list()).map((e) => e.id);
  assert.equal(ids.length, 50);
  assert.equal(new Set(ids).size, 50);
});

test('a corrupted file raises StorageError', async () => {
  const file = await tempFile();
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, '{ this is not json', 'utf8');
  const storage = createStorage(file);
  await assert.rejects(() => storage.list(), StorageError);
  await assert.rejects(() => storage.append({ id: 'x' }), StorageError);
});

test('clear empties the history', async () => {
  const storage = createStorage(await tempFile());
  await storage.append({ id: 'a' });
  await storage.clear();
  assert.deepEqual(await storage.list(), []);
});
