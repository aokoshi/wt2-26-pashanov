const teamsRepo = require('../models/teams.repository');

const TEAM_FORMATS = ['singles', 'doubles', 'vgc', 'little_cup', 'custom'];
const ALLOWED_SORT_FIELDS = ['createdAt', 'name', 'generation', 'updatedAt'];
const ALLOWED_ORDERS = ['asc', 'desc'];

const TEAM_SCHEMA = {
  name: { label: 'Team name', type: 'string', required: true, min: 2, max: 60 },
  format: { label: 'Format', type: 'enum', required: true, values: TEAM_FORMATS },
  generation: { label: 'Generation', type: 'integer', required: true, min: 1, max: 9 },
  description: { label: 'Description', type: 'string', required: false, max: 300 },
  isPublic: { label: 'Visibility', type: 'boolean', required: false, default: true },
  createdAt: { label: 'Created date', type: 'date', required: true, max: 'today' },
};

class DomainError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = code;
    this.code = code;
    this.details = details;
  }
}

function getTodayDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function ensureSingleString(value, fieldName) {
  if (value === undefined) return '';
  if (typeof value !== 'string') {
    throw new DomainError('VALIDATION_ERROR', `Invalid query parameter: ${fieldName}`, {
      [fieldName]: `${fieldName} must be a single string value`,
    });
  }
  return value.trim();
}

async function listTeams(query = {}, options = {}) {
  const q = ensureSingleString(query.q, 'q');
  const format = ensureSingleString(query.format, 'format');
  const rawSort = ensureSingleString(query.sort, 'sort');
  const rawOrder = ensureSingleString(query.order, 'order');
  const rawPage = ensureSingleString(query.page, 'page');
  const rawLimit = ensureSingleString(query.limit, 'limit');

  if (format && !TEAM_FORMATS.includes(format)) {
    throw new DomainError('VALIDATION_ERROR', `Invalid format filter: ${format}`, {
      format: `format must be one of: ${TEAM_FORMATS.join(', ')}`,
    });
  }

  const sort = rawSort || 'createdAt';
  if (!ALLOWED_SORT_FIELDS.includes(sort)) {
    throw new DomainError('VALIDATION_ERROR', `Invalid sort field: ${sort}`, {
      sort: `sort must be one of: ${ALLOWED_SORT_FIELDS.join(', ')}`,
    });
  }

  const order = rawOrder || 'desc';
  if (!ALLOWED_ORDERS.includes(order)) {
    throw new DomainError('VALIDATION_ERROR', `Invalid sort order: ${order}`, {
      order: 'order must be asc or desc',
    });
  }

  let page = 1;
  if (rawPage) {
    if (!/^\d+$/.test(rawPage) || Number(rawPage) < 1) {
      throw new DomainError('VALIDATION_ERROR', 'Invalid page number', {
        page: 'page must be a positive integer',
      });
    }
    page = Number(rawPage);
  }

  const shouldPaginate = Boolean(options.paginate || rawPage || rawLimit);
  let limit = 5;
  if (rawLimit) {
    if (!/^\d+$/.test(rawLimit) || Number(rawLimit) < 1 || Number(rawLimit) > 50) {
      throw new DomainError('VALIDATION_ERROR', 'Invalid limit (must be 1–50)', {
        limit: 'limit must be an integer between 1 and 50',
      });
    }
    limit = Number(rawLimit);
  }

  let items = await teamsRepo.findAll();

  if (q) {
    const needle = q.toLowerCase();
    items = items.filter((team) => {
      const haystack = `${team.name} ${team.description || ''} ${team.format}`.toLowerCase();
      return haystack.includes(needle);
    });
  }

  if (format) {
    items = items.filter((team) => team.format === format);
  }

  const dir = order === 'asc' ? 1 : -1;
  items.sort((a, b) => {
    let cmp = 0;
    if (sort === 'generation') {
      cmp = a.generation - b.generation;
    } else if (sort === 'name') {
      cmp = String(a.name).localeCompare(String(b.name), undefined, { sensitivity: 'base' });
    } else {
      cmp = String(a[sort] || '').localeCompare(String(b[sort] || ''));
    }
    if (cmp === 0) {
      cmp = String(a.name).localeCompare(String(b.name), undefined, { sensitivity: 'base' });
    }
    return cmp * dir;
  });

  const totalCount = items.length;

  if (!shouldPaginate) {
    return {
      items,
      totalCount,
      page: 1,
      limit: totalCount || 5,
      totalPages: 1,
      filters: { q, format, sort, order, limit: '' },
    };
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  const pagedItems = items.slice(start, start + limit);

  return {
    items: pagedItems,
    totalCount,
    page: safePage,
    limit,
    totalPages,
    filters: { q, format, sort, order, limit: String(limit) },
  };
}

async function getTeamById(id) {
  return teamsRepo.findById(id);
}

async function createTeam(data) {
  const existingTeams = await teamsRepo.findAll();
  const normalizedName = data.name.trim().toLowerCase();
  const duplicate = existingTeams.find((t) => t.name.trim().toLowerCase() === normalizedName);
  if (duplicate) {
    throw new DomainError('CONFLICT', 'A team with this name already exists', {
      name: 'A team with this name already exists',
    });
  }

  if (data.createdAt > getTodayDate()) {
    throw new DomainError('VALIDATION_ERROR', 'Created date cannot be in the future', {
      createdAt: 'Created date cannot be in the future',
    });
  }

  return teamsRepo.create(data);
}

async function updateTeam(id, data) {
  const current = await teamsRepo.findById(id);
  if (!current) {
    throw new DomainError('NOT_FOUND', 'Team not found');
  }

  const existingTeams = await teamsRepo.findAll();
  const normalizedName = data.name.trim().toLowerCase();
  const duplicate = existingTeams.find(
    (t) => t.id !== id && t.name.trim().toLowerCase() === normalizedName
  );
  if (duplicate) {
    throw new DomainError('CONFLICT', 'A team with this name already exists', {
      name: 'A team with this name already exists',
    });
  }

  if (data.createdAt > getTodayDate()) {
    throw new DomainError('VALIDATION_ERROR', 'Created date cannot be in the future', {
      createdAt: 'Created date cannot be in the future',
    });
  }

  return teamsRepo.update(id, data);
}

async function deleteTeam(id) {
  const removed = await teamsRepo.remove(id);
  if (!removed) {
    throw new DomainError('NOT_FOUND', 'Team not found');
  }
  return true;
}

module.exports = {
  TEAM_FORMATS,
  ALLOWED_SORT_FIELDS,
  ALLOWED_ORDERS,
  TEAM_SCHEMA,
  DomainError,
  getTodayDate,
  listTeams,
  getTeamById,
  createTeam,
  updateTeam,
  deleteTeam,
};