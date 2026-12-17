const express = require('express');
const teamsController = require('../controllers/teams.controller');
const validate = require('../middlewares/validate');
const loadTeam = require('../middlewares/load-team');
const { TEAM_SCHEMA } = require('../services/teams.service');

const router = express.Router();

router.get('/', teamsController.list);
router.get('/new', teamsController.newForm);
router.post('/', validate(TEAM_SCHEMA), teamsController.create);
router.get('/:id', loadTeam, teamsController.show);
router.get('/:id/edit', loadTeam, teamsController.editForm);
router.post('/:id', loadTeam, validate(TEAM_SCHEMA), teamsController.update);
router.post('/:id/delete', loadTeam, teamsController.remove);

module.exports = router;