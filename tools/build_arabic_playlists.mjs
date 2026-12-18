#!/usr/bin/env node
/**
 * يبني قوائم التشغيل العربية (m3u + txt) من ملف الفهرسة tools/arabic_catalog.json
 *
 * الاستخدام:
 *   node tools/build_arabic_playlists.mjs
 *
 * المخرجات في مجلد tv/:
 *   arabic_all        كل القنوات مصنّفة حسب التصنيف
 *   arabic_general    إخبارية + قنوات الدول العامة
 *   sports            رياضية
 *   documentary       وثائقية + ثقافة
 *   kids              أطفال
 *   movies_drama      أفلام + مسلسلات
 *   islamic           إسلامية
 *
 * عند وجود tools/arabic_catalog.local.json تُكتب نسخ *.local.m3u / *.local.txt
 * (مستبعدة من Git) بدل الملفات العامة، حمايةً لبيانات الاشتراك.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const baseCatalogPath = path.join(here, 'arabic_catalog.json');
const localCatalogPath = path.join(here, 'arabic_catalog.local.json');
const tvDir = path.join(root, 'tv');

// النسخة المدمجة (إن وُجدت) تحتوي قنوات الاشتراك الخاصة؛ لا تُرفع إلى Git.
const localMode = fs.existsSync(localCatalogPath);
const catalogPath = localMode ? localCatalogPath : baseCatalogPath;
const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
const groups = catalog.groups;

/** التصنيفات التي تدخل في كل قائمة فرعية */
const SUBSETS = {
  arabic_general: [
    '📰 قنوات إخبارية', '📈 اقتصاد وأعمال', '🌐 قنوات عالمية',
    '🌴 قنوات الخليج', '🇪🇬 قنوات مصر', '🇱🇧 قنوات الشام',
    '🇲🇦 قنوات المغرب العربي', '🇮🇶 قنوات العراق',
  ],
  sports: ['⚽ قنوات رياضية'],
  documentary: ['🌍 وثائقية وعلوم', '🎓 ثقافة وتعليم'],
  kids: ['👶 أطفال وكرتون'],
  movies_drama: ['🎬 أفلام', '📺 مسلسلات ودراما'],
  islamic: ['🕌 قنوات إسلامية'],
};

const cleanName = (name) =>
  String(name)
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/,/g, '،')
    .replace(/\s+/g, ' ')
    .trim();
const attr = (value) => String(value).replace(/"/g, '&quot;');

/** ترتيب القنوات: حسب ترتيب التصنيفات في الفهرسة، ثم حسب ترتيب الإضافة */
const order = new Map(groups.map((g, i) => [g, i]));
const allChannels = [...catalog.channels].sort(
  (a, b) => (order.get(a.group) ?? 999) - (order.get(b.group) ?? 999),
);

function toM3u(channels, title) {
  const lines = [`#EXTM3U x-tvg-url="${catalog.epg}"`];
  let current = null;
  for (const ch of channels) {
    if (ch.group !== current) {
      current = ch.group;
      lines.push('');
      lines.push(`# ==================== ${current} ====================`);
    }
    lines.push(
      `#EXTINF:-1 tvg-id="${attr(ch.tvgId || '')}" tvg-name="${attr(cleanName(ch.name))}"` +
      ` tvg-logo="${attr(ch.logo || '')}" group-title="${attr(ch.group)}",${cleanName(ch.name)}`,
    );
    if (ch.referrer) lines.push(`#EXTVLCOPT:http-referrer=${ch.referrer}`);
    if (ch.userAgent) lines.push(`#EXTVLCOPT:http-user-agent=${ch.userAgent}`);
    lines.push(ch.url);
  }
  return `${lines.join('\n')}\n`;
}

function toTxt(channels) {
  const lines = [];
  let current = null;
  for (const ch of channels) {
    if (ch.group !== current) {
      current = ch.group;
      lines.push(`${current},#genre#`);
    }
    lines.push(`${cleanName(ch.name)},${ch.url}`);
  }
  return `${lines.join('\n')}\n`;
}

function write(name, channels) {
  // في وضع الاشتراك المحلي نكتب نسخًا مستبعدة من Git حتى لا تُرَفَع بيانات الدخول.
  const suffix = localMode ? '.local' : '';
  fs.writeFileSync(path.join(tvDir, `${name}${suffix}.m3u`), toM3u(channels, name), 'utf8');
  fs.writeFileSync(path.join(tvDir, `${name}${suffix}.txt`), toTxt(channels), 'utf8');
  const perGroup = {};
  for (const ch of channels) perGroup[ch.group] = (perGroup[ch.group] || 0) + 1;
  console.log(`${name}${suffix}: ${channels.length} قناة (${Object.keys(perGroup).length} تصنيف)`);
}

fs.mkdirSync(tvDir, { recursive: true });

write('arabic_all', allChannels);

for (const [name, subsetGroups] of Object.entries(SUBSETS)) {
  const set = new Set(subsetGroups);
  const list = allChannels.filter((ch) => set.has(ch.group));
  if (!list.length) {
    console.warn(`تجاوز ${name}: لا توجد قنوات`);
    continue;
  }
  write(name, list);
}
