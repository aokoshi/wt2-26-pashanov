'use strict';
// Pokedex picker: fills the calculator form from the server's PokeAPI endpoints.
const $ = (id) => document.getElementById(id);
const status = (text) => { $('dex-status').textContent = text; };
const slug = (el) => el.value.trim().toLowerCase().replace(/\s+/g, '-');

async function api(path, params = {}) {
  const res = await fetch(`${path}?${new URLSearchParams(params)}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.message);
  return data;
}

function fillList(id, names) {
  $(id).replaceChildren(...names.map((n) => new Option(n)));
}

let previewRequest = 0;
async function preview() {
  const id = ++previewRequest;
  const [moveType, defenderType1, defenderType2] = ['moveType', 'defenderType1', 'defenderType2'].map((n) => $(n).value);
  try {
    const { multiplier, category } = await api('/api/effectiveness', { moveType, defenderType1, defenderType2 });
    if (id !== previewRequest) return;
    const upper = (name) => slug($(name)).toUpperCase();
    const used = upper('attackerName') && upper('moveName') ? `${upper('attackerName')} used ${upper('moveName')}! ` : '';
    const messages = {
      'super-effective': "It's super effective!",
      'not-very-effective': "It's not very effective…",
      immune: `It doesn't affect ${upper('defenderName') || 'the foe'}…`,
      neutral: 'A normal hit.',
    };
    $('preview-text').textContent = used + messages[category];
    $('preview-multiplier').textContent = `×${multiplier}`;
  } catch (err) {
    if (id !== previewRequest) return;
    $('preview-text').textContent = err.message;
    $('preview-multiplier').textContent = '';
  }
}

// A newly chosen defender brings its own types into the form.
async function pick(side) {
  const p = await show(side);
  if (side === 'defender' && p) {
    $('defenderType1').value = p.types[0];
    $('defenderType2').value = p.types[1] || '';
  }
}

async function show(side) {
  const input = $(`${side}Name`);
  const card = $(`${side}-card`);
  card.replaceChildren();
  if (side === 'attacker') fillList('moves', []);
  if (!input.value) return;
  const wanted = slug(input);
  try {
    const p = await api('/api/pokemon-info', { name: wanted });
    if (slug(input) !== wanted) return; // the user already chose another one
    const img = new Image();
    img.src = p.sprite || '';
    img.alt = p.name;
    const types = p.types.map((t) => Object.assign(document.createElement('span'), { className: `type type-${t}`, textContent: t }));
    const stats = document.createElement('p');
    stats.textContent = `HP ${p.stats.hp} / Atk ${p.stats.attack} / Def ${p.stats.defense} / SpA ${p.stats['special-attack']} / SpD ${p.stats['special-defense']}`;
    card.append(...(p.sprite ? [img] : []), ...types, stats);
    if (side === 'attacker') fillList('moves', p.moves);
    status('');
    return p;
  } catch (err) {
    status(err.message);
  }
}

let request = 0;
async function apply() {
  const id = ++request;
  const [attacker, defender, move] = ['attackerName', 'defenderName', 'moveName'].map((n) => slug($(n)));
  if (!attacker || !defender || !move) return;
  status('Scanning…');
  try {
    const m = await api('/api/matchup', { attacker, defender, move, level: $('level').value, defenderLevel: $('defenderLevel').value || $('level').value });
    if (id !== request) return;
    for (const key of ['attack', 'defense', 'power', 'stab', 'moveType', 'defenderType1', 'defenderType2']) $(key).value = m[key];
    preview();
    status(`${m.moveType} ${m.damageClass} move. Stats filled in, press Calculate.`);
  } catch (err) {
    if (id === request) status(err.message);
  }
}

for (const side of ['attacker', 'defender']) {
  $(`${side}Name`).addEventListener('change', async () => {
    if (side === 'attacker') $('moveName').value = '';
    await pick(side);
    preview();
    apply();
  });
  show(side);
}
$('moveName').addEventListener('change', apply);
for (const id of ['moveType', 'defenderType1', 'defenderType2']) $(id).addEventListener('change', preview);
preview();
$('level').addEventListener('change', apply);
$('defenderLevel').addEventListener('change', apply);
$('swap').addEventListener('click', async () => {
  const a = $('attackerName');
  const d = $('defenderName');
  [a.value, d.value] = [d.value, a.value];
  [$('level').value, $('defenderLevel').value] = [$('defenderLevel').value, $('level').value];
  $('moveName').value = '';
  status('Swapped. Choose a move.');
  await Promise.all([pick('attacker'), pick('defender')]);
  preview();
});
api('/api/pokemon').then((names) => fillList('pokemon', names)).catch((err) => status(err.message));
