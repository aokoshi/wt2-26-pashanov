const { TEAM_FORMATS, getTodayDate } = require('../services/teams.service');

const CODE_TO_STATUS = {
  VALIDATION_ERROR: 400,
  ValidationError: 400,
  NOT_FOUND: 404,
  NotFound: 404,
  CONFLICT: 409,
};

const TITLE_BY_STATUS = {
  400: 'Bad Request',
  404: 'Not Found',
  409: 'Conflict',
  500: 'Server Error',
};

function errorHandler(err, req, res, next) {
  let status = Number.isInteger(err.status)
    ? err.status
    : CODE_TO_STATUS[err.code] || CODE_TO_STATUS[err.name] || 500;

  const dbStatus = { '23505': 409, '23503': 409, '23514': 400, '22P02': 400, '23502': 400 }[err.code];
  if (dbStatus) {
    status = dbStatus;
    console.error('Database request failed:', err.code);
    err = Object.assign(new Error(status === 409 ? 'Database conflict' : 'Invalid database values'),
      { name: status === 409 ? 'Conflict' : 'ValidationError', status });
  }

  if (err.type === 'entity.parse.failed') {
    status = 400;
  }

  if (status >= 500) {
    console.error(err);
  }

  const publicMessage =
    status < 500
      ? err.message || 'Request failed'
      : 'Something went wrong on the server. Please try again later.';

  if (req.originalUrl.startsWith('/api/')) {
    const payload = {
      error: status === 404 ? 'NotFound' : err.name || 'Error',
      message: publicMessage,
    };
    if (err.details && Object.keys(err.details).length > 0) {
      payload.details = err.details;
    }
    return res.status(status).json(payload);
  }

  if (
    (status === 400 || status === 409) &&
    err.details &&
    req.method === 'POST' &&
    req.originalUrl.startsWith('/teams')
  ) {
    const teamId = res.locals.team?.id || req.params?.id;
    const isEdit = Boolean(teamId);
    return res.status(status).render('teams/form', {
      title: isEdit ? 'Edit Team' : 'New Team',
      mode: isEdit ? 'edit' : 'create',
      action: isEdit ? `/teams/${teamId}` : '/teams',
      team: res.locals.team || null,
      values: req.body ?? {},
      errors: err.details,
      formats: TEAM_FORMATS,
      today: getTodayDate(),
    });
  }

  return res.status(status).render('error', {
    title: TITLE_BY_STATUS[status] || 'Error',
    status,
    message: publicMessage,
  });
}

module.exports = errorHandler;
