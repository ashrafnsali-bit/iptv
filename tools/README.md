# أدوات المشروع (tools)

## القوائم العربية

| الملف | الوظيفة |
| --- | --- |
| `arabic_catalog.json` | **المصدر الوحيد** لبيانات القنوات العربية: الاسم، التصنيف، الشعار، `tvg-id`، الرابط. كل قناة فيه تم اختبار رابطها قبل الإضافة. |
| `build_arabic_playlists.mjs` | يقرأ الفهرسة ويولّد ملفات `tv/*.m3u` و `tv/*.txt` (الرئيسية والقوائم الفرعية). |
| `build_arabic_playlists.py` | غلاف بسيط يستدعي مولّد Node نفسه، لمن يفضّل أوامر Python. |
| `merge_local_overrides.mjs` | يدمج قنوات اشتراكك الخاصة من `local_overrides.json` في نسخة محلية من الفهرسة (مستبعدة من Git). |
| `inject_player.mjs` | يحدّث `defaultChannels` داخل `web_player.html` من الفهرسة الحالية. |

### التشغيل

```bash
node tools/build_arabic_playlists.mjs
```

### المخرجات

| القائمة | المحتوى |
| --- | --- |
| `tv/arabic_all.{m3u,txt}` | كل القنوات العربية مصنّفة (17 تصنيفًا) |
| `tv/arabic_general.{m3u,txt}` | الإخبارية + الاقتصاد + القنوات العامة حسب الدولة + العالمية |
| `tv/sports.{m3u,txt}` | القنوات الرياضية |
| `tv/documentary.{m3u,txt}` | الوثائقية + الثقافية |
| `tv/kids.{m3u,txt}` | الأطفال والكرتون |
| `tv/movies_drama.{m3u,txt}` | الأفلام + المسلسلات |
| `tv/islamic.{m3u,txt}` | القنوات الإسلامية |

### إضافة قناة جديدة

1. أضف القناة إلى التصنيف المناسب داخل `groups` في `build_arabic_playlists.mjs` **أو** أضفها مباشرة في `arabic_catalog.json`.
2. شغّل المولّد.
3. صفحة `web_player.html` تحتوي نسخة مضمّنة من القنوات؛ لتحديثها أعد توليد المصفوفة `defaultChannels` من الفهرسة (نفس الترتيب والتصنيفات).

### قنوات الاشتراك الخاصة (stc tv / ثمانية / أي مزوّد)

القنوات المشفّرة التي تتطلب حسابك لا تُضاف إلى الفهرسة العامة. بدلًا من ذلك:

1. انسخ `local_overrides.example.json` إلى `local_overrides.json` وضع فيه أسماء القنوات العربية وروابط Xtream/M3U الخاصة بحسابك.
2. شغّل:
   ```bash
   node tools/merge_local_overrides.mjs
   node tools/build_arabic_playlists.mjs
   node tools/inject_player.mjs
   ```
3. في وضع الاشتراك تُولَّد نسخ محلية فقط: `tv/*.local.m3u` و `tv/*.local.txt` و `web_player.local.html`، وتُفتح هذه النسخة الأخيرة في المتصفح.
4. `local_overrides.json` و `arabic_catalog.local.json` والنسخ `.local.*` مستبعدة من Git، فلا تُرفع بيانات الدخول إلى المستودع.
5. للعودة إلى الفهرسة العامة: احذف `local_overrides.json` وشغّل `merge_local_overrides.mjs` ثم المولّدين مرة أخرى.

> ملاحظة: القنوات التي تحتاج ترويسة `Referer` تُكتب في m3u بسطر `#EXTVLCOPT:http-referrer=...`،
> ولا تُضمَّن في مشغّل المتصفح لأن المتصفح لا يسمح بتعيين هذه الترويسة.

---

## أدوات صينية قديمة (بدون تغيير)

`txt-to-m3u.py` — تحويل ملفات txt في المجلد الحالي إلى m3u.

`m3u_to_txt.py` — تحويل ملفات m3u في المجلد الحالي إلى txt.

`m3u_to_txt_No_group_information.py` — تحويل m3u إلى txt بدون حفظ معلومات التصنيف.

`new-m3u_to_txt.py` — نسخة أحدث من محوّل m3u إلى txt.

يرجى قراءة التعليمات قبل الاستخدام. راجع `README.md` في جذر المشروع.
