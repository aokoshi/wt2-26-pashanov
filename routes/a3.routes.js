const express = require('express');
const validate = require('../middlewares/validate');
const teams = require('../services/teams.service');
const roster = require('../models/roster.repository');
const { lookupPokemon, lookupType } = require('../services/pokeapi.client');
const router = express.Router();

const rosterSchema = {
  slot: { label: 'Slot', type: 'integer', required: true, min: 1, max: 6 },
  pokemonId: { label: 'Pokémon ID', type: 'string', required: false },
  nameOrId: { label: 'Pokémon name or number', type: 'string', required: false },
  nickname: { label: 'Nickname', type: 'string', required: false, max: 60 },
};

router.post('/teams', validate(teams.TEAM_SCHEMA), async (req, res) => {
  const team = await teams.createTeam(req.body);
  res.status(201).location('/api/teams/' + team.id).json(team);
});
router.put('/teams/:id', validate(teams.TEAM_SCHEMA), async (req, res) => {
  res.json(await teams.updateTeam(req.params.id, req.body));
});
router.delete('/teams/:id', async (req, res) => {
  await teams.deleteTeam(req.params.id);
  res.status(204).end();
});
router.get('/teams/:id/pokemon', async (req, res) => {
  const team = await teams.getTeamById(req.params.id);
  if (!team) throw new teams.DomainError('NOT_FOUND', 'Team not found');
  res.json(team.pokemon);
});
router.post('/teams/:id/pokemon', validate(rosterSchema), async (req, res) => {
  if (!req.body.pokemonId && !req.body.nameOrId) {
    throw Object.assign(new Error('Provide pokemonId or nameOrId'), { status: 400 });
  }
  res.status(201).json(await roster.addPokemon(req.params.id, req.body));
});
router.delete('/teams/:id/pokemon/:slot', async (req, res) => {
  const slot = Number(req.params.slot);
  if (!Number.isInteger(slot) || slot < 1 || slot > 6) {
    throw Object.assign(new Error('Slot must be between 1 and 6'), { status: 400 });
  }
  await roster.removePokemon(req.params.id, slot);
  res.status(204).end();
});
router.get('/reports/team-roster', async (req, res) => res.json(await roster.report()));
router.get('/external/pokemon', async (req, res) => res.json(await lookupPokemon(req.query.q)));
router.get('/external/type', async (req, res) => res.json(await lookupType(req.query.q)));
module.exports = router;
