# Chrome Web Store listing

## Summary (max 132 characters)

See YouTube's exact volume. An always-visible slider with percentages, 1% steps and Glass or Classic controls.

## Description

Your YouTube volume, upgraded.

• Exact volume in percent, with a slider that's always visible
• 1% steps with ↑ ↓ or the mouse wheel, without breaking typing in search or comments
• Glass player controls: buttons and menus blur the video, so text stays readable
• Prefer solid controls? Switch to Classic in one click, and pick any slider width

No account, no ads, no data collected. Open source.

YouTube Manager is an independent extension and is not affiliated with, endorsed or sponsored by YouTube or Google.

## Assets (in out/)

| File | Use | Size |
|---|---|---|
| icon-store-128.png | Store icon (96 px artwork, 16 px padding) | 128×128 |
| icon-16/32/48/128.png | Extension icons | 16–128 |
| screenshot-1.png | Real YouTube page with the slider | 1280×800 |
| screenshot-2.png | Before, after Glass, after Classic (same video, same moment) | 1280×800 |
| screenshot-3.png | Glass vs Classic, settings menu open | 1280×800 |
| screenshot-4.png | Real extension popup: style, width, handle | 1280×800 |
| promo-small-440x280.png | Small promo tile | 440×280 |
| promo-marquee-1400x560.png | Marquee promo tile | 1400×560 |

## Regenerate

Captures (muted, real YouTube, written to cap/, not committed):

    python src/capture.py with cap/with2x 1440 900 2
    python src/capture.py without cap/without2x 1440 900 2
    YTM_STYLE=classic python src/capture.py with cap/classic2x 1440 900 2
    YTM_STYLE=glass YTM_MENU=1 python src/capture.py with cap/glassmenu2x 1440 900 2
    YTM_STYLE=classic YTM_MENU=1 python src/capture.py with cap/classicmenu2x 1440 900 2
    python src/capture_popup.py cap/popup2x.png 120 circle nodev glass

Then compose: `python src/render.py <page> <WxH> <out.png> [t]` (pages: storeicon, s1–s4, promo, marquee; `t` = transparent).

## Editable files (affinity/)

Layered SVGs for Affinity: File → Open the .svg. Text stays editable (font: Segoe UI), and every screenshot is a full capture inside a clipping group, so it can be moved or re-cropped. Export from Affinity at the sizes above as PNG.

Regenerate: `python src/export_svg.py <page> <WxH> affinity/<name>.svg`.
