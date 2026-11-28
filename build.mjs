// Genera index.html: un único archivo con todo adentro (app, estilos y worker).
// Sirve igual con doble clic, en GitHub Pages o como artefacto. Uso: npm ci && npm run build
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const common = { bundle: true, format: 'iife', target: 'es2020', minify: true, write: false, legalComments: 'none' };

const worker = await build({ ...common, entryPoints: ['src/worker/dump-worker.js'] });
const workerSrc = worker.outputFiles[0].text;

const app = await build({
  ...common,
  entryPoints: ['src/ui/main.js'],
  loader: { '.txt': 'text' },
  define: { __WORKER_SRC__: JSON.stringify(workerSrc) },
});
const js = app.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = readFileSync('src/styles.css', 'utf8');

writeFileSync('index.html', `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="dark">
<meta name="description" content="ZTE Lab: instrumento de JUMP LAB para documentar, analizar el log de arranque y verificar backups de la NAND del ZTE ZXHN H3601P. Solo observa; no escribe ni flashea.">
<title>ZTE Lab · ZXHN H3601P</title>
<style>
${css}</style>
</head>
<body>
<noscript><p style="padding:16px">ZTE Lab necesita JavaScript.</p></noscript>
<div id="root"></div>
<script>
${js}</script>
</body>
</html>
`);
console.log(`index.html listo · app ${(js.length / 1024).toFixed(1)} kB (worker ${(workerSrc.length / 1024).toFixed(1)} kB) · css ${(css.length / 1024).toFixed(1)} kB`);
