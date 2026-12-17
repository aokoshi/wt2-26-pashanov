const teamsService = require('../services/teams.service');

async function loadTeam(req, res, next) {
  const team = await teamsService.getTeamById(req.params.id);
  if (!team) {
    const err = new Error(`Team "${req.params.id}" not found`);
    err.status = 404;
    err.name = 'NotFound';
    return next(err);
  }
  req.team = team;
  res.locals.team = team;
  return next();
}

module.exports = loadTeam;