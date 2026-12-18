#!/usr/bin/env node
/**
 * يدمج قنوات الاشتراك الخاصة (tools/local_overrides.json) في نسخة محلية من الفهرسة.
 * الملف المحلي والنسخة المدمجة كلاهما مستبعدان من Git — لا ترفع بيانات الدخول أبدًا.
 *
 * الاستخدام:
 *   1) انسخ local_overrides.example.json إلى local_overrides.json وعدّله.
 *   2) node tools/merge_local_overrides.mjs
 *   3) node tools/build_arabic_playlists.mjs && node tools/inject_player.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const basePath = path.join(here, 'arabic_catalog.json');
const overridePath = path.join(here, 'local_overrides.json');
const mergedPath = path.join(here, 'arabic_catalog.local.json');

const catalog = JSON.parse(fs.readFileSync(basePath, 'utf8'));

if (!fs.existsSync(overridePath)) {
  if (fs.existsSync(mergedPath)) fs.unlinkSync(mergedPath);
  console.log('لا يوجد local_overrides.json — تُستخدم الفهرسة الأساسية كما هي.');
  process.exit(0);
}

const overrides = JSON.parse(fs.readFileSync(overridePath, 'utf8'));
const extra = overrides.channels || [];
if (!Array.isArray(extra)) throw new Error('local_overrides.json: يجب أن يحتوي على مصفوفة channels');

const knownGroups = new Set(catalog.groups);
const seenIds = new Set(catalog.channels.map((c) => c.tvgId).filter(Boolean));
const seenUrls = new Set(catalog.channels.map((c) => c.url));
const added = [];

for (const [i, ch] of extra.entries()) {
  if (!ch.name || !ch.url) throw new Error(`channels[${i}]: الاسم والرابط مطلوبان`);
  if (!knownGroups.has(ch.group)) throw new Error(`channels[${i}]: تصنيف غير معروف "${ch.group}"`);
  const tvgId = ch.tvgId || `Local${i + 1}.sa`;
  if (seenIds.has(tvgId) || seenUrls.has(ch.url)) continue;
  seenIds.add(tvgId);
  seenUrls.add(ch.url);
  added.push({
    name: ch.name,
    group: ch.group,
    logo: ch.logo || '',
    tvgId,
    url: ch.url,
  });
}

const merged = { ...catalog, channels: [...catalog.channels, ...added] };
fs.writeFileSync(mergedPath, JSON.stringify(merged, null, 2) + '\n', 'utf8');
console.log(`تمت إضافة ${added.length} قناة محلية إلى ${mergedPath}`);
