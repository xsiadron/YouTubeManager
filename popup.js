// Settings live in chrome.storage.local; settings.js passes them to open
// YouTube tabs as soon as they change, so the popup only has to save.
const WIDTH_KEY = "sliderWidth";
const THUMB_KEY = "thumbStyle";
const STYLE_KEY = "playerStyle";
const DEFAULTS = { [WIDTH_KEY]: 120, [THUMB_KEY]: "circle", [STYLE_KEY]: "glass" };
const MIN_WIDTH = 40; // what can be typed
const MAX_WIDTH = 600;
const RANGE_MIN = 60; // what the slider covers
const RANGE_MAX = 300;
// Preview slider width, mapped from 40–600 px so even the widest value fits.
const PREVIEW_MIN = 24;
const PREVIEW_MAX = 132;

const widthInput = document.getElementById("width-input");
const widthNumber = document.getElementById("width-number");
const previewBox = document.getElementById("preview");
const previewVolume = document.getElementById("pv-volume");
const thumbRadios = document.querySelectorAll('input[name="thumb"]');
const styleRadios = document.querySelectorAll('input[name="playerStyle"]');

function clampWidth(v) {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(n))) : DEFAULTS[WIDTH_KEY];
}

function renderWidth(width, { keepNumber = false } = {}) {
    const onRange = Math.min(RANGE_MAX, Math.max(RANGE_MIN, width));
    widthInput.value = onRange;
    widthInput.style.setProperty("--fill", ((onRange - RANGE_MIN) / (RANGE_MAX - RANGE_MIN)) * 100 + "%");
    if (!keepNumber) widthNumber.value = width;
    const t = Math.sqrt((width - MIN_WIDTH) / (MAX_WIDTH - MIN_WIDTH));
    previewVolume.style.width = Math.round(PREVIEW_MIN + t * (PREVIEW_MAX - PREVIEW_MIN)) + "px";
}

function renderThumb(style) {
    thumbRadios.forEach((r) => (r.checked = r.value === style));
    previewVolume.classList.toggle("thumb-line", style === "line");
}

function renderStyle(style) {
    styleRadios.forEach((r) => (r.checked = r.value === style));
    previewBox.classList.toggle("is-classic", style === "classic");
}

function saveWidth(width) {
    chrome.storage.local.set({ [WIDTH_KEY]: width });
}

chrome.storage.local.get(DEFAULTS, (stored) => {
    renderWidth(clampWidth(stored[WIDTH_KEY]));
    renderThumb(stored[THUMB_KEY] === "line" ? "line" : "circle");
    renderStyle(stored[STYLE_KEY] === "classic" ? "classic" : "glass");
});

widthInput.addEventListener("input", () => {
    const width = clampWidth(widthInput.value);
    renderWidth(width);
    saveWidth(width);
});

// Typed value: save while typing if it's valid, tidy up on blur/Enter.
widthNumber.addEventListener("input", () => {
    const n = Number(widthNumber.value);
    if (widthNumber.value !== "" && n >= MIN_WIDTH && n <= MAX_WIDTH) {
        renderWidth(Math.round(n), { keepNumber: true });
        saveWidth(Math.round(n));
    }
});
function commitNumber() {
    const width = clampWidth(widthNumber.value === "" ? DEFAULTS[WIDTH_KEY] : widthNumber.value);
    renderWidth(width);
    saveWidth(width);
}
widthNumber.addEventListener("change", commitNumber);
widthNumber.addEventListener("keydown", (e) => {
    if (e.key === "Enter") widthNumber.blur();
});

thumbRadios.forEach((radio) =>
    radio.addEventListener("change", () => {
        if (!radio.checked) return;
        renderThumb(radio.value);
        chrome.storage.local.set({ [THUMB_KEY]: radio.value });
    })
);

styleRadios.forEach((radio) =>
    radio.addEventListener("change", () => {
        if (!radio.checked) return;
        renderStyle(radio.value);
        chrome.storage.local.set({ [STYLE_KEY]: radio.value });
    })
);

document.getElementById("footer-year").textContent = "©" + new Date().getFullYear();
document.getElementById("footer-version").textContent = "v" + chrome.runtime.getManifest().version;

// Loaded via "Load unpacked" = development; Chrome Web Store = normal.
chrome.management.getSelf((info) => {
    if (info.installType === "development") document.getElementById("dev-badge").hidden = false;
});
