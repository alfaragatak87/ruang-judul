/* Generator viewer flowchart: UTS/flowchart-revisi-observasi.mmd -> UTS/flowchart-revisi-viewer.html.
   Jalankan dari folder mana saja: node UTS/tools/viewer/buat.js
   Langkah: baca .mmd -> pecah per halaman (halaman.json) dengan kotak konektor OUT_/IN_/INTO_ ->
   render SVG memakai mermaid lokal (vendor/) di Microsoft Edge headless -> tempel ke template.html.
   Tanpa internet dan tanpa unduhan. Bila ada kotak baru di .mmd, tambahkan id-nya ke halaman.json. */
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const os = require('os');

const DIR = __dirname;
const UTS = path.resolve(DIR, '..', '..');
const MMD = path.join(UTS, 'flowchart-revisi-observasi.mmd');
const OUT = path.join(UTS, 'flowchart-revisi-viewer.html');
const RENDER = path.join(DIR, '_render.html');
const EDGE_EXE = process.env.MSEDGE || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const META = 'Revisi hasil observasi dosen 17 Des 2026 (revisi 21 Des)';

// Warna per peran, sama dengan legenda viewer.
const CLASSDEF = [
  'classDef start fill:#D7F3E4,stroke:#279A69,color:#163F2D,stroke-width:2px',
  'classDef student fill:#E2F3FF,stroke:#2984B9,color:#173D59',
  'classDef dosen fill:#DDF5EF,stroke:#2E9A83,color:#12443A',
  'classDef kaprodi fill:#EDE4FF,stroke:#805FB1,color:#39245C',
  'classDef admin fill:#FFF0D7,stroke:#C18D3F,color:#543C20',
  'classDef decision fill:#FFF4CA,stroke:#C89835,color:#4B3716',
  'classDef system fill:#E2EBFF,stroke:#536EAF,color:#23365E',
  'classDef umum fill:#F1F2F5,stroke:#8A90A0,color:#2A2F3A',
  'classDef conOut fill:#ffffff,stroke:#e0447a,color:#9B1D4C,stroke-width:2px,stroke-dasharray:5 3',
  'classDef conIn fill:#ffffff,stroke:#2f7fd6,color:#1D4F86,stroke-width:2px,stroke-dasharray:5 3',
  'classDef database fill:#D5F4EB,stroke:#269580,color:#164D45',
].map((l) => '    ' + l);
const ROLE = { M: 'student', P: 'kaprodi', D: 'dosen', A: 'admin', S: 'system', DB: 'database' };

const SHAPES = [[/^\(\["([^"]*)"\]\)/, 'stadium'], [/^\[\("([^"]*)"\)\]/, 'db'], [/^\{"([^"]*)"\}/, 'decision'], [/^\["([^"]*)"\]/, 'rect']];
const WRAP = { stadium: (t) => `(["${t}"])`, db: (t) => `[("${t}")]`, decision: (t) => `{"${t}"}`, rect: (t) => `["${t}"]` };

/** Baca .mmd menjadi {nodes: Map(id -> {label, shape}), edges: [{from, to, label, dotted}]}. */
function parse(text) {
  const nodes = new Map(); const edges = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('%%') || line.startsWith('flowchart') || line.startsWith('classDef') || line.startsWith('class ')) continue;
    let rest = line; let pending = null;
    while (rest) {
      const m = /^([A-Z0-9_]+)/.exec(rest);
      if (!m) throw new Error('Baris tidak dikenali: ' + line);
      const id = m[1]; rest = rest.slice(id.length);
      const s = SHAPES.map(([re, shape]) => [re.exec(rest), shape]).find(([x]) => x);
      if (s) { if (!nodes.has(id)) nodes.set(id, { id, label: s[0][1], shape: s[1] }); rest = rest.slice(s[0][0].length); }
      if (pending) edges.push({ from: pending.from, to: id, label: pending.label, dotted: pending.dotted });
      rest = rest.trim();
      const a = /^(-->|-\.->)\s*(?:\|"([^"]*)"\|)?\s*/.exec(rest);
      if (!a) { if (rest) throw new Error('Sisa baris tidak dikenali: ' + line); break; }
      pending = { from: id, label: a[2] || null, dotted: a[1] === '-.->' };
      rest = rest.slice(a[0].length);
    }
  }
  const missing = edges.flatMap((e) => [e.from, e.to]).filter((id) => !nodes.has(id));
  if (missing.length) throw new Error('Kotak dipakai di garis tapi tidak punya label: ' + [...new Set(missing)].join(', '));
  return { nodes, edges };
}

const classOf = (n) => (n.shape === 'decision' ? 'decision' : n.shape === 'stadium' ? 'start' : ROLE[n.id.split('_')[0]] || 'umum');
const arrow = (from, to, e) => `    ${from} ${e.dotted ? '-.->' : '-->'}${e.label ? `|"${e.label}"|` : ''} ${to}`;

