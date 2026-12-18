const express = require('express');
const teamsController = require('../controllers/teams.controller');
const calculatorController = require('../controllers/calculator.controller');
const loadTeam = require('../middlewares/load-team');

const router = express.Router();

router.get('/teams', teamsController.list);
router.get('/teams/:id', loadTeam, teamsController.show);
router.get('/calculate', calculatorController.apiCalculate);

// Pokédex picker endpoints used by public/app.js
router.get('/pokemon', calculatorController.apiPokemonList);
router.get('/pokemon-info', calculatorController.apiPokemonInfo);
router.get('/matchup', calculatorController.apiMatchup);
router.get('/effectiveness', calculatorController.apiEffectiveness);

module.exports = router;