'use strict';

const path = require('node:path');

// They appear in the footer of every page and on /about.
const STUDENT_NAME = process.env.STUDENT_NAME || 'Yelnur Pashanov';
const STUDENT_ID = process.env.STUDENT_ID || '250574';

module.exports = {
  STUDENT_NAME,
  STUDENT_ID,
  VARIANT: '26',
  DOMAIN: 'Pokemon Team Builder (battle damage calculator)',
  PORT: Number(process.env.PORT) || 3000,
  HISTORY_FILE: process.env.HISTORY_FILE || path.join(__dirname, '..', 'data', 'history.json'),
  CACHE_DIR: path.join(__dirname, '..', 'data', 'pokeapi-cache'),
  PUBLIC_DIR: path.join(__dirname, '..', 'public'),
  MAX_BODY_BYTES: 10 * 1024, // 10 KB
};
