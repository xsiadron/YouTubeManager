// YouTube Manager: an always-visible 1% volume slider with a percentage,
// placed inside YouTube's own volume pill. Runs in the page ("MAIN" world)
// so it can call the player's own setVolume/getVolume.
(function () {
    "use strict";

    const WIDTH_KEY = "sliderWidth";
    const THUMB_KEY = "thumbStyle";
    const DEFAULTS = { [WIDTH_KEY]: 120, [THUMB_KEY]: "circle" };
    const MIN_WIDTH = 40;
    const MAX_WIDTH = 600;
    const STEP = 1; // percent

    const settings = { ...DEFAULTS };

    const clampWidth = (v) => {
        const n = Number(v);
        return Number.isFinite(n) ? Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(n))) : DEFAULTS[WIDTH_KEY];
    };
    const cleanThumb = (v) => (v === "line" ? "line" : "circle");

    // ---- Styles -----------------------------------------------------------
    const CSS = `
        #movie_player .ytp-volume-area {
            width: auto !important;
            min-width: 0 !important;
            flex: 0 1 auto !important;
            padding-right: 16px !important;
            transition: none !important;
        }
        #movie_player .ytp-volume-area .ytp-volume-panel,
        #movie_player .ytp-volume-popover { display: none !important; }

        #ytm-volume {
            display: flex;
            align-items: center;
            gap: 10px;
            flex: 0 1 var(--ytm-width, 120px);
            width: var(--ytm-width, 120px);
            min-width: 0;
            height: 100%;
        }
        #ytm-volume-slider {
            -webkit-appearance: none;
            appearance: none;
            flex: 1 1 auto;
            min-width: 24px;
            height: 100%;
            margin: 0;
            padding: 0;
            background: none;
            cursor: pointer;
            --ytm-fill: 0%;
        }
        #ytm-volume-slider:focus { outline: none; }
        #ytm-volume-slider:focus-visible::-webkit-slider-thumb { box-shadow: 0 0 0 3px rgba(255,255,255,.35); }
        #ytm-volume-slider::-webkit-slider-runnable-track {
            height: 4px;
            border-radius: 2px;
            background: linear-gradient(to right, #fff var(--ytm-fill), rgba(255,255,255,.25) var(--ytm-fill));
        }
        #ytm-volume-slider::-webkit-slider-thumb {
            -webkit-appearance: none;
            width: 14px;
            height: 14px;
            margin-top: -5px;
            border: 0;
            border-radius: 50%;
            background: #fff;
        }
        #ytm-volume-slider.ytm-thumb-line::-webkit-slider-thumb {
            width: 4px;
            height: 18px;
            margin-top: -7px;
            border-radius: 2px;
        }
        #ytm-volume-slider::-moz-range-track {
            height: 4px;
            border-radius: 2px;
            background: linear-gradient(to right, #fff var(--ytm-fill), rgba(255,255,255,.25) var(--ytm-fill));
        }
        #ytm-volume-slider::-moz-range-thumb { width: 14px; height: 14px; border: 0; border-radius: 50%; background: #fff; }
        #ytm-volume-slider.ytm-thumb-line::-moz-range-thumb { width: 4px; height: 18px; border-radius: 2px; }

        #ytm-volume-label {
            flex: none;
            min-width: 4ch;
            color: #fff;
            font-size: 13px;
            line-height: 1;
            font-variant-numeric: tabular-nums;
            text-align: right;
            white-space: nowrap;
        }
        #ytm-volume.ytm-muted #ytm-volume-label,
        #ytm-volume.ytm-muted #ytm-volume-slider { opacity: .5; }

        /* Small players: keep the time readable, shrink the slider first. */
        #movie_player.ytp-xsmall-width-mode #ytm-volume { gap: 6px; }
        #movie_player.ytp-xsmall-width-mode .ytp-volume-area { padding-right: 12px !important; }
        #movie_player.ytp-xsmall-width-mode #ytm-volume-label { font-size: 12px; }
        #movie_player.ytp-big-mode #ytm-volume-label { font-size: 15px; }
    `;

    function ensureStyle() {
        if (document.getElementById("ytm-style")) return;
        const style = document.createElement("style");
        style.id = "ytm-style";
        style.textContent = CSS;
        (document.head || document.documentElement).appendChild(style);
    }

    // ---- Player helpers ----------------------------------------------------
    const getPlayer = () => document.getElementById("movie_player");
    const getVideo = () => getPlayer()?.querySelector("video");

    function readVolume() {
        const player = getPlayer();
        if (player && typeof player.getVolume === "function") {
            return { volume: player.getVolume(), muted: !!player.isMuted?.() };
        }
        const video = getVideo();
        return video ? { volume: Math.round(video.volume * 100), muted: video.muted } : null;
    }

    function setVolume(percent) {
        const value = Math.min(100, Math.max(0, Math.round(percent)));
        const player = getPlayer();
        if (player && typeof player.setVolume === "function") {
            player.setVolume(value);
            if (value > 0) player.unMute?.();
        } else {
            const video = getVideo();
            if (!video) return;
            video.volume = value / 100;
            video.muted = value === 0;
        }
        render();
    }

    // ---- UI ----------------------------------------------------------------
    function render() {
        const root = document.getElementById("ytm-volume");
        const state = readVolume();
        if (!root || !state) return;
        const slider = root.querySelector("#ytm-volume-slider");
        const label = root.querySelector("#ytm-volume-label");
        const shown = state.muted ? 0 : state.volume;
        slider.value = shown;
        slider.style.setProperty("--ytm-fill", shown + "%");
        slider.setAttribute("aria-valuetext", state.muted ? "Muted" : shown + "%");
        label.textContent = shown + "%";
        root.classList.toggle("ytm-muted", state.muted);
    }

    function applySettings() {
        const root = document.getElementById("ytm-volume");
        if (!root) return;
        const slider = root.querySelector("#ytm-volume-slider");
        slider.classList.toggle("ytm-thumb-line", settings[THUMB_KEY] === "line");
        fit();
    }

    // Use the chosen width, but give space back when the player is too narrow
    // for the time display and the right-hand buttons to fit next to it.
    const GAP = 12;
    const MIN_FIT = 64;
    function fit() {
        const root = document.getElementById("ytm-volume");
        const player = getPlayer();
        if (!root || !player) return;
        root.style.setProperty("--ytm-width", settings[WIDTH_KEY] + "px");
        const left = player.querySelector(".ytp-left-controls");
        const right = player.querySelector(".ytp-right-controls");
        if (!left || !right) return;
        const lastLeft = [...left.children].reverse().find((el) => el.getBoundingClientRect().width > 0);
        if (!lastLeft) return;
        const overflow = lastLeft.getBoundingClientRect().right + GAP - right.getBoundingClientRect().left;
        if (overflow > 0) {
            const floor = Math.min(MIN_FIT, settings[WIDTH_KEY]);
            const width = Math.max(floor, settings[WIDTH_KEY] - Math.ceil(overflow));
            root.style.setProperty("--ytm-width", width + "px");
        }
    }

    function build() {
        const root = document.createElement("div");
        root.id = "ytm-volume";
        const slider = document.createElement("input");
        slider.type = "range";
        slider.id = "ytm-volume-slider";
        slider.min = "0";
        slider.max = "100";
        slider.step = "1";
        slider.setAttribute("aria-label", "Volume");
        const label = document.createElement("span");
        label.id = "ytm-volume-label";
        root.append(slider, label);

        slider.addEventListener("input", () => setVolume(Number(slider.value)));
        // Wheel over the slider: 1% per notch.
        root.addEventListener("wheel", (e) => {
            e.preventDefault();
            const state = readVolume();
            if (state) setVolume((state.muted ? 0 : state.volume) + (e.deltaY < 0 ? STEP : -STEP));
        }, { passive: false });
        return root;
    }

    let boundVideo = null;
    let observedPlayer = null;
    let fitQueued = false;
    const resizeObserver = new ResizeObserver(() => {
        if (fitQueued) return;
        fitQueued = true;
        requestAnimationFrame(() => { fitQueued = false; fit(); });
    });
    function inject() {
        ensureStyle();
        const player = getPlayer();
        const area = player?.querySelector(".ytp-volume-area");
        if (!area) return false;
        if (!area.querySelector("#ytm-volume")) {
            document.getElementById("ytm-volume")?.remove();
            area.appendChild(build());
        }
        applySettings();
        const video = getVideo();
        if (player && player !== observedPlayer) {
            resizeObserver.disconnect();
            resizeObserver.observe(player);
            observedPlayer = player;
        }
        if (video && video !== boundVideo) {
            boundVideo?.removeEventListener("volumechange", render);
            video.addEventListener("volumechange", render);
            boundVideo = video;
        }
        render();
        return true;
    }

    // ---- Keyboard: arrows change volume by 1% while the player is in use ---
    function isTyping(el) {
        return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) && el.id !== "ytm-volume-slider";
    }
    document.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
        if (e.ctrlKey || e.altKey || e.metaKey || isTyping(document.activeElement)) return;
        const player = getPlayer();
        const inPlayer = player && (player.contains(document.activeElement) || player.matches(":hover"));
        if (!inPlayer) return;
        const state = readVolume();
        if (!state) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        setVolume((state.muted ? 0 : state.volume) + (e.key === "ArrowUp" ? STEP : -STEP));
    }, { capture: true });

    // ---- Settings (written to <html> by settings.js) --------------------------
    function readSettings() {
        const ds = document.documentElement.dataset;
        if (ds.ytmWidth !== undefined) settings[WIDTH_KEY] = clampWidth(ds.ytmWidth);
        if (ds.ytmThumb !== undefined) settings[THUMB_KEY] = cleanThumb(ds.ytmThumb);
        applySettings();
    }
    readSettings();
    new MutationObserver(readSettings).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-ytm-width", "data-ytm-thumb"],
    });

    // ---- Lifecycle: YouTube is a single-page app that rebuilds the player ----
    let tries = 0;
    const retry = setInterval(() => {
        if (inject() || ++tries > 60) clearInterval(retry);
    }, 500);
    document.addEventListener("yt-navigate-finish", () => setTimeout(inject, 300));
    // The player sometimes re-renders its controls; re-attach if we were dropped.
    let queued = false;
    new MutationObserver(() => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => {
            queued = false;
            const area = getPlayer()?.querySelector(".ytp-volume-area");
            if (area && !area.querySelector("#ytm-volume")) inject();
        });
    }).observe(document.documentElement, { childList: true, subtree: true });
})();
