"""Capture real YouTube with/without the extension (muted).
python capture.py <with|without> <out-prefix> [W H DPR] [VIDEO] [hover]
Writes <prefix>.png (full page) and <prefix>-bar.png (player controls)."""
import json, pathlib, sys, tempfile, time
from playwright.sync_api import sync_playwright

EXT = str(pathlib.Path(__file__).resolve().parents[2] / "extension")
mode, prefix = sys.argv[1], sys.argv[2]
W, H, DPR = (int(sys.argv[3]), int(sys.argv[4]), float(sys.argv[5])) if len(sys.argv) > 5 else (1440, 900, 2)
VIDEO = sys.argv[6] if len(sys.argv) > 6 else "fHI8X4OXluQ"
HOVER = len(sys.argv) > 7 and sys.argv[7] == "hover"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36"

args = ["--mute-audio", "--autoplay-policy=no-user-gesture-required", "--lang=en-US"]
if mode == "with":
    args += [f"--disable-extensions-except={EXT}", f"--load-extension={EXT}"]
with sync_playwright() as p:
    ctx = p.chromium.launch_persistent_context(tempfile.mkdtemp(prefix="yt-cap-"), headless=True, channel="chromium",
        args=args, viewport={"width": W, "height": H}, device_scale_factor=DPR, user_agent=UA, locale="en-US")
    page = ctx.new_page()
    import os
    # Dark theme (YouTube's own appearance preference).
    ctx.add_cookies([{"name": "PREF", "value": "f6=400&hl=en", "domain": ".youtube.com", "path": "/"}])
    if mode == "with":
        page.goto("chrome://extensions"); time.sleep(1)
        ext_id = page.evaluate("() => new Promise(r => chrome.developerPrivate.getExtensionsInfo(l => r(l[0].id)))")
        page.goto(f"chrome-extension://{ext_id}/popup.html")
        st = {"sliderWidth": int(os.environ.get("YTM_WIDTH", 120)), "thumbStyle": os.environ.get("YTM_THUMB", "circle")}
        if os.environ.get("YTM_STYLE"): st["playerStyle"] = os.environ["YTM_STYLE"]
        if not os.environ.get("YTM_NOTICE"): st["styleNoticeSeen"] = True
        page.evaluate("s => new Promise(r => chrome.storage.local.set(s, r))", st)
    page.goto(f"https://www.youtube.com/watch?v={VIDEO}&hl=en", wait_until="domcontentloaded")
    for _ in range(30):
        if "consent." in page.url: break
        if page.query_selector(".ytp-chrome-bottom"): break
        time.sleep(1)
    if "consent." in page.url:
        page.get_by_role("button", name="Reject all").first.click()
        page.wait_for_url("**youtube.com/watch**", timeout=30000)
    page.wait_for_selector("video", state="attached", timeout=60000)
    time.sleep(3)
    for _ in range(15):
        btn = page.locator('ytd-consent-bump-v2-lightbox button:has-text("Reject all"), tp-yt-paper-dialog button:has-text("Reject all")')
        if btn.count() and btn.first.is_visible():
            btn.first.click(); time.sleep(3); break
        time.sleep(1)
    print("consent", page.evaluate("() => !!document.querySelector('ytd-consent-bump-v2-lightbox:not([hidden]) tp-yt-paper-dialog[opened], ytd-consent-bump-v2-lightbox tp-yt-paper-dialog:not([aria-hidden=true])')"))
    # Skip ads, set volume 35, seek, pause, keep controls visible.
    for _ in range(20):
        ad = page.evaluate("() => !!document.querySelector('.ad-showing')")
        if not ad: break
        page.evaluate("() => { const v = document.querySelector('video'); if (v && v.duration) v.currentTime = v.duration; document.querySelector('.ytp-skip-ad-button, .ytp-ad-skip-button-modern')?.click(); }")
        time.sleep(1)
    page.evaluate("() => { const p = document.querySelector('#movie_player'); p?.setVolume?.(35); p?.unMute?.(); const v = document.querySelector('video'); v.muted = false; v.volume = 0.35; v.dispatchEvent(new Event('volumechange')); }")
    page.evaluate("() => { const v = document.querySelector('video'); v.currentTime = Math.min(81, (v.duration || 200) * 0.4); v.play(); }")
    time.sleep(3)
    page.evaluate("() => { document.querySelector('video').pause(); document.querySelector('#movie_player').classList.remove('ytp-autohide'); }")
    page.add_style_tag(content="html{scrollbar-width:none} .ytp-autohide .ytp-chrome-bottom{opacity:1 !important} .ytp-chrome-bottom{opacity:1 !important} .ytp-gradient-bottom{opacity:1 !important} .ytp-tooltip{display:none !important}")
    box = page.locator(".ytp-chrome-bottom").bounding_box()
    page.mouse.move(box["x"] + 5, box["y"] - 60)
    if HOVER:
        vb = page.locator(".ytp-volume-area").bounding_box()
        page.mouse.move(vb["x"] + vb["width"] / 2, vb["y"] + vb["height"] / 2)
    if os.environ.get("YTM_MENU"):
        page.locator(".ytp-settings-button").click()
    time.sleep(1.2)
    page.screenshot(path=f"{prefix}.png")
    page.screenshot(path=f"{prefix}-bar.png", clip={"x": box["x"], "y": box["y"] - 8, "width": box["width"], "height": box["height"] + 16})
    info = page.evaluate("""() => { const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; };
      return {area: r('.ytp-volume-area'), panel: r('.ytp-volume-panel'), wrap: r('#custom-volume-wrapper'), label: r('#custom-volume-label'), left: r('.ytp-left-controls'), bottom: r('.ytp-chrome-bottom'), time: r('.ytp-time-display')}; }""")
    print(json.dumps(info))
    json.dump(info, open(f"{prefix}.json", "w"))
    ctx.close()
