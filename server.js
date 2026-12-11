'use strict';

const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const config = require('./lib/config');
const { calculateDamage, categorize } = require('./lib/calculator');
const { TYPES, typeMultiplier } = require('./lib/types');
const { validateInput, validateLimit } = require('./lib/validate');
const { createStorage, StorageError } = require('./lib/storage');
const {
  HttpError,
  sendHtml,
  sendJson,
  sendCss,
  sendCsv,
  sendJs,
  sendEmpty,
  readBody,
  parseQuery,
  parseForm,
} = require('./lib/http-utils');
const views = require('./lib/views');
const { createPokeApi, PokeApiError } = require('./lib/pokeapi');

const CSV_COLUMNS = [
  'id', 'createdAt', 'level', 'power', 'attack', 'defense', 'moveType', 'defenderType1',
  'defenderType2', 'stab', 'crit', 'typeMultiplier', 'baseDamage', 'minDamage', 'maxDamage', 'label',
];

function csvCell(value) {
  const text = value === undefined || value === null ? '' : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function historyToCsv(entries) {
  const lines = [CSV_COLUMNS.join(',')];
  for (const e of entries) {
    const i = e.input || {};
    const r = e.result || {};
    const row = [
      e.id, e.createdAt, i.level, i.power, i.attack, i.defense, i.moveType, i.defenderType1,
      i.defenderType2, i.stab, i.crit, r.typeMultiplier, r.baseDamage, r.minDamage, r.maxDamage, r.label,
    ];
    lines.push(row.map(csvCell).join(','));
  }
  return lines.join('\r\n') + '\r\n';
}

function createServer(options = {}) {
  const historyFile = options.historyFile || config.HISTORY_FILE;
  const log = options.logger || console.log;
  const storage = createStorage(historyFile);
  const pokeApi = createPokeApi(options.fetch, options.cacheDir || config.CACHE_DIR);

  // Calculates the damage for validated values and stores one history entry.
  async function saveCalculation(values) {
    const createdAt = new Date().toISOString();
    const entry = {
      id: crypto.randomUUID(),
      input: values,
      result: calculateDamage(values),
      createdAt,
    };
    await storage.append(entry);
    return entry;
  }

  // ---- Route handlers ----

  async function showForm({ res }) {
    sendHtml(res, 200, await views.renderForm());
  }

  async function showStyle({ res }) {
    const css = await fs.readFile(path.join(config.PUBLIC_DIR, 'style.css'), 'utf8');
    sendCss(res, 200, css);
  }

  async function showScript({ res }) {
    sendJs(res, 200, await fs.readFile(path.join(config.PUBLIC_DIR, 'app.js'), 'utf8'));
  }

  // Wraps a PokeAPI call into a JSON answer with a matching status code.
  const pokeRoute = (action) => async ({ url, res }) => {
    try {
      sendJson(res, 200, await action(parseQuery(url)));
    } catch (err) {
      if (!(err instanceof PokeApiError)) throw err;
      sendJson(res, err.status, { error: 'PokeApiError', message: err.message });
    }
  };

  // Preview before the calculation: only the type matchup, nothing is saved.
  async function previewEffectiveness({ url, res }) {
    const { moveType, defenderType1, defenderType2 } = parseQuery(url);
    const defenders = [defenderType1, defenderType2].filter(Boolean);
    if (!defenderType1 || ![moveType, ...defenders].every((type) => TYPES.includes(type))) {
      sendJson(res, 400, { error: 'ValidationError', message: 'Choose valid Pokemon types' });
      return;
    }
    const multiplier = typeMultiplier(moveType, defenders);
    sendJson(res, 200, { multiplier, category: categorize(multiplier).key });
  }

  async function calculateFromForm({ req, res }) {
    const body = await readBody(req, config.MAX_BODY_BYTES);
    const raw = parseForm(body);
    const { ok, values, errors } = validateInput(raw);
    if (!ok) {
      // 400 page: the form again, with all errors and the entered values kept.
      sendHtml(res, 400, await views.renderForm({ raw, errors }));
      return;
    }
    const entry = await saveCalculation(values);
    const lastTen = await storage.list(10);
    sendHtml(res, 200, views.renderResult(entry, lastTen, await sprites(entry.input)));
  }

  // Pictures for the result page; a PokeAPI failure must not break the calculation.
  function sprites({ attackerName, defenderName }) {
    return Promise.all([attackerName, defenderName].map((name) => (
      name ? pokeApi.pokemon(name).then((p) => p.sprite).catch(() => null) : null
    )));
  }

  async function calculateFromApi({ url, res }) {
    const { ok, values, errors } = validateInput(parseQuery(url));
    if (!ok) {
      sendJson(res, 400, { error: 'ValidationError', details: errors });
      return;
    }
    const entry = await saveCalculation(values);
    sendJson(res, 200, {
      input: entry.input,
      result: entry.result,
      calculatedAt: entry.createdAt,
    });
  }

  async function listHistory({ url, res }) {
    const limit = validateLimit(url.searchParams.has('limit') ? url.searchParams.get('limit') : undefined);
    if (!limit.ok) {
      sendJson(res, 400, { error: 'ValidationError', details: limit.errors });
      return;
    }
    sendJson(res, 200, await storage.list(limit.value));
  }

  async function exportHistoryCsv({ res }) {
    sendCsv(res, 200, historyToCsv(await storage.list()), 'history.csv');
  }

  async function clearHistory({ res }) {
    await storage.clear();
    sendEmpty(res, 204);
  }

  async function showAbout({ res }) {
    sendHtml(res, 200, views.renderAbout());
  }

  // ---- Route table: "METHOD /path" -> handler ----
  const routes = new Map([
    ['GET /', showForm],
    ['GET /style.css', showStyle],
    ['GET /app.js', showScript],
    ['GET /api/pokemon', pokeRoute(() => pokeApi.list())],
    ['GET /api/pokemon-info', pokeRoute((q) => pokeApi.pokemon(q.name))],
    ['GET /api/matchup', pokeRoute((q) => pokeApi.matchup(q))],
    ['POST /calculate', calculateFromForm],
    ['GET /api/calculate', calculateFromApi],
    ['GET /api/effectiveness', previewEffectiveness],
    ['GET /api/history', listHistory],
    ['DELETE /api/history', clearHistory],
    ['GET /api/history.csv', exportHistoryCsv],
    ['GET /about', showAbout],
  ]);

  // Methods that exist for a path, used for the Allow header of a 405 answer.
  function allowedMethods(pathname) {
    const methods = [];
    for (const key of routes.keys()) {
      const [method, routePath] = key.split(' ');
      if (routePath === pathname) methods.push(method);
    }
    return methods;
  }

  // 404, 405, 413 and 500 are all answered in one place.
  function sendError(res, pathname, status, extraHeaders = {}) {
    const info = {
      400: ['Bad Request', 'The request is not valid.'],
      404: ['Not Found', 'This page does not exist.'],
      405: ['Method Not Allowed', 'This method is not allowed for this address.'],
      413: ['Payload Too Large', 'The request body is larger than 10 KB.'],
      500: ['Internal Server Error', 'Something went wrong on the server. Please try again later.'],
    }[status] || ['Error', 'Something went wrong.'];
    const [title, message] = info;
    if (pathname.startsWith('/api/')) {
      sendJson(res, status, { error: title.replace(/ /g, ''), message }, extraHeaders);
    } else {
      sendHtml(res, status, views.renderErrorPage(status, title, message), extraHeaders);
    }
  }

  const server = http.createServer(async (req, res) => {
    const startedAt = process.hrtime.bigint();
    const url = new URL(req.url, 'http://localhost');
    const pathname = url.pathname;

    // One log line per request, written when the response has finished.
    res.on('finish', () => {
      const ms = Number(process.hrtime.bigint() - startedAt) / 1e6;
      log(`${new Date().toISOString()} ${req.method} ${pathname} ${res.statusCode} ${ms.toFixed(1)}ms`);
    });

    try {
      const handler = routes.get(`${req.method} ${pathname}`);
      if (handler) {
        await handler({ req, res, url });
        return;
      }
      const allowed = allowedMethods(pathname);
      if (allowed.length > 0) {
        sendError(res, pathname, 405, { Allow: allowed.join(', ') });
      } else {
        sendError(res, pathname, 404);
      }
    } catch (err) {
      if (err instanceof HttpError) {
        // 413: close the connection after the answer, the rest of the body is not read.
        sendError(res, pathname, err.status, err.status === 413 ? { Connection: 'close' } : {});
        return;
      }
      // The stack trace goes to the log only, never to the client.
      log(`${new Date().toISOString()} ERROR ${req.method} ${pathname} ${err instanceof StorageError ? err.message : err.stack}`);
      if (err instanceof StorageError && err.cause) log(`  cause: ${err.cause.message}`);
      sendError(res, pathname, 500);
    }
  });

  return server;
}

module.exports = { createServer, historyToCsv };

if (require.main === module) {
  const server = createServer();
  server.listen(config.PORT, () => {
    console.log(`Server is running on http://localhost:${config.PORT}`);
  });
}
