'use strict';

// Small helpers around the built-in http module. No third-party packages.

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

const BASE_HEADERS = { 'X-Content-Type-Options': 'nosniff' };

function send(res, status, contentType, body, extraHeaders = {}) {
  // Guard against "ERR_HTTP_HEADERS_SENT": never answer one request twice.
  if (res.headersSent || res.writableEnded) return;
  const payload = Buffer.from(body, 'utf8');
  res.writeHead(status, {
    ...BASE_HEADERS,
    'Content-Type': contentType,
    'Content-Length': payload.length,
    ...extraHeaders,
  });
  res.end(payload);
}

function sendHtml(res, status, html, extraHeaders) {
  send(res, status, 'text/html; charset=utf-8', html, extraHeaders);
}

function sendJson(res, status, data, extraHeaders) {
  send(res, status, 'application/json; charset=utf-8', JSON.stringify(data), extraHeaders);
}

function sendCss(res, status, css) {
  send(res, status, 'text/css; charset=utf-8', css);
}

function sendJs(res, status, js) {
  send(res, status, 'text/javascript; charset=utf-8', js);
}

function sendCsv(res, status, csv, filename) {
  send(res, status, 'text/csv; charset=utf-8', csv, {
    'Content-Disposition': `attachment; filename="${filename}"`,
  });
}

function sendEmpty(res, status, extraHeaders = {}) {
  if (res.headersSent || res.writableEnded) return;
  res.writeHead(status, { ...BASE_HEADERS, ...extraHeaders });
  res.end();
}

// Reads the request body as a stream and counts the bytes while reading.
// If the body is larger than maxBytes, reading stops and the promise rejects with 413.
function readBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const declared = Number(req.headers['content-length']);
    if (Number.isFinite(declared) && declared > maxBytes) {
      reject(new HttpError(413, 'Request body is too large'));
      return;
    }

    const chunks = [];
    let received = 0;
    let finished = false;

    function cleanup() {
      req.removeListener('data', onData);
      req.removeListener('end', onEnd);
      req.removeListener('error', onError);
    }
    function onData(chunk) {
      received += chunk.length;
      if (received > maxBytes) {
        finished = true;
        cleanup();
        req.pause(); // stop reading, the rest of the body is ignored
        reject(new HttpError(413, 'Request body is too large'));
        return;
      }
      chunks.push(chunk);
    }
    function onEnd() {
      if (finished) return;
      finished = true;
      cleanup();
      resolve(Buffer.concat(chunks).toString('utf8'));
    }
    function onError(err) {
      if (finished) return;
      finished = true;
      cleanup();
      reject(err);
    }

    req.on('data', onData);
    req.on('end', onEnd);
    req.on('error', onError);
  });
}

// Query string -> plain object with the first value of every key.
function parseQuery(url) {
  const query = {};
  for (const [key, value] of url.searchParams) {
    if (!(key in query)) query[key] = value;
  }
  return query;
}

// URL-encoded body -> plain object (first value of every key).
function parseForm(text) {
  const query = {};
  for (const [key, value] of new URLSearchParams(text)) {
    if (!(key in query)) query[key] = value;
  }
  return query;
}

module.exports = {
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
};
