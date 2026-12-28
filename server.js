require('dotenv').config();
const app = require('./app');
const pool = require('./db/pool');

const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
let closing = false;
function shutdown() {
  if (closing) return;
  closing = true;
  server.close(async () => {
    try { await pool.end(); }
    catch (err) { console.error(err.message); process.exitCode = 1; }
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
