'use strict';

// HTML rendering with plain string templates. Everything that comes from the user
// or from the history file is escaped with escapeHtml (protects against XSS).

const fs = require('node:fs/promises');
const path = require('node:path');
const config = require('./config');
const { INTEGER_FIELDS, YES_NO_FIELDS } = require('./validate');
const { TYPES } = require('./types');

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const DEFAULTS = {
  level: '50', power: '80', attack: '100', defense: '100',
  moveType: 'normal', defenderType1: 'normal', defenderType2: '', stab: 'no', crit: 'no',
};

function header() {
  return `<header class="site-header">
    <a class="brand" href="/"><span class="lens"></span><span class="led red"></span><span class="led yellow"></span><span class="led green"></span> Pokédex damage calculator</a>
    <nav><a href="/">Calculator</a> <a href="/about">About</a> <a href="/api/history">History (JSON)</a></nav>
  </header>`;
}

function footer() {
  return `<footer class="site-footer">
    <p>${escapeHtml(config.STUDENT_NAME)} · Student ID ${escapeHtml(config.STUDENT_ID)} · WT2 (B) 1208 · Assignment 1</p>
  </footer>`;
}

function layout(title, body) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@500;700&display=swap">
  <link rel="stylesheet" href="/style.css">
</head>
<body>
  ${header()}
  <main>
${body}
  </main>
  ${footer()}
