const pool = require('../db/pool');

const columns = `id, trainer_email AS "trainerEmail", name, format, generation,
  description, is_public AS "isPublic", to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS "createdAt",
  updated_at AS "updatedAt"`;
const sortColumns = {
  createdAt: 'created_at', updatedAt: 'updated_at', name: 'lower(name)', generation: 'generation',
};

async function findAll() {
  return (await pool.query(`SELECT ${columns} FROM teams`)).rows;
}

async function list({ q, format, sort, order, page, limit, paginate }) {
  const values = [q || '', format || ''];
  const where = `WHERE ($1 = '' OR strpos(lower(name || ' ' || description || ' ' || format), lower($1)) > 0)
    AND ($2 = '' OR format = $2)`;
  const totalCount = Number((await pool.query(`SELECT count(*) FROM teams ${where}`, values)).rows[0].count);
  const totalPages = Math.max(1, Math.ceil(totalCount / limit));
  const safePage = Math.min(page, totalPages);
  const field = sortColumns[sort] || sortColumns.createdAt;
  const direction = order === 'asc' ? 'ASC' : 'DESC';
  let sql = `SELECT ${columns} FROM teams ${where} ORDER BY ${field} ${direction}, lower(name), id`;
  if (paginate) {
    values.push(limit, (safePage - 1) * limit);
    sql += ' LIMIT $3 OFFSET $4';
  }
  const items = (await pool.query(sql, values)).rows;
  return { items, totalCount, totalPages: paginate ? totalPages : 1, page: safePage,
    limit: paginate ? limit : totalCount || 5 };
}

async function findById(id) {
  const row = (await pool.query(`SELECT ${columns} FROM teams WHERE id = $1`, [id])).rows[0];
  return row || null;
}
async function findDetail(id) {
  const { rows } = await pool.query(`SELECT t.id, t.trainer_email AS "trainerEmail", t.name, t.format,
    t.generation, t.description, t.is_public AS "isPublic",
    to_char(t.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS "createdAt", t.updated_at AS "updatedAt",
    p.id AS "pokemonId", p.pokedex_id AS "pokedexId", p.name AS "pokemonName", p.types,
    p.base_stats AS "baseStats", p.sprite_url AS "spriteUrl", tp.slot, tp.nickname
    FROM teams t LEFT JOIN team_pokemon tp ON tp.team_id = t.id
    LEFT JOIN pokemon p ON p.id = tp.pokemon_id WHERE t.id = $1 ORDER BY tp.slot`, [id]);
  if (!rows.length) return null;
  const { pokemonId, pokedexId, pokemonName, types, baseStats, spriteUrl, slot, nickname, ...team } = rows[0];
  team.pokemon = rows.filter(r => r.pokemonId).map(r => ({
    id: r.pokemonId, pokedexId: r.pokedexId, name: r.pokemonName, types: r.types,
    baseStats: r.baseStats, spriteUrl: r.spriteUrl, slot: r.slot, nickname: r.nickname,
  }));
  return team;
}
async function create(data) {
  return (await pool.query(`INSERT INTO teams (name, format, generation, description, is_public, created_at)
    VALUES ($1,$2,$3,$4,$5,$6::date::timestamp AT TIME ZONE 'UTC') RETURNING ${columns}`,
  [data.name, data.format, data.generation, data.description || '', data.isPublic, data.createdAt])).rows[0];
}
async function update(id, data) {
  return (await pool.query(`UPDATE teams SET name=$2, format=$3, generation=$4, description=$5,
    is_public=$6, created_at=$7::date::timestamp AT TIME ZONE 'UTC', updated_at=now() WHERE id=$1 RETURNING ${columns}`,
  [id, data.name, data.format, data.generation, data.description || '', data.isPublic, data.createdAt])).rows[0] || null;
}
async function remove(id) {
  return (await pool.query('DELETE FROM teams WHERE id=$1', [id])).rowCount > 0;
}
module.exports = { findAll, list, findById, findDetail, create, update, remove };
