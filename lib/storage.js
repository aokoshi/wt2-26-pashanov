'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');

class StorageError extends Error {
  constructor(message, cause) {
    super(message);
    this.name = 'StorageError';
    this.cause = cause;
  }
}

// History in a JSON file: [{ id, input, result, createdAt }, ...] (oldest first on disk).
// Only fs/promises is used. Writes go through a promise queue, so two requests that arrive
// at the same time never read the same old file and overwrite each other's entry.
function createStorage(filePath) {
  let queue = Promise.resolve();

  async function readAll() {
    let text;
    try {
      text = await fs.readFile(filePath, 'utf8');
    } catch (err) {
      if (err.code === 'ENOENT') return []; // missing file = empty history
      throw new StorageError('Cannot read the history file', err);
    }
    try {
      const data = JSON.parse(text);
      if (!Array.isArray(data)) throw new Error('history file is not an array');
      return data;
    } catch (err) {
      throw new StorageError('The history file is corrupted', err);
    }
  }

  async function writeAll(entries) {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    // Write to a temporary file first and rename it: a crash cannot leave half a file.
    const temp = `${filePath}.${process.pid}.tmp`;
    await fs.writeFile(temp, JSON.stringify(entries, null, 2) + '\n', 'utf8');
    await fs.rename(temp, filePath);
  }

  // Adds a task to the end of the queue. A failed task must not block the next ones.
  function enqueue(task) {
    const result = queue.then(task);
    queue = result.catch(() => {});
    return result;
  }

  return {
    // Appends one entry and returns it.
    append(entry) {
      return enqueue(async () => {
        const entries = await readAll();
        entries.push(entry);
        await writeAll(entries);
        return entry;
      });
    },

    // Newest first. limit is optional (no limit = everything).
    async list(limit) {
      await queue; // wait for writes that are already queued
      const entries = await readAll();
      const newestFirst = entries.slice().reverse();
      return limit === undefined ? newestFirst : newestFirst.slice(0, limit);
    },

    clear() {
      return enqueue(() => writeAll([]));
    },
  };
}

module.exports = { createStorage, StorageError };
