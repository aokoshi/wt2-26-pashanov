'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { createServer, historyToCsv } = require('../server');

const VALID = 'level=50&attack=100&defense=100&power=80&moveType=electric&defenderType1=normal&stab=no&crit=no';

// Starts a fresh server with its own temporary history file.
async function start(t) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'wt2-server-'));
  const historyFile = path.join(dir, 'history.json');
  const logs = [];
  const server = createServer({ historyFile, logger: (line) => logs.push(line) });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  return { base, historyFile, logs };
}

const post = (base, body) =>
  fetch(`${base}/calculate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });

test('GET / returns the form as HTML with the footer', async (t) => {
  const { base } = await start(t);
  const res = await fetch(`${base}/`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'text/html; charset=utf-8');
  const html = await res.text();
  assert.match(html, /<form[^>]+action="\/calculate"/);
  assert.match(html, /<footer/);
  assert.match(html, /Student ID/);
});

test('GET /style.css returns CSS', async (t) => {
  const { base } = await start(t);
  const res = await fetch(`${base}/style.css`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'text/css; charset=utf-8');
});

test('POST /calculate with valid data returns 200 and a result page with category and history', async (t) => {
  const { base } = await start(t);
  const res = await post(base, VALID.replace('defenderType1=normal', 'defenderType1=water'));
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /super effective/);
  assert.match(html, /badge-green/);
  assert.match(html, /Calculate again/);
  assert.match(html, /Last 10 calculations/);
});

test('POST /calculate with invalid data returns 400, all errors and the entered values', async (t) => {
  const { base } = await start(t);
  const res = await post(base, 'level=&attack=abc&defense=100&power=80&moveType=electric&defenderType1=normal&stab=no&crit=no');
  assert.equal(res.status, 400);
  const html = await res.text();
  assert.match(html, /Level is required/);
  assert.match(html, /Attack stat must be a whole number of at least 1/);
  assert.match(html, /value="abc"/); // entered value is kept
  assert.match(html, /name="defense"[^>]*value="100"/);
});

test('entered values are HTML-escaped on the 400 page (no XSS)', async (t) => {
  const { base } = await start(t);
  const res = await post(base, 'level=%3Cscript%3Ealert(1)%3C%2Fscript%3E&attack=1&defense=1&power=1&moveType=electric&defenderType1=normal&stab=no&crit=no');
  assert.equal(res.status, 400);
  const html = await res.text();
  assert.ok(!html.includes('<script>alert'));
  assert.match(html, /&lt;script&gt;/);
});

test('GET /api/calculate returns the result object', async (t) => {
  const { base } = await start(t);
  const res = await fetch(`${base}/api/calculate?${VALID}`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'application/json; charset=utf-8');
  const body = await res.json();
  assert.equal(body.input.level, 50);
  assert.equal(body.result.maxDamage, 37);
  assert.equal(body.result.label, 'neutral');
  assert.ok(!Number.isNaN(Date.parse(body.calculatedAt)));

  // The preview route shows the matchup and validates the types.
  const preview = await fetch(`${base}/api/effectiveness?moveType=electric&defenderType1=water&defenderType2=flying`);
  assert.deepEqual(await preview.json(), { multiplier: 4, category: 'super-effective' });
  assert.equal((await fetch(`${base}/api/effectiveness?moveType=light&defenderType1=water`)).status, 400);
});

test('GET /api/calculate with invalid data returns 400 JSON with details per field', async (t) => {
  const { base } = await start(t);
  const res = await fetch(`${base}/api/calculate?level=0&attack=1&defense=1&power=1&moveType=electric&defenderType1=normal&stab=x&crit=no`);
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.error, 'ValidationError');
  assert.deepEqual(Object.keys(body.details).sort(), ['level', 'stab']);
});

test('history: newest first, limit works, invalid limit gives 400, DELETE gives 204', async (t) => {
  const { base } = await start(t);
  for (const level of [10, 20, 30]) {
    await fetch(`${base}/api/calculate?${VALID.replace('level=50', `level=${level}`)}`);
  }
  const all = await (await fetch(`${base}/api/history`)).json();
  assert.deepEqual(all.map((e) => e.input.level), [30, 20, 10]);
  assert.ok(all[0].id && all[0].createdAt && all[0].result);

  const limited = await (await fetch(`${base}/api/history?limit=2`)).json();
  assert.equal(limited.length, 2);

  for (const bad of ['0', '101', 'abc', '']) {
    const res = await fetch(`${base}/api/history?limit=${bad}`);
    assert.equal(res.status, 400, `limit=${bad}`);
  }

  const del = await fetch(`${base}/api/history`, { method: 'DELETE' });
  assert.equal(del.status, 204);
  assert.equal(await del.text(), '');
  assert.deepEqual(await (await fetch(`${base}/api/history`)).json(), []);
});

test('a calculation made through the form is saved to the history file', async (t) => {
  const { base, historyFile } = await start(t);
  await post(base, VALID);
  const saved = JSON.parse(await fs.readFile(historyFile, 'utf8'));
  assert.equal(saved.length, 1);
  assert.deepEqual(Object.keys(saved[0]).sort(), ['createdAt', 'id', 'input', 'result']);
});

test('unknown paths return 404 (HTML, or JSON under /api/)', async (t) => {
  const { base } = await start(t);
  const html = await fetch(`${base}/nope`);
  assert.equal(html.status, 404);
  assert.match(html.headers.get('content-type'), /text\/html/);
  const json = await fetch(`${base}/api/nope`);
  assert.equal(json.status, 404);
  assert.match(json.headers.get('content-type'), /application\/json/);
});

test('wrong methods return 405 with an Allow header', async (t) => {
  const { base } = await start(t);
  const a = await fetch(`${base}/`, { method: 'POST' });
  assert.equal(a.status, 405);
  assert.equal(a.headers.get('allow'), 'GET');
  const b = await fetch(`${base}/api/history`, { method: 'PUT' });
  assert.equal(b.status, 405);
  assert.equal(b.headers.get('allow'), 'GET, DELETE');
  const c = await fetch(`${base}/calculate`);
  assert.equal(c.status, 405);
  assert.equal(c.headers.get('allow'), 'POST');
});

// Sends a request with a body that is bigger than 10 KB and returns the status code.
function sendBigBody(base, { chunked }) {
  return new Promise((resolve, reject) => {
    const url = new URL(base);
    const headers = { 'Content-Type': 'application/x-www-form-urlencoded' };
    if (!chunked) headers['Content-Length'] = 20000;
    const req = http.request(
      { host: url.hostname, port: url.port, path: '/calculate', method: 'POST', headers },
      (res) => {
        res.resume();
        resolve(res.statusCode);
        req.destroy();
      },
    );
    req.on('error', (err) => {
      if (err.code !== 'ECONNRESET' && err.code !== 'EPIPE') reject(err);
    });
    // 20 chunks of 1 KB = 20 KB; the server answers after the first 10 KB.
    for (let i = 0; i < 20; i++) req.write('a'.repeat(1024));
    if (chunked) req.end();
  });
}

test('a body larger than 10 KB is rejected with 413 (declared length)', async (t) => {
  const { base } = await start(t);
  assert.equal(await sendBigBody(base, { chunked: false }), 413);
});

test('a body larger than 10 KB is rejected with 413 (chunked, length counted while reading)', async (t) => {
  const { base } = await start(t);
  assert.equal(await sendBigBody(base, { chunked: true }), 413);
});

test('a corrupted history file gives 500 with a generic message and no stack trace', async (t) => {
  const { base, historyFile, logs } = await start(t);
  await fs.writeFile(historyFile, '{ broken', 'utf8');
  const res = await fetch(`${base}/api/history`);
  assert.equal(res.status, 500);
  const text = await res.text();
  assert.ok(!/JSON|StorageError|at\s.+\(|\.js/.test(text), text);
  assert.ok(logs.some((l) => l.includes('ERROR')), 'the error is logged');
});

test('every request is logged as one line when the response finishes', async (t) => {
  const { base, logs } = await start(t);
  await fetch(`${base}/about`);
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(logs.some((l) => /^\d{4}-\d\d-\d\dT[\d:.]+Z GET \/about 200 [\d.]+ms$/.test(l)), logs.join('\n'));
});

test('GET /about shows the name, student ID, variant and domain', async (t) => {
  const { base } = await start(t);
  const html = await (await fetch(`${base}/about`)).text();
  for (const label of ['Name', 'Student ID', 'Variant', 'Domain']) assert.match(html, new RegExp(label));
});

test('GET /api/history.csv returns CSV as an attachment', async (t) => {
  const { base } = await start(t);
  await fetch(`${base}/api/calculate?${VALID}`);
  const res = await fetch(`${base}/api/history.csv`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /^text\/csv/);
  assert.equal(res.headers.get('content-disposition'), 'attachment; filename="history.csv"');
  const lines = (await res.text()).trim().split(/\r?\n/);
  assert.equal(lines.length, 2);
  assert.match(lines[0], /^id,createdAt,level/);
});

test('CSV cells with commas or quotes are escaped', () => {
  const csv = historyToCsv([{ id: 'a,"b"', input: {}, result: { label: 'x' } }]);
  assert.match(csv, /"a,""b"""/);
});
