const fs = require('node:fs/promises');
const path = require('node:path');
const pool = require('./pool');

async function setup() {
  if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL in .env first');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const file of ['schema.sql', 'seed.sql']) {
      await client.query(await fs.readFile(path.join(__dirname, file), 'utf8'));
    }
    await client.query('COMMIT');
    console.log('Database schema and seed applied.');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
setup().catch(err => { console.error(err.message); process.exitCode = 1; })
  .finally(() => pool.end());
