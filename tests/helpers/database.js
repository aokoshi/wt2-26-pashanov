require('dotenv').config();
const { Pool } = require('pg');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');

async function createTestDatabase() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required for database tests');
  const schema = 'test_' + randomUUID().replace(/-/g, '');
  const admin = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await admin.connect();
  try {
    await client.query('CREATE SCHEMA ' + schema);
    await client.query('SET search_path TO ' + schema);
    for (const file of ['schema.sql', 'seed.sql']) {
      await client.query(await fs.readFile(path.join(__dirname, '../../db', file), 'utf8'));
    }
  } finally {
    client.release();
    await admin.end();
  }
  process.env.PGOPTIONS = '-c search_path=' + schema;
  return async function cleanup() {
    await require('../../db/pool').end();
    const cleanupPool = new Pool({ connectionString: process.env.DATABASE_URL, options: '' });
    try { await cleanupPool.query('DROP SCHEMA ' + schema + ' CASCADE'); }
    finally { await cleanupPool.end(); }
  };
}
module.exports = { createTestDatabase };
