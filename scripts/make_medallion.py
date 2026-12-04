#!/usr/bin/python3
"""Cut the site's medallion files from the owner's original medallion.

Run from the repo root with the system Python (it has Pillow):

    /usr/bin/python3 scripts/make_medallion.py

Master: scripts/medallion.png = the owner's "Sow logo right.png" (1254 x
1254, transparent; the gold medallion with the tree, the yin-yang, the moon
phases and the smoke). The redesign mock-up of 2026-12-03 brought it back to
the menu, and the owner chose it for the tab icon and the link preview too.
Only scaled, never redrawn or recoloured.

Outputs (new names, so no browser shows a cached flame icon)
  images/sow-medallion-nav.png   144 px (menu at 60 px, loader; sharp at 2x)
  images/sow-medallion-32.png, images/sow-medallion-192.png   tab icons
  images/sow-medallion-touch.png 180 px on the menu's navy (iOS home screen)
  images/og-medallion.jpg        1200 x 630 link preview, medallion on navy
  favicon.ico                    16 / 32 / 48 (pages without icon links)

scripts/make_logo.py (the flame logo of 2026-11-20) no longer writes
favicon.ico; its other files stay for the calculators' own icons.
"""
import os

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAVY = (5, 12, 25)  # --nav-fill


def fit(img, size, share, ground=None):
    side = round(size * share)
    mark = img.resize((side, side), Image.LANCZOS)
    canvas = Image.new('RGBA', (size, size), ground + (255,) if ground else (0, 0, 0, 0))
    canvas.alpha_composite(mark, ((size - side) // 2, (size - side) // 2))
    return canvas


def save(img, name):
    path = os.path.join(ROOT, 'images', name)
    img.save(path, optimize=True)
    print('wrote', os.path.relpath(path, ROOT))


def main():
    master = Image.open(os.path.join(ROOT, 'scripts', 'medallion.png')).convert('RGBA')
    bbox = master.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    # Square crop around the drawn pixels, centred on the medallion.
    l, t, r, b = bbox
    side = max(r - l, b - t)
    cx, cy = (l + r) // 2, (t + b) // 2
    box = (cx - side // 2, cy - side // 2, cx - side // 2 + side, cy - side // 2 + side)
    sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    sq.alpha_composite(master.crop(box))  # outside the master: transparent
    save(fit(sq, 144, 1.0), 'sow-medallion-nav.png')
    save(fit(sq, 32, 1.0), 'sow-medallion-32.png')
    save(fit(sq, 192, 1.0), 'sow-medallion-192.png')
    save(fit(sq, 180, 0.86, NAVY).convert('RGB'), 'sow-medallion-touch.png')
    fit(sq, 48, 1.0).save(os.path.join(ROOT, 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48)])
    print('wrote favicon.ico')
    og = Image.new('RGBA', (1200, 630), NAVY + (255,))
    mark = sq.resize((520, 520), Image.LANCZOS)
    og.alpha_composite(mark, ((1200 - 520) // 2, (630 - 520) // 2))
    path = os.path.join(ROOT, 'images', 'og-medallion.jpg')
    og.convert('RGB').save(path, quality=90, optimize=True)
    print('wrote images/og-medallion.jpg')


if __name__ == '__main__':
    main()
