import path from 'node:path';
import process from 'node:process';
import { printServerUrls } from '../scripts/bundler.mjs';
import { createApp } from './app.js';

const port = Number(process.env.PORT || process.env.API_PORT || 3001);
const host = process.env.HOST;
const dbPath = process.env.DB_PATH || path.resolve('data/leadflow.db');
const staticDir = path.resolve('dist');

const app = createApp({ dbPath, staticDir });

function onListening() {
  printServerUrls('LeadFlow server running', port, host);
}

const server = host ? app.listen(port, host, onListening) : app.listen(port, onListening);

function shutdown() {
  server.close(() => {
    app.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
