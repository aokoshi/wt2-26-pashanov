const pool = require('../db/pool');
const { lookupPokemon } = require('../services/pokeapi.client');

async function addPokemon(teamId, data) {
  const { slot, nickname = null } = data;
  let pokemon;
  if (data.pokemonId) {
    pokemon = (await pool.query('SELECT id FROM pokemon WHERE id=$1', [data.pokemonId])).rows[0];
    if (!pokemon) throw Object.assign(new Error('Pokémon not found'), { status: 404 });
  } else {
    pokemon = await lookupPokemon(data.nameOrId);
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const team = await client.query('SELECT id FROM teams WHERE id=$1 FOR UPDATE', [teamId]);
    if (!team.rowCount) throw Object.assign(new Error('Team not found'), { status: 404 });
    const count = Number((await client.query('SELECT count(*) FROM team_pokemon WHERE team_id=$1', [teamId])).rows[0].count);
    if (count >= 6) throw Object.assign(new Error('Team already has six Pokémon'), { status: 409 });
    if (!pokemon.id) {
      pokemon = (await client.query(`INSERT INTO pokemon (pokedex_id,name,types,base_stats,sprite_url)
        VALUES ($1,$2,$3,$4,$5) ON CONFLICT (pokedex_id) DO UPDATE SET name=EXCLUDED.name RETURNING id`,
      [pokemon.pokedexId, pokemon.name, pokemon.types, pokemon.baseStats, pokemon.spriteUrl])).rows[0];
    }
    const result = await client.query(`INSERT INTO team_pokemon (team_id,pokemon_id,slot,nickname)
      VALUES ($1,$2,$3,$4) RETURNING id, team_id AS "teamId", pokemon_id AS "pokemonId", slot, nickname`,
    [teamId, pokemon.id, slot, nickname]);
    await client.query('UPDATE teams SET updated_at=now() WHERE id=$1', [teamId]);
    await client.query('COMMIT');
    return result.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
async function report() {
  return (await pool.query(`SELECT t.id, t.name, count(tp.id)::int AS "pokemonCount"
    FROM teams t LEFT JOIN team_pokemon tp ON tp.team_id=t.id
    GROUP BY t.id, t.name ORDER BY count(tp.id) DESC, t.name`)).rows;
}
async function removePokemon(teamId, slot) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const team = await client.query('SELECT id FROM teams WHERE id=$1 FOR UPDATE', [teamId]);
    if (!team.rowCount) throw Object.assign(new Error('Team not found'), { status: 404 });
    const removed = await client.query('DELETE FROM team_pokemon WHERE team_id=$1 AND slot=$2', [teamId, slot]);
    if (!removed.rowCount) throw Object.assign(new Error('Slot not found'), { status: 404 });
    await client.query('UPDATE teams SET updated_at=now() WHERE id=$1', [teamId]);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally { client.release(); }
}
module.exports = { addPokemon, removePokemon, report };
