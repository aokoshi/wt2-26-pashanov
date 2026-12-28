const teamsService = require('../services/teams.service');

function buildPageUrl(filters, targetPage) {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.format) params.set('format', filters.format);
  if (filters.sort) params.set('sort', filters.sort);
  if (filters.order) params.set('order', filters.order);
  if (filters.limit) params.set('limit', String(filters.limit));
  params.set('page', String(targetPage));
  return `/teams?${params.toString()}`;
}

async function list(req, res) {
  const isApi = req.originalUrl.startsWith('/api/');
  const result = await teamsService.listTeams(req.query, { paginate: true });

  if (isApi) {
    return res.json({ data: result.items, meta: { page: result.page, limit: result.limit, total: result.totalCount } });
  }

  const prevUrl = result.page > 1 ? buildPageUrl(result.filters, result.page - 1) : null;
  const nextUrl = result.page < result.totalPages ? buildPageUrl(result.filters, result.page + 1) : null;

  return res.render('teams/list', {
    title: 'Pokémon Teams',
    items: result.items,
    totalCount: result.totalCount,
    page: result.page,
    limit: result.limit,
    totalPages: result.totalPages,
    filters: result.filters,
    formats: teamsService.TEAM_FORMATS,
    sortFields: teamsService.ALLOWED_SORT_FIELDS,
    prevUrl,
    nextUrl,
    msg: typeof req.query.msg === 'string' ? req.query.msg : '',
  });
}

function newForm(req, res) {
  return res.render('teams/form', {
    title: 'New Team',
    mode: 'create',
    action: '/teams',
    team: null,
    values: {
      name: '',
      format: '',
      generation: '',
      description: '',
      isPublic: 'true',
      createdAt: teamsService.getTodayDate(),
    },
    errors: {},
    formats: teamsService.TEAM_FORMATS,
    today: teamsService.getTodayDate(),
  });
}

async function create(req, res) {
  const created = await teamsService.createTeam(req.body);
  return res.redirect(303, `/teams/${created.id}?msg=created`);
}

function show(req, res) {
  const team = res.locals.team;
  if (req.originalUrl.startsWith('/api/')) {
    return res.json(team);
  }
  return res.render('teams/show', {
    title: team.name,
    team,
    msg: typeof req.query.msg === 'string' ? req.query.msg : '',
  });
}

function editForm(req, res) {
  const team = res.locals.team;
  return res.render('teams/form', {
    title: `Edit ${team.name}`,
    mode: 'edit',
    action: `/teams/${team.id}`,
    team,
    values: {
      ...team,
      generation: String(team.generation),
      isPublic: String(team.isPublic),
    },
    errors: {},
    formats: teamsService.TEAM_FORMATS,
    today: teamsService.getTodayDate(),
  });
}

async function update(req, res) {
  const updated = await teamsService.updateTeam(res.locals.team.id, req.body);
  return res.redirect(303, `/teams/${updated.id}?msg=updated`);
}

async function remove(req, res) {
  await teamsService.deleteTeam(res.locals.team.id);
  return res.redirect(303, '/teams?msg=deleted');
}

module.exports = {
  list,
  newForm,
  create,
  show,
  editForm,
  update,
  remove,
};
