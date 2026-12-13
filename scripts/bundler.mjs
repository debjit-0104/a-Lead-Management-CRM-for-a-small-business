import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { rolldown } from 'rolldown';
import { compile, optimize } from '@tailwindcss/node';
import { Scanner } from '@tailwindcss/oxide';

export function getNetworkIPv4Addresses() {
  const interfaces = os.networkInterfaces();
  const ips = [];
  for (const [name, entries] of Object.entries(interfaces)) {
    for (const entry of entries || []) {
      if (entry.family === 'IPv4' && !entry.internal) {
        ips.push({ name, address: entry.address });
      }
    }
  }
  return ips;
}

export function printServerUrls(label, port, host) {
  const isWildcard = !host || host === '0.0.0.0' || host === '::';
  const localHost = isWildcard ? 'localhost' : host;
  console.log(`${label}`);
  console.log(`  ➜  Local:   http://${localHost}:${port}/`);
  if (isWildcard) {
    for (const { name, address } of getNetworkIPv4Addresses()) {
      console.log(`  ➜  Network (${name}): http://${address}:${port}/`);
    }
  }
}

export async function compileClientJs({ mode = 'development' } = {}) {
  const isProd = mode === 'production';
  const bundle = await rolldown({
    input: path.resolve('src/main.jsx'),
    platform: 'browser',
    transform: {
      jsx: {
        runtime: 'automatic',
        development: !isProd,
      },
      define: {
        'process.env.NODE_ENV': JSON.stringify(isProd ? 'production' : 'development'),
      },
    },
    onLog(level, log, defaultHandler) {
      if (log.code === 'MODULE_LEVEL_DIRECTIVE') return;
      defaultHandler(level, log);
    },
    plugins: [
      {
        name: 'ignore-css-imports',
        load(id) {
          if (id.endsWith('.css')) {
            return { code: '', moduleType: 'js' };
          }
          return null;
        },
      },
    ],
  });

  try {
    const { output } = await bundle.generate({
      format: 'esm',
      sourcemap: isProd ? false : 'inline',
      minify: isProd,
    });
    return output[0].code;
  } finally {
    await bundle.close();
  }
}

export async function compileTailwindCss({ mode = 'development' } = {}) {
  const isProd = mode === 'production';
  const cssPath = path.resolve('src/index.css');
  const cssSource = fs.readFileSync(cssPath, 'utf8');

  const scanner = new Scanner({
    sources: [
      { base: path.resolve('src'), pattern: '**/*.{js,jsx}', negated: false },
      { base: path.resolve('.'), pattern: 'index.html', negated: false },
    ],
  });

  const candidates = scanner.scan();
  const compiled = await compile(cssSource, {
    base: path.dirname(cssPath),
    onDependency() {},
  });
  const rawCss = compiled.build(candidates);
  const optimized = optimize(rawCss, { minify: isProd });
  return optimized.code;
}

export async function buildClientAssets({ outDir = path.resolve('dist'), mode = 'production' } = {}) {
  const startedAt = Date.now();
  const assetsDir = path.join(outDir, 'assets');
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(assetsDir, { recursive: true });

  const [jsCode, cssCode] = await Promise.all([
    compileClientJs({ mode }),
    compileTailwindCss({ mode }),
  ]);

  fs.writeFileSync(path.join(assetsDir, 'app.js'), jsCode, 'utf8');
  fs.writeFileSync(path.join(assetsDir, 'app.css'), cssCode, 'utf8');

  const publicDir = path.resolve('public');
  if (fs.existsSync(publicDir)) {
    fs.cpSync(publicDir, outDir, { recursive: true });
  }

  const indexHtml = fs.readFileSync(path.resolve('index.html'), 'utf8');
  fs.writeFileSync(path.join(outDir, 'index.html'), indexHtml, 'utf8');

  return {
    jsBytes: Buffer.byteLength(jsCode, 'utf8'),
    cssBytes: Buffer.byteLength(cssCode, 'utf8'),
    durationMs: Date.now() - startedAt,
  };
}
