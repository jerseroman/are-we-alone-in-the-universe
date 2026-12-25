#!/usr/bin/env node

import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HOST = '127.0.0.1';
const DEFAULT_PORT = 8765;
const toolsDirectory = path.dirname(fileURLToPath(import.meta.url));
const siteRoot = path.resolve(toolsDirectory, '..');

const MIME_TYPES = Object.freeze({
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.htm': 'text/html; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp'
});

function readOption(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : null;
}

function resolvePort() {
  const raw = readOption('--port');
  const port = raw === null ? DEFAULT_PORT : Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Neveljavna vrata: ${raw}`);
  }
  return port;
}

function resolveRequestedFile(requestUrl) {
  const url = new URL(requestUrl || '/', `http://${HOST}`);
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    return null;
  }

  const relativePath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const candidate = path.resolve(siteRoot, relativePath);
  const relativeToRoot = path.relative(siteRoot, candidate);
  if (relativeToRoot.startsWith('..') || path.isAbsolute(relativeToRoot)) return null;
  return candidate;
}

function sendText(response, statusCode, message) {
  response.writeHead(statusCode, {
    'Cache-Control': 'no-store',
    'Content-Type': 'text/plain; charset=utf-8',
    'X-Content-Type-Options': 'nosniff'
  });
  response.end(message);
}

async function serve(request, response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    sendText(response, 405, 'Method Not Allowed');
    return;
  }

  const requestedFile = resolveRequestedFile(request.url);
  if (!requestedFile) {
    sendText(response, 400, 'Bad Request');
    return;
  }

  try {
    const fileInfo = await stat(requestedFile);
    if (!fileInfo.isFile()) {
      sendText(response, 404, 'Not Found');
      return;
    }

    response.writeHead(200, {
      'Cache-Control': 'no-store',
      'Content-Length': fileInfo.size,
      'Content-Type': MIME_TYPES[path.extname(requestedFile).toLowerCase()] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff'
    });

    if (request.method === 'HEAD') {
      response.end();
      return;
    }

    const stream = createReadStream(requestedFile);
    stream.on('error', () => {
      if (!response.headersSent) sendText(response, 500, 'Internal Server Error');
      else response.destroy();
    });
    stream.pipe(response);
  } catch (error) {
    if (error && error.code === 'ENOENT') sendText(response, 404, 'Not Found');
    else sendText(response, 500, 'Internal Server Error');
  }
}

function openDefaultBrowser(url) {
  if (process.argv.includes('--no-open')) return;
  const opener = spawn('cmd.exe', ['/d', '/s', '/c', `start "" "${url}"`], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true
  });
  opener.unref();
}

let port;
try {
  port = resolvePort();
} catch (error) {
  process.stderr.write(`NAPAKA: ${error.message}\n`);
  process.exit(1);
}

const server = http.createServer((request, response) => {
  serve(request, response).catch(() => sendText(response, 500, 'Internal Server Error'));
});

server.on('error', error => {
  if (error.code === 'EADDRINUSE') {
    process.stderr.write(`NAPAKA: Vrata ${port} so ze v uporabi.\n`);
  } else {
    process.stderr.write(`NAPAKA: ${error.message}\n`);
  }
  process.exitCode = 1;
});

server.listen(port, HOST, () => {
  const url = `http://${HOST}:${port}/`;
  process.stdout.write(`Kalkulator deluje na ${url}\n`);
  process.stdout.write('Za ustavitev pritisnite Ctrl+C.\n');
  openDefaultBrowser(url);
});

function stopServer() {
  server.close(() => process.exit(0));
}

process.on('SIGINT', stopServer);
process.on('SIGTERM', stopServer);
