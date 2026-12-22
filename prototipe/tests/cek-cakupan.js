/* Cek cakupan: setiap cabang keputusan di flowchart-revisi-observasi.mmd harus dilalui tes core atau uji UI.
   Jalankan: node tests/cek-cakupan.js (setelah core.test.js dan ui-walk menghasilkan trace-*.json). */
'use strict';
const fs = require('fs');
const path = require('path');
const mmd = fs.readFileSync(path.join(__dirname, '..', '..', 'flowchart-revisi-observasi.mmd'), 'utf8');
const diamonds = new Set([...mmd.matchAll(/([A-Z0-9_]+)\{"/g)].map((m) => m[1]));
const branches = new Set();
for (const line of mmd.split('\n')) {
  if (line.trim().startsWith('%%')) continue;
  for (const m of line.matchAll(/([A-Z0-9_]+)(?:\{[^}]*\}|\[[^\]]*\]|\(\[[^\]]*\]\))?\s*-->\|"([^"]+)"\|/g)) if (diamonds.has(m[1])) branches.add(m[1] + '|' + m[2]);
}
const read = (f) => (fs.existsSync(path.join(__dirname, f)) ? JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8')) : []);
const core = new Set(read('trace-core.json')), ui = new Set(read('trace-ui.json'));
const missing = [...branches].filter((b) => !core.has(b) && !ui.has(b));
const unknown = [...new Set([...core, ...ui])].filter((t) => !branches.has(t));
console.log('Cabang flowchart: ' + branches.size + ' | lewat tes core: ' + [...branches].filter((b) => core.has(b)).length + ' | lewat uji UI: ' + [...branches].filter((b) => ui.has(b)).length + ' | belum: ' + missing.length);
missing.forEach((m) => console.log('  BELUM ' + m));
unknown.forEach((u) => console.log('  TAK DIKENAL ' + u));
process.exitCode = missing.length || unknown.length ? 1 : 0;
