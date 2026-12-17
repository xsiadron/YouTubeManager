// Isolated-world helper: reads the settings from chrome.storage and hands them
// to index.js (which runs in the page so it can use YouTube's player API)
// through attributes on <html>. player-style.css keys off data-ytm-style.
(function () {
    "use strict";
    const STYLE_KEY = "playerStyle";
    const NOTICE_SEEN_KEY = "styleNoticeSeen";
    const DEFAULTS = { sliderWidth: 120, thumbStyle: "circle", [STYLE_KEY]: "glass" };
    const root = document.documentElement;
    const write = (s) => {
        if (s.sliderWidth !== undefined) root.dataset.ytmWidth = String(s.sliderWidth);
        if (s.thumbStyle !== undefined) root.dataset.ytmThumb = String(s.thumbStyle);
        if (s[STYLE_KEY] !== undefined) root.dataset.ytmStyle = s[STYLE_KEY] === "classic" ? "classic" : "glass";
    };
    chrome.storage.local.get(DEFAULTS, write);
    chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== "local") return;
        const next = {};
        for (const key of Object.keys(DEFAULTS)) if (changes[key]) next[key] = changes[key].newValue ?? DEFAULTS[key];
        write(next);
    });

    // ---- One-time notice: the player now uses Glass ------------------------
    // Shown once to everyone who never picked a style themselves, saying how
    // to switch to Classic. It is our own node on <body>, outside YouTube.
    const NOTICE_ID = "ytm-notice";
    const NOTICE_DELAY_MS = 1500;
    const NOTICE_CONFIRM_MS = 6000;

    function button(label, className, onClick) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = className;
        b.textContent = label;
        b.addEventListener("click", onClick);
        return b;
    }

    function close(notice) {
        notice.classList.remove("ytm-notice-visible");
        setTimeout(() => notice.remove(), 300);
    }

    // Brand row, so it is clear the notice comes from the extension, not YouTube.
    function brand() {
        const row = document.createElement("div");
        row.className = "ytm-notice-brand";
        const logo = document.createElement("img");
        logo.src = chrome.runtime.getURL("icon.png");
        logo.alt = "";
        const name = document.createElement("span");
        name.textContent = "YouTube Manager";
        const tag = document.createElement("span");
        tag.className = "ytm-notice-tag";
        tag.textContent = "Extension";
        row.append(logo, name, tag);
        return row;
    }

    function render(notice, { title, text, actions }) {
        const heading = document.createElement("p");
        heading.className = "ytm-notice-title";
        heading.textContent = title;
        const body = document.createElement("p");
        body.className = "ytm-notice-text";
        body.textContent = text;
        const row = document.createElement("div");
        row.className = "ytm-notice-actions";
        row.append(...actions);
        notice.replaceChildren(brand(), heading, body, row);
    }

    function showNotice() {
        if (document.getElementById(NOTICE_ID) || !document.body) return;
        // Seen once it appears: not shown again on the next page load.
        chrome.storage.local.set({ [NOTICE_SEEN_KEY]: true });

        const notice = document.createElement("div");
        notice.id = NOTICE_ID;
        notice.setAttribute("role", "status");
        notice.setAttribute("aria-label", "YouTube Manager extension");

        let closeTimer = null;
        const intro = () =>
            render(notice, {
                title: "New look: Glass player controls",
                text: "Buttons and menus now blur the video behind them, so text stays readable. Prefer solid backgrounds? Switch to Classic anytime in the extension popup.",
                actions: [
                    button("Switch to Classic", "ytm-notice-secondary", toClassic),
                    button("Keep Glass", "ytm-notice-primary", () => {
                        chrome.storage.local.set({ [STYLE_KEY]: "glass" });
                        close(notice);
                    }),
                ],
            });

        function toClassic() {
            chrome.storage.local.set({ [STYLE_KEY]: "classic" });
            render(notice, {
                title: "Switched to Classic",
                text: "You can change the style anytime in the extension popup.",
                actions: [
                    button("Undo", "ytm-notice-secondary", () => {
                        clearTimeout(closeTimer);
                        chrome.storage.local.remove(STYLE_KEY);
                        intro();
                    }),
                    button("Done", "ytm-notice-primary", () => {
                        clearTimeout(closeTimer);
                        close(notice);
                    }),
                ],
            });
            closeTimer = setTimeout(() => close(notice), NOTICE_CONFIRM_MS);
        }

        intro();
        document.body.appendChild(notice);
        requestAnimationFrame(() => requestAnimationFrame(() => notice.classList.add("ytm-notice-visible")));
    }

    chrome.storage.local.get([STYLE_KEY, NOTICE_SEEN_KEY], (res) => {
        if (res[STYLE_KEY] || res[NOTICE_SEEN_KEY]) return;
        const start = () => setTimeout(showNotice, NOTICE_DELAY_MS);
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
        else start();
    });
})();