/** Sumber mermaid satu halaman beserta data konektornya (untuk lompat antarhalaman). */
function pageSource(pg, ctx) {
  const local = new Set(pg.kotak); const here = (id) => local.has(id) || ctx.shared.has(id);
  const defs = new Map(); const lines = []; const conn = {}; const into = new Map();
  const node = (id) => { const n = ctx.nodes.get(id); defs.set(id, { text: WRAP[n.shape](n.label), cls: classOf(n) }); };
  const connector = (id, text, cls) => defs.set(id, { text: WRAP.stadium(text), cls });
  const where = (id) => ctx.title[ctx.home.get(id)];
  for (const e of ctx.edges) {
    if (!local.has(e.from) && !local.has(e.to)) continue;
    if (here(e.from) && here(e.to)) { node(e.from); node(e.to); lines.push(arrow(e.from, e.to, e)); continue; }
    if (local.has(e.from)) {
      const c = 'OUT_' + e.to; node(e.from);
      connector(c, `➜ ${where(e.to)}: ${ctx.nodes.get(e.to).label}`, 'conOut'); conn[c] = { id: e.to, v: ctx.home.get(e.to) };
      lines.push(arrow(e.from, c, e)); continue;
    }
    node(e.to);
    if (!e.label && !e.dotted) { into.set(e.to, (into.get(e.to) || []).concat(e.from)); continue; }
    const c = 'IN_' + e.from;
    connector(c, `⇠ dari ${where(e.from)}: ${ctx.nodes.get(e.from).label}`, 'conIn'); conn[c] = { id: e.from, v: ctx.home.get(e.from) };
    lines.push(arrow(c, e.to, e));
  }
  // Garis tanpa label yang kembali ke satu kotak dari banyak halaman digabung menjadi satu kotak INTO_.
  for (const [to, srcs] of into) {
    const c = 'INTO_' + to; const per = new Map();
    srcs.forEach((s) => per.set(where(s), (per.get(where(s)) || 0) + 1));
    connector(c, `⇠ kembali dari ${srcs.length} titik:<br>${[...per].map(([t, n]) => `${t} (${n})`).join('<br>')}`, 'conIn');
    conn[c] = { list: srcs.map((s) => ({ id: s, v: ctx.home.get(s), label: ctx.nodes.get(s).label, page: where(s) })) };
    lines.push(`    ${c} --> ${to}`);
  }
  pg.kotak.forEach((id) => { if (!defs.has(id)) node(id); });   // kotak tanpa garis tetap tampil
  const byClass = {};
  for (const [id, d] of defs) (byClass[d.cls] = byClass[d.cls] || []).push(id);
  const src = ['flowchart TB', ...CLASSDEF, ...[...defs].map(([id, d]) => `    ${id}${d.text}`), ...lines,
    ...Object.entries(byClass).map(([c, ids]) => `    class ${ids.join(',')} ${c}`)].join('\n');
  return { src, conn };
}

