const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

function getTeamsFile() {
  return process.env.TEAMS_FILE || path.join(__dirname, '..', 'data', 'teams.json');
}

let writeQueue = Promise.resolve();

function enqueueWrite(task) {
  const next = writeQueue.then(task, task);
  writeQueue = next.catch(() => {});
  return next;
}

async function readTeamsFile() {
  const filePath = getTeamsFile();
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error('Teams storage is corrupted (expected JSON array)');
    }
    return parsed;
  } catch (err) {
    if (err.code === 'ENOENT') {
      return [];
    }
    throw err;
  }
}

async function writeTeamsFile(teams) {
  const filePath = getTeamsFile();
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tempPath = `${filePath}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(teams, null, 2), 'utf8');
  await fs.rename(tempPath, filePath);
}

async function findAll() {
  return readTeamsFile();
}

async function findById(id) {
  const teams = await readTeamsFile();
  return teams.find((team) => team.id === id) || null;
}

function create(data) {
  return enqueueWrite(async () => {
    const teams = await readTeamsFile();
    const record = {
      id: crypto.randomUUID(),
      name: data.name,
      format: data.format,
      generation: data.generation,
      description: data.description || '',
      isPublic: Boolean(data.isPublic),
      createdAt: data.createdAt,
      updatedAt: new Date().toISOString(),
    };
    teams.push(record);
    await writeTeamsFile(teams);
    return record;
  });
}

function update(id, data) {
  return enqueueWrite(async () => {
    const teams = await readTeamsFile();
    const index = teams.findIndex((team) => team.id === id);
    if (index === -1) {
      return null;
    }
    const updated = {
      ...teams[index],
      name: data.name,
      format: data.format,
      generation: data.generation,
      description: data.description || '',
      isPublic: Boolean(data.isPublic),
      createdAt: data.createdAt,
      id,
      updatedAt: new Date().toISOString(),
    };
    teams[index] = updated;
    await writeTeamsFile(teams);
    return updated;
  });
}

function remove(id) {
  return enqueueWrite(async () => {
    const teams = await readTeamsFile();
    const index = teams.findIndex((team) => team.id === id);
    if (index === -1) {
      return false;
    }
    teams.splice(index, 1);
    await writeTeamsFile(teams);
    return true;
  });
}

module.exports = {
  findAll,
  findById,
  create,
  update,
  remove,
};