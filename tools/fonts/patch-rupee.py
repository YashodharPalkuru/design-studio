#!/usr/bin/env python3
"""Widen the ₹ (U+20B9) glyph's right side bearing in Monodot's self-hosted Space Grotesk.

Why: Space Grotesk's ₹ has a 45/1000 em right side bearing; with Monodot's display tracking (-0.02 to -0.03 em)
it touches the next digit ("₹1.25 Cr"). Widening the advance by 70 units (0.07 em) adds space after ₹ only.
The outline is unchanged and no other glyph moves. Every weight of the variable font gets the same extra space:
HVAR and gvar phantom-point deltas are offsets added to the default (hmtx) advance, so raising it shifts every instance.

Licence: Space Grotesk is OFL 1.1 with no Reserved Font Name, so a Modified Version may keep its name.
The OFL text stays next to the font (packages/react/fonts/OFL-SpaceGrotesk.txt). See NOTICE.md.

Run (needs Python 3 + fonttools + brotli; only when the upstream font file is replaced):
  pip install fonttools brotli
  python3 tools/fonts/patch-rupee.py packages/react/fonts/space-grotesk-latin-ext-wght-normal.woff2
The script is idempotent: it records the patch in the font's name table and skips an already patched file.
"""
import sys
from fontTools.ttLib import TTFont

EXTRA = 70  # font units (unitsPerEm 1000) added to the ₹ advance
MARK = 'Monodot: U+20B9 advance +%d' % EXTRA

def main(path):
    font = TTFont(path)
    names = font['name']
    if any(MARK in str(r) for r in names.names):
        print('already patched:', path); return
    glyph = font.getBestCmap().get(0x20B9)
    if not glyph: sys.exit('no ₹ glyph in ' + path)
    adv, lsb = font['hmtx'][glyph]
    font['hmtx'][glyph] = (adv + EXTRA, lsb)
    old = names.getDebugName(5) or ''
    for rec in [r for r in names.names if r.nameID == 5]:
        names.setName(f'{old}; {MARK}', 5, rec.platformID, rec.platEncID, rec.langID)
    font.flavor = 'woff2'
    font.save(path)
    print(f'{path}: {glyph} advance {adv} -> {adv + EXTRA}')

if __name__ == '__main__':
    for p in sys.argv[1:] or ['packages/react/fonts/space-grotesk-latin-ext-wght-normal.woff2']: main(p)