</body>
</html>
`;
}

function options(selectedValue, items) {
  return items
    .map(([value, label]) => {
      const selected = String(value) === String(selectedValue) ? ' selected' : '';
      return `<option value="${escapeHtml(value)}"${selected}>${escapeHtml(label)}</option>`;
    })
    .join('\n          ');
}

function errorSummary(errors) {
  const entries = Object.entries(errors || {});
  if (entries.length === 0) return '';
  const items = entries
    .map(([field, message]) => `<li><a href="#${escapeHtml(field)}">${escapeHtml(message)}</a></li>`)
    .join('');
  return `<div class="error-summary" role="alert">
      <h2>Please fix ${entries.length} ${entries.length === 1 ? 'error' : 'errors'}</h2>
      <ul>${items}</ul>
    </div>`;
}

function fieldError(name, errors) {
  const message = errors && errors[name];
  return message
    ? `<span class="field-error" id="${name}-error">${escapeHtml(message)}</span>`
    : '';
}

// Fills {{token}} placeholders in a template. Values are already HTML-safe.
function fill(template, map) {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => (key in map ? map[key] : match));
}

// The form page. `raw` holds the entered strings, so a 400 page keeps the user's values.
async function renderForm({ raw = DEFAULTS, errors = {} } = {}) {
  const template = await fs.readFile(path.join(config.PUBLIC_DIR, 'index.html'), 'utf8');
  const map = { header: header(), footer: footer(), errorSummary: errorSummary(errors) };
  const types = TYPES.map((t) => [t, t]);
  map.moveTypeOptions = options(raw.moveType ?? '', types);
  map.defenderType1Options = options(raw.defenderType1 ?? '', types);
  map.defenderType2Options = options(raw.defenderType2 ?? '', [['', 'none'], ...types]);
  for (const { name } of YES_NO_FIELDS) {
    map[`${name}Options`] = options(raw[name] ?? '', [['no', 'No'], ['yes', 'Yes (×1.5)']]);
  }
  for (const field of INTEGER_FIELDS) {
    map[field.name] = escapeHtml(raw[field.name] ?? '');
  }
  for (const name of [...Object.keys(DEFAULTS), 'defenderLevel']) {
    map[`${name}Error`] = fieldError(name, errors);
    map[`${name}Invalid`] = errors[name] ? ` aria-invalid="true" aria-describedby="${name}-error"` : '';
  }
  for (const name of ['attackerName', 'defenderName', 'moveName']) {
    map[name] = escapeHtml(raw[name] ?? '');
  }
  map.defenderLevel = escapeHtml(raw.defenderLevel ?? '50');
  return fill(template, map);
}

const CATEGORY_MARK = {
  immune: '○',
  'not-very-effective': '▼',
  neutral: '●',
  'super-effective': '▲',
};

function badge(result) {
  return `<span class="badge badge-${escapeHtml(result.color)}">${CATEGORY_MARK[result.category] || ''} ${escapeHtml(result.label)}</span>`;
}

function yesNo(value) {
  return value ? 'yes' : 'no';
}

function renderHistoryTable(entries) {
  if (entries.length === 0) return '<p>No calculations yet.</p>';
  const rows = entries
    .map((e) => {
      const i = e.input || {};
      const r = e.result || {};
      return `<tr>
        <td>${escapeHtml(e.createdAt ?? '')}</td>
        <td>${i.attackerName && i.defenderName ? `${escapeHtml(i.attackerName)} vs ${escapeHtml(i.defenderName)}<br>` : ''}L${escapeHtml(i.level)} · power ${escapeHtml(i.power)} · ${escapeHtml(i.attack)}/${escapeHtml(i.defense)} · ${escapeHtml(i.moveType)}</td>
        <td>${escapeHtml(r.minDamage)}–${escapeHtml(r.maxDamage)}</td>
        <td>${badge({ color: r.color || 'grey', category: r.category, label: r.label || '' })}</td>
      </tr>`;
    })
    .join('');
  return `<div class="table-wrap"><table>
      <thead><tr><th>Time (UTC)</th><th>Input</th><th>Damage</th><th>Effectiveness</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>`;
}

function renderResult(entry, lastTen, sprites = []) {
  const { input, result } = entry;
  const picture = (url) => (url ? `<img src="${escapeHtml(url)}" alt="">` : '');
  const story = input.attackerName && input.defenderName
    ? `<div class="versus">${picture(sprites[0])}<p>${escapeHtml(input.attackerName)} used ${escapeHtml(input.moveName || 'a move')} on ${escapeHtml(input.defenderName)}</p>${picture(sprites[1])}</div>`
    : '';
  const body = `    <h1>Result</h1>
    <section class="card result-card">
      ${story}
      <p class="verdict">${badge(result)}</p>
      <dl class="stats">
        <dt>Type multiplier</dt><dd>×${escapeHtml(result.typeMultiplier)}</dd>
        <dt>Base damage</dt><dd>${escapeHtml(result.baseDamage)}</dd>
        <dt>Damage range</dt><dd>${escapeHtml(result.minDamage)} – ${escapeHtml(result.maxDamage)}</dd>
      </dl>
    </section>
    <section class="card">
      <h2>Your input</h2>
      <dl class="stats">
        <dt>Level</dt><dd>${escapeHtml(input.level)}</dd>
        ${input.defenderLevel ? `<dt>Defender level</dt><dd>${escapeHtml(input.defenderLevel)}</dd>` : ''}
        <dt>Attack stat</dt><dd>${escapeHtml(input.attack)}</dd>
        <dt>Defense stat</dt><dd>${escapeHtml(input.defense)}</dd>
        <dt>Move power</dt><dd>${escapeHtml(input.power)}</dd>
        <dt>Move type</dt><dd>${escapeHtml(input.moveType)}</dd>
        <dt>Defender types</dt><dd>${escapeHtml([input.defenderType1, input.defenderType2].filter(Boolean).join(', '))}</dd>
        <dt>STAB</dt><dd>${yesNo(input.stab)}</dd>
        <dt>Critical hit</dt><dd>${yesNo(input.crit)}</dd>
      </dl>
    </section>
    <p><a class="button" href="/">Calculate again</a></p>
    <section>
      <h2>Last 10 calculations</h2>
      ${renderHistoryTable(lastTen)}
    </section>`;
  return layout('Result · Pokémon Damage Calculator', body);
}

function renderAbout() {
  const body = `    <h1>About</h1>
    <section class="card">
      <dl class="stats">
        <dt>Name</dt><dd>${escapeHtml(config.STUDENT_NAME)}</dd>
        <dt>Student ID</dt><dd>${escapeHtml(config.STUDENT_ID)}</dd>
        <dt>Variant</dt><dd>${escapeHtml(config.VARIANT)}</dd>
        <dt>Domain</dt><dd>${escapeHtml(config.DOMAIN)}</dd>
        <dt>Course</dt><dd>Web Technologies 2 (Back End), WT (B) 1208</dd>
      </dl>
    </section>`;
  return layout('About · Pokémon Damage Calculator', body);
}

function renderErrorPage(status, title, message) {
  const body = `    <h1>${escapeHtml(status)} ${escapeHtml(title)}</h1>
    <p>${escapeHtml(message)}</p>
    <p><a class="button" href="/">Back to the calculator</a></p>`;
  return layout(`${status} ${title}`, body);
}

module.exports = {
  escapeHtml,
  renderForm,
  renderResult,
  renderAbout,
  renderErrorPage,
  DEFAULTS,
};
