# -*- coding: utf-8 -*-
"""
مولّد قوائم التشغيل العربية — غلاف بسيط حول المولّد الأساسي (Node.js).

المولّد الحقيقي: tools/build_arabic_playlists.mjs
مصدر البيانات:  tools/arabic_catalog.json

هذا الملف موجود فقط لمن يفضّل تشغيل أمر Python. كل منطق البناء
(التصنيفات، الترتيب، صيغة m3u/txt، الترويسات) موجود في سكربت Node،
حتى لا تتفرّع النسخ وتختلف النتائج بين اللغتين.

الاستخدام:
    python tools/build_arabic_playlists.py
"""
from __future__ import annotations

import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GENERATOR = ROOT / "tools" / "build_arabic_playlists.mjs"


def main() -> int:
    node = shutil.which("node")
    if node is None:
        sys.stderr.write(
            "خطأ: لم يتم العثور على Node.js.\n"
            "ثبّت Node.js 18+ ثم أعد المحاولة، أو شغّل السكربت مباشرة:\n"
            f"    node \"{GENERATOR}\"\n"
        )
        return 1

    if not GENERATOR.exists():
        sys.stderr.write(f"خطأ: المولّد غير موجود: {GENERATOR}\n")
        return 1

    return subprocess.call([node, str(GENERATOR)], cwd=str(ROOT))


if __name__ == "__main__":
    raise SystemExit(main())
