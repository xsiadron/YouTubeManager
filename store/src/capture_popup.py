"""Screenshot the real extension popup: python capture_popup.py out.png [width] [thumb] [dev|nodev] [glass|classic]"""
import pathlib, sys, tempfile, time
from playwright.sync_api import sync_playwright
EXT = str(pathlib.Path(__file__).resolve().parents[2] / "extension")
width = int(sys.argv[2]) if len(sys.argv) > 2 else 120
thumb = sys.argv[3] if len(sys.argv) > 3 else "circle"
keep_dev = len(sys.argv) > 4 and sys.argv[4] == "dev"
style = sys.argv[5] if len(sys.argv) > 5 else "glass"
with sync_playwright() as p:
    ctx = p.chromium.launch_persistent_context(tempfile.mkdtemp(prefix="ytm-pop-"), headless=True, channel="chromium",
        args=["--mute-audio", f"--disable-extensions-except={EXT}", f"--load-extension={EXT}"],
        viewport={"width": 420, "height": 700}, device_scale_factor=2)
    page = ctx.new_page()
    page.goto("about:blank")
    ext_id = None
    for _ in range(20):
        page.goto("chrome://extensions")
        ext_id = page.evaluate("() => new Promise(r => chrome.developerPrivate.getExtensionsInfo(l => r(l[0] && l[0].id)))")
        if ext_id: break
        time.sleep(0.5)
    page.goto(f"chrome-extension://{ext_id}/popup.html")
    page.evaluate(f"() => new Promise(r => chrome.storage.local.set({{sliderWidth: {width}, thumbStyle: '{thumb}', playerStyle: '{style}'}}, r))")
    page.reload(); time.sleep(1)
    if not keep_dev:
        page.add_style_tag(content="#dev-badge,#footer-version{display:none !important}")
    time.sleep(0.4)
    page.locator("body").screenshot(path=sys.argv[1])
    ctx.close()
