import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import express from 'express';
import { renderToStaticMarkup } from 'react-dom/server';
import { createApp } from './server/app.js';
import {
  compileClientJs,
  compileTailwindCss,
  printServerUrls,
} from './scripts/bundler.mjs';

function parseCliPort(argv) {
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--port' && argv[i + 1]) {
      return Number(argv[i + 1]);
    }
    if (arg.startsWith('--port=')) {
      return Number(arg.slice('--port='.length));
    }
  }
  return null;
}

function DevErrorOverlay({ title, message }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>{title}</title>
      </head>
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          backgroundColor: '#FAF9F6',
          color: '#1C1917',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
        }}
      >
        <main
          style={{
            maxWidth: '720px',
            width: '100%',
            backgroundColor: '#FFFFFF',
            border: '1px solid #E7E5E0',
            borderRadius: '16px',
            padding: '24px',
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: '12px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: '#B91C1C',
            }}
          >
            LeadFlow devserver.jsx
          </p>
          <h1 style={{ margin: '8px 0 12px', fontSize: '20px' }}>{title}</h1>
          <pre
            style={{
              margin: 0,
              padding: '14px',
              backgroundColor: '#FAF9F6',
              border: '1px solid #E7E5E0',
              borderRadius: '10px',
              overflowX: 'auto',
              fontSize: '13px',
              lineHeight: 1.5,
              whiteSpace: 'pre-wrap',
            }}
          >
            {message}
          </pre>
        </main>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                const es = new EventSource('/__dev/events');
                es.addEventListener('reload', function () { window.location.reload(); });
              })();
            `,
          }}
        />
      </body>
    </html>
  );
}

const LIVE_RELOAD_SNIPPET = `
<script>
  (function () {
    if (!window.EventSource) return;
    const es = new EventSource('/__dev/events');
    es.addEventListener('reload', function () {
      window.location.reload();
    });
  })();
</script>
</body>`;

const port =
  parseCliPort(process.argv.slice(2)) ||
  Number(process.env.DEV_PORT || process.env.VITE_PORT || process.env.PORT || 5173);
const host = process.env.HOST;
const dbPath = process.env.DB_PATH || path.resolve('data/leadflow.db');

const sseClients = new Set();
let jsCache = null;
let cssCache = null;
let jsBuildPromise = null;
let cssBuildPromise = null;
let lastBuildError = null;

async function getJsBundle() {
  if (jsCache !== null) return jsCache;
  if (!jsBuildPromise) {
    jsBuildPromise = compileClientJs({ mode: 'development' })
      .then((code) => {
        jsCache = code;
        lastBuildError = null;
        return code;
      })
      .catch((err) => {
        lastBuildError = err;
        throw err;
      })
      .finally(() => {
        jsBuildPromise = null;
      });
  }
  return jsBuildPromise;
}

async function getCssBundle() {
  if (cssCache !== null) return cssCache;
  if (!cssBuildPromise) {
    cssBuildPromise = compileTailwindCss({ mode: 'development' })
      .then((code) => {
        cssCache = code;
        lastBuildError = null;
        return code;
      })
      .catch((err) => {
        lastBuildError = err;
        throw err;
      })
      .finally(() => {
        cssBuildPromise = null;
      });
  }
  return cssBuildPromise;
}

function broadcastReload() {
  for (const res of sseClients) {
    try {
      res.write('event: reload\ndata: {}\n\n');
    } catch {
      sseClients.delete(res);
    }
  }
}

function attachDevFrontend(app) {
  app.get('/__dev/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write('retry: 1000\n\n');
    sseClients.add(res);
    req.on('close', () => {
      sseClients.delete(res);
    });
  });

  app.get('/assets/app.js', async (_req, res) => {
    try {
      const code = await getJsBundle();
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(code);
    } catch (err) {
      res
        .status(500)
        .type('application/javascript')
        .send(`console.error(${JSON.stringify(err.stack || err.message)});`);
    }
  });

  app.get('/assets/app.css', async (_req, res) => {
    try {
      const css = await getCssBundle();
      res.setHeader('Content-Type', 'text/css; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(css);
    } catch (err) {
      res.status(500).type('text/css').send(`/* ${err.message} */`);
    }
  });

  const publicDir = path.resolve('public');
  if (fs.existsSync(publicDir)) {
    app.use(express.static(publicDir));
  }

  app.use(async (req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/')) {
      return next();
    }

    try {
      await Promise.all([getJsBundle(), getCssBundle()]);
      const template = fs.readFileSync(path.resolve('index.html'), 'utf8');
      const html = template.replace('</body>', LIVE_RELOAD_SNIPPET);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      return res.send(html);
    } catch (err) {
      const errorDetail = err?.stack || err?.message || String(lastBuildError || 'Build failed');
      const html =
        '<!doctype html>' +
        renderToStaticMarkup(
          <DevErrorOverlay title="Client build error" message={errorDetail} />
        );
      return res.status(500).type('text/html').send(html);
    }
  });
}

// Warm up client JS and Tailwind CSS before listening so the first browser load is instant
await Promise.all([getJsBundle(), getCssBundle()]).catch((err) => {
  console.error('Initial client compile error:', err.message);
});

const app = createApp({
  dbPath,
  staticDir: null,
  setupFrontend: attachDevFrontend,
});

// Watch frontend files (src/, public/, index.html) for live reload
const watchers = [];
let reloadTimer = null;

function scheduleRebuild(kind) {
  if (kind === 'all' || kind === 'js') jsCache = null;
  if (kind === 'all' || kind === 'css') cssCache = null;
  clearTimeout(reloadTimer);
  reloadTimer = setTimeout(async () => {
    try {
      await Promise.all([getJsBundle(), getCssBundle()]);
    } catch {
      // Error will be shown cleanly on next browser render
    }
    broadcastReload();
  }, 60);
}

for (const dir of ['src', 'public']) {
  const fullPath = path.resolve(dir);
  if (fs.existsSync(fullPath)) {
    watchers.push(
      fs.watch(fullPath, { recursive: true }, (_eventType, filename) => {
        if (!filename) {
          scheduleRebuild('all');
          return;
        }
        if (filename.endsWith('.css')) {
          scheduleRebuild('css');
        } else {
          scheduleRebuild('all');
        }
      })
    );
  }
}

const indexPath = path.resolve('index.html');
if (fs.existsSync(indexPath)) {
  watchers.push(
    fs.watch(indexPath, () => {
      scheduleRebuild('css');
    })
  );
}

function onListening() {
  printServerUrls(
    'LeadFlow devserver.jsx running (React + Tailwind, no Vite)',
    port,
    host
  );
}

const server = host ? app.listen(port, host, onListening) : app.listen(port, onListening);

function shutdown() {
  clearTimeout(reloadTimer);
  for (const w of watchers) {
    try {
      w.close();
    } catch {
      // ignore
    }
  }
  for (const res of sseClients) {
    try {
      res.end();
    } catch {
      // ignore
    }
  }
  server.close(() => {
    app.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