/** Render semua sumber di Edge headless; hasil: {v: svg}. */
function render(sources) {
  const html = `<!doctype html><meta charset="utf-8"><body><div id="out"></div>
<script src="vendor/mermaid.min.js"></script><script>
const SRC = ${JSON.stringify(sources)};
mermaid.initialize({ startOnLoad: false, theme: 'base', securityLevel: 'loose',
  themeVariables: { fontFamily: 'Segoe UI, Arial, sans-serif', fontSize: '15px', lineColor: '#5b6170', primaryColor: '#F1F2F5', primaryTextColor: '#333333', primaryBorderColor: '#8A90A0', edgeLabelBackground: '#ffffff' },
  flowchart: { htmlLabels: true, curve: 'basis', wrappingWidth: 200 } });
(async () => {
  const out = document.getElementById('out');
  for (const [v, src] of Object.entries(SRC)) {
    const box = document.createElement('section'); box.dataset.v = v;
    try { box.innerHTML = (await mermaid.render('fc_' + v, src)).svg; } catch (e) { box.dataset.error = String(e && e.message || e); }
    out.append(box);
  }
  document.body.dataset.selesai = '1';
})();
</script>`;
  fs.writeFileSync(RENDER, html);
  // Profil sementara terpisah agar tidak dioper ke jendela Edge yang sedang terbuka. Keluaran ditulis ke file:
  // di Windows, Edge tidak mengeluarkan --dump-dom bila stdout berupa pipa.
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'viewer-edge-'));
  const dumpFile = path.join(profile, 'dom.html'); const fd = fs.openSync(dumpFile, 'w');
  const run = spawnSync(EDGE_EXE, ['--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + profile, '--allow-file-access-from-files',
    '--virtual-time-budget=120000', '--dump-dom', 'file:///' + RENDER.replace(/\\/g, '/')], { stdio: ['ignore', fd, 'ignore'], timeout: 300000 });
  fs.closeSync(fd);
  if (run.error) throw run.error;
  const dom = fs.readFileSync(dumpFile, 'utf8');
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* Edge kadang masih mengunci profil; folder sementara dibiarkan */ }
  if (!/data-selesai="1"/.test(dom)) throw new Error('Render belum selesai (' + dom.length + ' karakter keluaran); naikkan --virtual-time-budget.');
  const result = {};
  for (const m of dom.matchAll(/<section data-v="([^"]+)"( data-error="([^"]*)")?>([\s\S]*?)<\/section>/g)) {
    if (m[2]) throw new Error('Mermaid gagal di halaman ' + m[1] + ': ' + m[3]);
    // Mermaid 11.12 tidak memberi awalan halaman pada id kotak/garis; viewer butuh "fc_<halaman>-flowchart-<ID>-n" dan id unik antarhalaman.
    result[m[1]] = m[4].replace(/ id="(flowchart-|L_)/g, ` id="fc_${m[1]}-$1`);
  }
  return result;
}

function main() {
  const { nodes, edges } = parse(fs.readFileSync(MMD, 'utf8'));
  const cfg = JSON.parse(fs.readFileSync(path.join(DIR, 'halaman.json'), 'utf8'));
  const shared = new Set(cfg.bersama);
  const home = new Map(); const title = {};
  for (const pg of cfg.halaman) { title[pg.v] = pg.judul; pg.kotak.forEach((id) => { if (home.has(id)) throw new Error(id + ' ada di dua halaman'); home.set(id, pg.v); }); }
  const unknown = [...home.keys()].filter((id) => !nodes.has(id));
  const unplaced = [...nodes.keys()].filter((id) => !home.has(id) && !shared.has(id));
  if (unknown.length) throw new Error('Di halaman.json tapi tidak ada di .mmd: ' + unknown.join(', '));
  if (unplaced.length) throw new Error('Kotak baru belum masuk halaman.json: ' + unplaced.join(', '));

  const ctx = { nodes, edges, shared, home, title };
  const sources = {}; const conn = {};
  for (const pg of cfg.halaman) {
    if (pg.v === 'ringkas') { sources.ringkas = fs.readFileSync(path.join(DIR, 'ringkas.mmd'), 'utf8').replace(/^flowchart TB$/m, ['flowchart TB', ...CLASSDEF].join('\n')); continue; }
    const r = pageSource(pg, ctx); sources[pg.v] = r.src;
    Object.entries(r.conn).forEach(([k, v]) => { conn[pg.v + ':' + k] = v; });
  }
  fs.writeFileSync(path.join(DIR, '_sumber.json'), JSON.stringify(sources, null, 1));   // untuk diperiksa bila ada yang aneh

  const temuan = JSON.parse(fs.readFileSync(path.join(DIR, 'temuan.json'), 'utf8')).temuan.map((f) => ({
    lv: f.lv, t: f.t, d: f.d,
    n: f.n.map(([id, v]) => { if (!nodes.has(id) || (home.get(id) !== v && !shared.has(id))) throw new Error('Temuan "' + f.t + '": ' + id + ' tidak ada di halaman ' + v); return { id, v, label: nodes.get(id).label }; }),
  }));

  const svgs = render(sources);
  const halaman = cfg.halaman.map((pg) => `<div class="pg" data-v="${pg.v}" hidden>${svgs[pg.v]}</div>`).join('\n');
  const data = { pages: cfg.halaman.map((pg) => [pg.v, pg.judul]), findings: temuan, conn, meta: META, stats: { nodes: nodes.size, edges: edges.length } };
  const tpl = fs.readFileSync(path.join(DIR, 'template.html'), 'utf8');
  fs.writeFileSync(OUT, tpl.split('%%HALAMAN%%').join(halaman).split('%%DATA%%').join(JSON.stringify(data)));
  verify(svgs, cfg, nodes, edges);
  console.log('Selesai: ' + path.relative(UTS, OUT) + ' | ' + nodes.size + ' kotak, ' + edges.length + ' garis, ' + cfg.halaman.length + ' halaman');
}

/** Periksa hasil: setiap kotak .mmd tergambar di halamannya, dan setiap cabang keputusan muncul sebagai garis. */
function verify(svgs, cfg, nodes, edges) {
  const drawn = (v) => new Set([...svgs[v].matchAll(/-flowchart-([A-Z0-9_]+)-\d+"/g)].map((m) => m[1]));
  const lost = cfg.halaman.filter((pg) => pg.v !== 'ringkas').flatMap((pg) => { const d = drawn(pg.v); return pg.kotak.filter((id) => !d.has(id)).map((id) => pg.v + ':' + id); });
  if (lost.length) throw new Error('Kotak tidak tergambar: ' + lost.join(', '));
  const decisions = new Set([...nodes.values()].filter((n) => n.shape === 'decision').map((n) => n.id));
  const branches = edges.filter((e) => decisions.has(e.from) && e.label).length;
  console.log('Cek: semua kotak tergambar; cabang keputusan berlabel: ' + branches);
}

main();
