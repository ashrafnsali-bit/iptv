#!/usr/bin/env node
/** يحدّث مصفوفة defaultChannels المضمّنة في web_player.html من الفهرسة (أو النسخة المدمجة المحلية). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const baseCatalog = path.join(here, 'arabic_catalog.json');
const localCatalog = path.join(here, 'arabic_catalog.local.json');
const htmlPath = path.join(root, 'web_player.html');

const localMode = fs.existsSync(localCatalog);
const cat = JSON.parse(fs.readFileSync(localMode ? localCatalog : baseCatalog, 'utf8'));
const globalPath = path.join(here, 'global_catalog.json');
const globalCat = fs.existsSync(globalPath)
  ? JSON.parse(fs.readFileSync(globalPath, 'utf8'))
  : { groups: [], channels: [] };

const seenUrls = new Set();
const allChannels = [...cat.channels, ...(globalCat.channels || [])].filter((c) => {
  const url = String(c.url || '').trim();
  if (!url || seenUrls.has(url)) return false;
  seenUrls.add(url);
  return true;
});

const withHeaders = allChannels.filter((c) => c.referrer || c.userAgent);
console.log('skipped (headers):', withHeaders.map((c) => c.name).join(', ') || 'none');

const order = new Map([...(cat.groups || []), ...(globalCat.groups || [])].map((g, i) => [g, i]));
const list = allChannels
  .filter((c) => !c.referrer && !c.userAgent)
  .sort((a, b) => (order.get(a.group) ?? 99) - (order.get(b.group) ?? 99));

const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
const lines = [];
let current = null;
for (const ch of list) {
  if (ch.group !== current) {
    current = ch.group;
    if (lines.length) lines.push('');
    lines.push(`            // ${current}`);
  }
  lines.push(
    `            { name: "${esc(ch.name)}", group: "${esc(ch.group)}", logo: "${esc(ch.logo || '')}", url: "${esc(ch.url)}" },`,
  );
}
for (let i = lines.length - 1; i >= 0; i--) {
  if (lines[i].trim().startsWith('{ name:')) { lines[i] = lines[i].replace(/,$/, ''); break; }
}

const target = localMode ? path.join(root, 'web_player.local.html') : htmlPath;
const html = fs.readFileSync(htmlPath, 'utf8');
const start = html.indexOf('        const defaultChannels = [');
if (start < 0) throw new Error('anchor not found');
const eol = html.includes('\r\n') ? '\r\n' : '\n';
const endMatch = html.slice(start).match(/\r?\n        \];\r?\n/);
if (!endMatch) throw new Error('end anchor not found');
const end = start + endMatch.index;
const block = ['        const defaultChannels = [', ...lines, '        ];', ''].join(eol);
const out = html.slice(0, start) + block + html.slice(end + endMatch[0].length);
fs.writeFileSync(target, out, 'utf8');
console.log(`injected ${list.length} channels -> ${path.basename(target)}; file bytes ${out.length}`);
