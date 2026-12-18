// Build the web showroom bundle from scripts/viewer_src/main.js.
const fs = require('fs');
const path = require('path');
const esbuild = require('esbuild');

const ROOT = path.resolve(__dirname, '..');
const entry = path.join(ROOT, 'scripts', 'viewer_src', 'main.js');
const outfile = path.join(ROOT, 'mascot', 'exports', 'web', 'viewer.js');

esbuild.buildSync({
  entryPoints: [entry],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2020',
  outfile,
  logLevel: 'warning',
});

const size = fs.statSync(outfile).size;
console.log(`viewer built: ${path.relative(ROOT, outfile)} (${(size / 1024).toFixed(0)} Ko)`);
