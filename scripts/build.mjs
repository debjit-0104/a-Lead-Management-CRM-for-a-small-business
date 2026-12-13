import path from 'node:path';
import { buildClientAssets } from './bundler.mjs';

const result = await buildClientAssets({
  outDir: path.resolve('dist'),
  mode: 'production',
});

console.log(
  `Built dist/assets/app.js (${(result.jsBytes / 1024).toFixed(1)} kB) and dist/assets/app.css (${(result.cssBytes / 1024).toFixed(1)} kB) in ${result.durationMs}ms`
);
