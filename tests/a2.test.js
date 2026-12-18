const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const request = require('supertest');

const validate = require('../middlewares/validate');
const { TEAM_SCHEMA } = require('../services/teams.service');

describe('A2 validator & Express routes', () => {
  let tmpDir;
  let app;

  before(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'wt2-a2-'));
    const seedPath = path.join(__dirname, '..', 'data', 'teams.json');
    const tmpTeamsPath = path.join(tmpDir, 'teams.json');
    await fs.copyFile(seedPath, tmpTeamsPath);
    process.env.TEAMS_FILE = tmpTeamsPath;
    app = require('../app');
  });

  after(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('validateObject passes valid team input', () => {
    const res = validate.validateObject(
      {
        name: 'Test Squad',
        format: 'vgc',
        generation: '9',
        description: 'Balanced team',
        isPublic: 'true',
        createdAt: '2026-12-01',
      },
      TEAM_SCHEMA
    );
    assert.equal(res.ok, true);
    assert.equal(res.values.generation, 9);
    assert.equal(res.values.isPublic, true);
  });

  it('validateObject collects all field errors and rejects future dates', () => {
    const res = validate.validateObject(
      {
        name: 'A',
        format: 'invalid_format',
        generation: '12',
        createdAt: '2099-01-01',
      },
      TEAM_SCHEMA
    );
    assert.equal(res.ok, false);
    assert.ok(res.errors.name);
    assert.ok(res.errors.format);
    assert.ok(res.errors.generation);
    assert.ok(res.errors.createdAt);
  });

  it('GET /api/teams returns JSON array and supports search/filter/sort', async () => {
    const res = await request(app).get('/api/teams?format=vgc&sort=name&order=asc');
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body));
    assert.ok(res.body.length >= 2);
    assert.ok(res.body.every((t) => t.format === 'vgc'));
  });

  it('GET /api/teams returns 400 for invalid sort or order', async () => {
    const res = await request(app).get('/api/teams?sort=hacked&order=up');
    assert.equal(res.status, 400);
  });

  it('GET /api/teams/:id returns 200 for existing and 404 NotFound JSON for missing', async () => {
    const ok = await request(app).get('/api/teams/11111111-1111-4111-8111-111111111101');
    assert.equal(ok.status, 200);
    assert.equal(ok.body.name, 'Kanto Classics');

    const missing = await request(app).get('/api/teams/does-not-exist');
    assert.equal(missing.status, 404);
    assert.equal(missing.body.error, 'NotFound');
  });

  it('GET /api/calculate returns 200 on valid query and 400 on invalid query', async () => {
    const ok = await request(app).get(
      '/api/calculate?level=50&power=80&attack=100&defense=100&moveType=electric&defenderType1=water&stab=yes&crit=no'
    );
    assert.equal(ok.status, 200);
    assert.equal(ok.body.result.typeMultiplier, 2);

    const bad = await request(app).get('/api/calculate?level=0');
    assert.equal(bad.status, 400);
    assert.equal(bad.body.error, 'ValidationError');
  });

  it('POST /teams returns 400 on invalid input, 303 on valid PRG, 409 on duplicate name, and escapes XSS', async () => {
    const invalid = await request(app)
      .post('/teams')
      .type('form')
      .send({ name: 'X', format: 'vgc', generation: '9', createdAt: '2026-12-01' });
    assert.equal(invalid.status, 400);
    assert.match(invalid.text, /Team name must be at least 2 characters/);

    const xssPayload = '<script>alert(1)</script>';
    const created = await request(app)
      .post('/teams')
      .type('form')
      .send({
        name: xssPayload,
        format: 'singles',
        generation: '9',
        isPublic: 'true',
        createdAt: '2026-12-10',
      });
    assert.equal(created.status, 303);
    const location = created.headers.location;
    assert.match(location, /^\/teams\/.+\?msg=created$/);

    const details = await request(app).get(location);
    assert.equal(details.status, 200);
    assert.ok(!details.text.includes('<script>alert(1)</script>'));
    assert.ok(details.text.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));

    const conflict = await request(app)
      .post('/teams')
      .type('form')
      .send({
        name: xssPayload.toUpperCase(),
        format: 'singles',
        generation: '9',
        isPublic: 'true',
        createdAt: '2026-12-10',
      });
    assert.equal(conflict.status, 409);
    assert.match(conflict.text, /already exists/i);
  });
});