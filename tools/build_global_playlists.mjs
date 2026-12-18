#!/usr/bin/env node
/** يبني قائمة القنوات العالمية المُتحقَّق منها (m3u + txt) من tools/global_catalog.json */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const catalogPath = path.join(here, 'global_catalog.json');
const tvDir = path.join(root, 'tv');

if (!fs.existsSync(catalogPath)) {
  console.log('global_catalog.json not found; nothing to build');
  process.exit(0);
}
const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
const channels = catalog.channels || [];

const cleanName = (name) =>
  String(name)
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/,/g, '،')
    .replace(/\s+/g, ' ')
    .trim();
const attr = (value) => String(value).replace(/"/g, '&quot;');

const order = new Map((catalog.groups || []).map((g, i) => [g, i]));
const sorted = [...channels].sort(
  (a, b) => (order.get(a.group) ?? 999) - (order.get(b.group) ?? 999),
);

function toM3u() {
  const lines = [`#EXTM3U x-tvg-url="${catalog.epg || ''}"`];
  let current = null;
  for (const ch of sorted) {
    if (ch.group !== current) {
      current = ch.group;
      lines.push('');
      lines.push(`# ==================== ${current} ====================`);
    }
    lines.push(
      `#EXTINF:-1 tvg-id="${attr(ch.tvgId || '')}" tvg-name="${attr(cleanName(ch.tvgName || ch.name))}"` +
      ` tvg-logo="${attr(ch.logo || '')}" group-title="${attr(ch.group)}",${cleanName(ch.name)}`,
    );
    if (ch.referrer) lines.push(`#EXTVLCOPT:http-referrer=${ch.referrer}`);
    if (ch.userAgent) lines.push(`#EXTVLCOPT:http-user-agent=${ch.userAgent}`);
    lines.push(ch.url);
  }
  return `${lines.join('\n')}\n`;
}

function toTxt() {
  const lines = [];
  let current = null;
  for (const ch of sorted) {
    if (ch.group !== current) {
      current = ch.group;
      lines.push(`${current},#genre#`);
    }
    lines.push(`${cleanName(ch.name)},${ch.url}`);
  }
  return `${lines.join('\n')}\n`;
}

fs.mkdirSync(tvDir, { recursive: true });
fs.writeFileSync(path.join(tvDir, 'global_all.m3u'), toM3u(), 'utf8');
fs.writeFileSync(path.join(tvDir, 'global_all.txt'), toTxt(), 'utf8');

const perGroup = {};
for (const ch of sorted) perGroup[ch.group] = (perGroup[ch.group] || 0) + 1;
console.log(`global_all: ${sorted.length} قناة (${Object.keys(perGroup).length} تصنيف)`);
for (const [group, count] of Object.entries(perGroup).sort((a, b) => b[1] - a[1])) {
  console.log(`  ${group}: ${count}`);
}
