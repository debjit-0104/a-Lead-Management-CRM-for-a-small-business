import fs from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import { transformSync } from 'rolldown/experimental';

registerHooks({
  load(url, context, nextLoad) {
    if (url.startsWith('file:') && url.endsWith('.jsx') && !url.includes('/node_modules/')) {
      const filename = fileURLToPath(url);
      const source = fs.readFileSync(filename, 'utf8');
      const result = transformSync(filename, source, {
        lang: 'jsx',
        jsx: { runtime: 'automatic' },
      });
      return {
        format: 'module',
        shortCircuit: true,
        source: result.code,
      };
    }
    return nextLoad(url, context);
  },
});
