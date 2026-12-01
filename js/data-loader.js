/* Shared data loader, safe DOM utilities, theme manager, formatters, and math renderer. */

(function (global) {
  "use strict";

  const THEME_STORAGE_KEY = "da_theme";
  const SVG_NS = "http://www.w3.org/2000/svg";

  const ICON_PATHS = {
    sun: [
      { tag: "circle", attrs: { cx: "12", cy: "12", r: "4" } },
      { tag: "path", attrs: { d: "M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" } }
    ],
    moon: [
      { tag: "path", attrs: { d: "M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z" } }
    ],
    "arrow-right": [
      { tag: "path", attrs: { d: "M5 12h14M13 6l6 6-6 6" } }
    ],
    "arrow-left": [
      { tag: "path", attrs: { d: "M19 12H5M11 18l-6-6 6-6" } }
    ],
    external: [
      { tag: "path", attrs: { d: "M14 4h6v6M10 14L20 4M20 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5" } }
    ],
    download: [
      { tag: "path", attrs: { d: "M12 3v12M7 10l5 5 5-5M5 21h14" } }
    ],
    copy: [
      { tag: "rect", attrs: { x: "9", y: "9", width: "11", height: "11", rx: "2" } },
      { tag: "path", attrs: { d: "M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" } }
    ],
    check: [
      { tag: "path", attrs: { d: "M20 6L9 17l-5-5" } }
    ],
    close: [
      { tag: "path", attrs: { d: "M18 6L6 18M6 6l12 12" } }
    ],
    menu: [
      { tag: "path", attrs: { d: "M4 6h16M4 12h16M4 18h16" } }
    ],
    shield: [
      { tag: "path", attrs: { d: "M12 2l7 4v6c0 5-3.5 9-7 10-3.5-1-7-5-7-10V6l7-4Z" } }
    ],
    globe: [
      { tag: "circle", attrs: { cx: "12", cy: "12", r: "9" } },
      { tag: "path", attrs: { d: "M3 12h18" } },
      { tag: "path", attrs: { d: "M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z" } }
    ],
    compass: [
      { tag: "circle", attrs: { cx: "12", cy: "12", r: "9" } },
      { tag: "path", attrs: { d: "M15.5 8.5l-2 5-5 2 2-5 5-2Z" } }
    ],
    database: [
      { tag: "ellipse", attrs: { cx: "12", cy: "5.5", rx: "8", ry: "2.8" } },
      { tag: "path", attrs: { d: "M4 5.5v13c0 1.55 3.58 2.8 8 2.8s8-1.25 8-2.8v-13" } },
      { tag: "path", attrs: { d: "M4 12c0 1.55 3.58 2.8 8 2.8s8-1.25 8-2.8" } }
    ],
    sigma: [
      { tag: "path", attrs: { d: "M18 5H6l6.5 7L6 19h12" } }
    ],
    chart: [
      { tag: "path", attrs: { d: "M4 4v16h16" } },
      { tag: "path", attrs: { d: "M8 16v-5M12 16V8M16 16v-3" } }
    ],
    book: [
      { tag: "path", attrs: { d: "M4 5a2 2 0 0 1 2-2h13v14H6a2 2 0 0 0-2 2V5Z" } },
      { tag: "path", attrs: { d: "M4 19a2 2 0 0 0 2 2h13v-4" } }
    ],
    layers: [
      { tag: "path", attrs: { d: "M12 3l9 5-9 5-9-5 9-5Z" } },
      { tag: "path", attrs: { d: "M3 12.5l9 5 9-5" } },
      { tag: "path", attrs: { d: "M3 16.5l9 5 9-5" } }
    ],
    "chevron-down": [
      { tag: "path", attrs: { d: "M6 9l6 6 6-6" } }
    ],
    "chevron-left": [
      { tag: "path", attrs: { d: "M15 6l-6 6 6 6" } }
    ],
    "chevron-right": [
      { tag: "path", attrs: { d: "M9 6l6 6-6 6" } }
    ],
    info: [
      { tag: "circle", attrs: { cx: "12", cy: "12", r: "9" } },
      { tag: "path", attrs: { d: "M12 11v5" } },
      { tag: "path", attrs: { d: "M12 8h.01" } }
    ],
    "alert-circle": [
      { tag: "circle", attrs: { cx: "12", cy: "12", r: "9" } },
      { tag: "path", attrs: { d: "M12 7.5v5" } },
      { tag: "path", attrs: { d: "M12 16h.01" } }
    ],
    target: [
      { tag: "circle", attrs: { cx: "12", cy: "12", r: "9" } },
      { tag: "circle", attrs: { cx: "12", cy: "12", r: "5" } },
      { tag: "circle", attrs: { cx: "12", cy: "12", r: "1" } }
    ],
    sliders: [
      { tag: "path", attrs: { d: "M4 6h8M16 6h4M4 12h2M10 12h10M4 18h10M18 18h2" } },
      { tag: "circle", attrs: { cx: "14", cy: "6", r: "2" } },
      { tag: "circle", attrs: { cx: "8", cy: "12", r: "2" } },
      { tag: "circle", attrs: { cx: "16", cy: "18", r: "2" } }
    ],
    code: [
      { tag: "path", attrs: { d: "M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" } }
    ],
    users: [
      { tag: "path", attrs: { d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" } },
      { tag: "circle", attrs: { cx: "9", cy: "7", r: "4" } },
      { tag: "path", attrs: { d: "M22 21v-2a4 4 0 0 0-3-3.87" } },
      { tag: "path", attrs: { d: "M16 3.13a4 4 0 0 1 0 7.75" } }
    ],
    repeat: [
      { tag: "path", attrs: { d: "M17 2l4 4-4 4" } },
      { tag: "path", attrs: { d: "M3 11v-1a4 4 0 0 1 4-4h14" } },
      { tag: "path", attrs: { d: "M7 22l-4-4 4-4" } },
      { tag: "path", attrs: { d: "M21 13v1a4 4 0 0 1-4 4H3" } }
    ],
    wallet: [
      { tag: "path", attrs: { d: "M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5" } },
      { tag: "path", attrs: { d: "M16 12h5v4h-5a2 2 0 0 1 0-4Z" } }
    ],
    percent: [
      { tag: "path", attrs: { d: "M19 5L5 19" } },
      { tag: "circle", attrs: { cx: "6.5", cy: "6.5", r: "2.5" } },
      { tag: "circle", attrs: { cx: "17.5", cy: "17.5", r: "2.5" } }
    ],
    "trending-up": [
      { tag: "path", attrs: { d: "M22 7l-8.5 8.5-5-5L2 17" } },
      { tag: "path", attrs: { d: "M16 7h6v6" } }
    ],
    "trending-down": [
      { tag: "path", attrs: { d: "M22 17l-8.5-8.5-5 5L2 7" } },
      { tag: "path", attrs: { d: "M16 17h6v-6" } }
    ],
    "shield-check": [
      { tag: "path", attrs: { d: "M12 2l7 4v6c0 5-3.5 9-7 10-3.5-1-7-5-7-10V6l7-4Z" } },
      { tag: "path", attrs: { d: "M9 12l2 2 4-4" } }
    ],
    gauge: [
      { tag: "path", attrs: { d: "M12 14l4-4" } },
      { tag: "path", attrs: { d: "M3.34 19a10 10 0 1 1 17.32 0" } },
      { tag: "circle", attrs: { cx: "12", cy: "14", r: "1.5" } }
    ],
    pie: [
      { tag: "path", attrs: { d: "M21.21 15.89A10 10 0 1 1 8 2.83" } },
      { tag: "path", attrs: { d: "M22 12A10 10 0 0 0 12 2v10Z" } }
    ],
    grid: [
      { tag: "rect", attrs: { x: "3", y: "3", width: "7", height: "7", rx: "1" } },
      { tag: "rect", attrs: { x: "14", y: "3", width: "7", height: "7", rx: "1" } },
      { tag: "rect", attrs: { x: "3", y: "14", width: "7", height: "7", rx: "1" } },
      { tag: "rect", attrs: { x: "14", y: "14", width: "7", height: "7", rx: "1" } }
    ],
    filter: [
      { tag: "path", attrs: { d: "M3 4h18l-7 8.5V19l-4 2v-8.5L3 4Z" } }
    ],
    link: [
      { tag: "path", attrs: { d: "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" } },
      { tag: "path", attrs: { d: "M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" } }
    ],
    maximize: [
      { tag: "path", attrs: { d: "M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" } }
    ],
    minimize: [
      { tag: "path", attrs: { d: "M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7" } }
    ],
    activity: [
      { tag: "path", attrs: { d: "M22 12h-4l-3 9L9 3l-3 9H2" } }
    ],
    coins: [
      { tag: "circle", attrs: { cx: "8", cy: "8", r: "6" } },
      { tag: "path", attrs: { d: "M18.09 10.37A6 6 0 1 1 10.34 18" } },
      { tag: "path", attrs: { d: "M7 6h1v4" } },
      { tag: "path", attrs: { d: "M16.71 13.88l.7.71-2.82 2.82" } }
    ],
    scale: [
      { tag: "path", attrs: { d: "M12 3v18M5 21h14M3 7h18" } },
      { tag: "path", attrs: { d: "M6 7L3 14a3 3 0 0 0 6 0L6 7Z" } },
      { tag: "path", attrs: { d: "M18 7l-3 7a3 3 0 0 0 6 0l-3-7Z" } }
    ]
  };

  const TEX_SYMBOLS = {
    chi: "\u03c7",
    mu: "\u03bc",
    Sigma: "\u03a3",
    sigma: "\u03c3",
    lambda: "\u03bb",
    Phi: "\u03a6",
    tau: "\u03c4",
    theta: "\u03b8",
    rho: "\u03c1",
    Pi: "\u03a0",
    alpha: "\u03b1",
    beta: "\u03b2",
    delta: "\u03b4",
    Delta: "\u0394",
    eta: "\u03b7",
    prod: "\u220f",
    sum: "\u2211",
    in: "\u2208",
    pm: "\u00b1",
    times: "\u00d7",
    cdot: "\u00b7",
    approx: "\u2248",
    le: "\u2264",
    ge: "\u2265",
    sim: "\u223c",
    mid: "|",
    top: "\u22a4",
    ln: "ln",
    log: "log",
    max: "max",
    min: "min",
    exp: "exp",
    quad: "\u2003",
    ",": "\u2009",
    ";": "\u2004",
    "!": "",
    "%": "%",
    "{": "{",
    "}": "}",
    "|": "\u2016"
  };

  /**
   * Load unified portfolio payload from window.PORTFOLIO_DATA or data/portfolio_data.json.
   * Supports dual-mode static execution under both file:// and http://.
   * @returns {Promise<Object>}
   */
  function loadPortfolioData() {
    if (global.PORTFOLIO_DATA && typeof global.PORTFOLIO_DATA === "object") {
      return Promise.resolve(global.PORTFOLIO_DATA);
    }
    if (typeof fetch !== "function") {
      return Promise.reject(new Error("Portfolio data unavailable and fetch() is not supported."));
    }
    return fetch("data/portfolio_data.json", { cache: "no-store" })
      .then(function (response) {
        if (!response.ok) {
          throw new Error("Failed to fetch data/portfolio_data.json (HTTP " + response.status + ")");
        }
        return response.json();
      })
      .then(function (payload) {
        global.PORTFOLIO_DATA = payload;
        return payload;
      });
  }

  /**
   * Safely set textContent on an element.
   * @param {Element|null} el
   * @param {*} text
   */
  function setText(el, text) {
    if (!el) return;
    el.textContent = text === null || text === undefined ? "" : String(text);
  }

  /**
   * Remove all child nodes from an element safely.
   * @param {Element|null} el
   */
  function clearEl(el) {
    if (!el) return;
    while (el.firstChild) {
      el.removeChild(el.firstChild);
    }
  }

  /**
   * Create a DOM element using safe text/attribute assignment (never raw HTML strings).
   * @param {string} tag
   * @param {Object} [options]
   * @returns {HTMLElement}
   */
  function createEl(tag, options) {
    const opts = options || {};
    const el = document.createElement(tag);
    if (opts.className) {
      el.className = opts.className;
    }
    if (opts.text !== undefined && opts.text !== null) {
      el.textContent = String(opts.text);
    }
    if (opts.attrs) {
      Object.keys(opts.attrs).forEach(function (key) {
        const val = opts.attrs[key];
        if (val !== undefined && val !== null) {
          el.setAttribute(key, String(val));
        }
      });
    }
    if (opts.dataset) {
      Object.keys(opts.dataset).forEach(function (key) {
        if (opts.dataset[key] !== undefined && opts.dataset[key] !== null) {
          el.dataset[key] = String(opts.dataset[key]);
        }
      });
    }
    if (Array.isArray(opts.children)) {
      opts.children.forEach(function (child) {
        if (child !== null && child !== undefined) {
          el.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
        }
      });
    }
    return el;
  }

  /**
   * Build a small static SVG icon using DOM SVG namespace APIs.
   * @param {string} name
   * @param {string} [extraClass]
   * @returns {SVGElement}
   */
  function createSvgIcon(name, extraClass) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", extraClass ? "icon-svg " + extraClass : "icon-svg");
    const shapes = ICON_PATHS[name] || ICON_PATHS["arrow-right"];
    shapes.forEach(function (shape) {
      const node = document.createElementNS(SVG_NS, shape.tag);
      Object.keys(shape.attrs).forEach(function (k) {
        node.setAttribute(k, shape.attrs[k]);
      });
      svg.appendChild(node);
    });
    return svg;
  }

  /**
   * Read persisted UI theme ("light" | "dark"), defaulting to light.
   * @returns {"light"|"dark"}
   */
  function getActiveTheme() {
    try {
      const stored = global.localStorage && global.localStorage.getItem(THEME_STORAGE_KEY);
      if (stored === "dark" || stored === "light") {
        return stored;
      }
    } catch (_err) {
      // Ignore storage access restriction under locked-down privacy modes.
    }
    return "light";
  }

  /**
   * Apply light or dark theme attribute onto <html> and persist preference.
   * @param {"light"|"dark"} theme
   * @returns {"light"|"dark"}
   */
  function applyTheme(theme) {
    const normalized = theme === "dark" ? "dark" : "light";
    if (typeof document !== "undefined" && document.documentElement) {
      document.documentElement.dataset.theme = normalized;
    }
    try {
      if (global.localStorage) {
        global.localStorage.setItem(THEME_STORAGE_KEY, normalized);
      }
    } catch (_err) {
      // Ignore storage errors safely.
    }
    return normalized;
  }

  function getLang() {
    if (global.PortfolioI18n && typeof global.PortfolioI18n.getActiveLang === "function") {
      return global.PortfolioI18n.getActiveLang();
    }
    return "en";
  }

  function updateThemeButton(buttonEl, theme) {
    if (!buttonEl) return;
    clearEl(buttonEl);
    const isDark = theme === "dark";
    const I = global.PortfolioI18n;
    const lang = getLang();
    const labelText = I && typeof I.t === "function"
      ? I.t(isDark ? "common.light" : "common.dark", lang)
      : (isDark ? "Light" : "Dark");
    const ariaText = I && typeof I.t === "function"
      ? I.t(isDark ? "common.theme_to_light" : "common.theme_to_dark", lang)
      : (isDark ? "Switch to light mode" : "Switch to dark mode");
    buttonEl.setAttribute("aria-pressed", isDark ? "true" : "false");
    buttonEl.setAttribute("aria-label", ariaText);
    buttonEl.appendChild(createSvgIcon(isDark ? "sun" : "moon"));
    buttonEl.appendChild(createEl("span", { text: labelText }));
  }

  /**
   * Wire theme toggle button and trigger optional redraw callback when theme flips.
   * @param {HTMLElement|null} buttonEl
   * @param {Function} [onThemeChange]
   * @returns {"light"|"dark"}
   */
  function initThemeToggle(buttonEl, onThemeChange) {
    let current = applyTheme(getActiveTheme());
    updateThemeButton(buttonEl, current);
    if (buttonEl) {
      buttonEl.addEventListener("click", function () {
        current = applyTheme(current === "dark" ? "light" : "dark");
        updateThemeButton(buttonEl, current);
        if (typeof onThemeChange === "function") {
          onThemeChange(current);
        }
      });
    }
    return current;
  }

  /**
   * Wire responsive mobile navbar drawer toggle.
   * @param {HTMLElement|null} toggleBtn
   * @param {HTMLElement|null} navLinks
   */
  function initMobileMenu(toggleBtn, navLinks) {
    if (!toggleBtn || !navLinks) return;
    toggleBtn.addEventListener("click", function () {
      const open = navLinks.classList.toggle("is-open");
      toggleBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    navLinks.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        navLinks.classList.remove("is-open");
        toggleBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  /**
   * Format integer or float numbers cleanly with active locale grouping.
   * @param {number} value
   * @param {number} [decimals=0]
   * @returns {string}
   */
  function formatNumber(value, decimals) {
    if (global.PortfolioI18n && typeof global.PortfolioI18n.formatNumber === "function") {
      return global.PortfolioI18n.formatNumber(value, decimals, getLang());
    }
    const num = Number(value);
    if (!Number.isFinite(num)) return "—";
    const d = typeof decimals === "number" ? decimals : 0;
    return num.toLocaleString("en-US", {
      minimumFractionDigits: d,
      maximumFractionDigits: d
    });
  }

  /**
   * Format IDR amounts in compact human-readable tiers localized by active language.
   * @param {number} value
   * @returns {string}
   */
  function formatIdrCompact(value) {
    if (global.PortfolioI18n && typeof global.PortfolioI18n.formatIdrCompact === "function") {
      return global.PortfolioI18n.formatIdrCompact(value, getLang());
    }
    const num = Number(value);
    if (!Number.isFinite(num)) return "—";
    const sign = num < 0 ? "-" : "";
    const abs = Math.abs(num);
    if (abs >= 1e9) {
      return sign + "Rp " + (abs / 1e9).toFixed(2) + "B";
    }
    if (abs >= 1e6) {
      return sign + "Rp " + (abs / 1e6).toFixed(2) + "M";
    }
    return sign + "Rp " + Math.round(abs).toLocaleString("en-US");
  }

  /**
   * Format percentage value with configurable precision.
   * @param {number} value
   * @param {number} [decimals=2]
   * @returns {string}
   */
  function formatPct(value, decimals) {
    if (global.PortfolioI18n && typeof global.PortfolioI18n.formatPct === "function") {
      return global.PortfolioI18n.formatPct(value, decimals, getLang());
    }
    const num = Number(value);
    if (!Number.isFinite(num)) return "—";
    const d = typeof decimals === "number" ? decimals : 2;
    return num.toFixed(d) + "%";
  }

  /**
   * Classify case study data provenance for visible transparency badges and banners.
   * @param {Object} caseStudy
   * @returns {{badgeText: string, toneClass: string, explanation: string}}
   */
  function getProvenanceInfo(caseStudy) {
    const mode = (caseStudy && caseStudy.data_source_mode) || "synthetic_calibrated";
    const label = (caseStudy && caseStudy.data_provenance) || "Statistically Calibrated Synthetic Benchmark";
    const isId = getLang() === "id";
    if (mode === "live_yahoo_idx") {
      return {
        badgeText: isId ? "Data Pasar IDX Nyata (Yahoo Finance)" : label,
        toneClass: "provenance-live",
        explanation: isId
          ? "Harga penutupan harian (adjusted-close) untuk 6 saham blue-chip IDX yang diambil dari Yahoo Finance Chart API dengan paritas snapshot offline deterministik."
          : "Aligned daily adjusted-close prices for 6 IDX blue-chip tickers sourced via Yahoo Finance Chart API with deterministic offline snapshot parity."
      };
    }
    if (mode === "cached_idx_snapshot" || mode === "cached_snapshot") {
      return {
        badgeText: isId ? "Snapshot Historis Pasar IDX Tersimpan" : label,
        toneClass: "provenance-cached",
        explanation: isId
          ? "Snapshot historis harga penutupan harian saham IDX yang tersimpan dan terverifikasi secara reproduksibel di repositori."
          : "Reproducible cached historical IDX daily adjusted-close market snapshot verified in-repository."
      };
    }
    return {
      badgeText: isId ? "Benchmark Sintetis Terkalibrasi Statistik" : label,
      toneClass: "provenance-synthetic",
      explanation: isId
        ? "Dataset benchmark sintetis terkalibrasi statistik yang dihasilkan secara deterministik oleh pipeline Python & SQLite — bukan data rahasia perusahaan nyata."
        : "Statistically calibrated synthetic benchmark generated deterministically from seeded Python & SQLite pipelines — never misrepresented as proprietary company records."
    };
  }

  /* ------------------------------------------------------------------------ */
  /* Safe Recursive TeX-to-DOM Math Expression Renderer                       */
  /* ------------------------------------------------------------------------ */

  function tokenizeTex(src) {
    const tokens = [];
    let i = 0;
    while (i < src.length) {
      const ch = src[i];
      if (/\s/.test(ch)) {
        while (i < src.length && /\s/.test(src[i])) {
          i += 1;
        }
        tokens.push({ type: "space", value: " " });
        continue;
      }
      if (ch === "\\") {
        const next = src[i + 1];
        if (next && !/[a-zA-Z]/.test(next)) {
          tokens.push({ type: "cmd", value: next });
          i += 2;
        } else {
          let j = i + 1;
          while (j < src.length && /[a-zA-Z]/.test(src[j])) {
            j += 1;
          }
          tokens.push({ type: "cmd", value: src.slice(i + 1, j) });
          i = j;
        }
        continue;
      }
      if (ch === "{" || ch === "}" || ch === "^" || ch === "_") {
        tokens.push({ type: ch, value: ch });
        i += 1;
        continue;
      }
      let j = i + 1;
      while (j < src.length && !/[\s\\{}^_]/.test(src[j])) {
        j += 1;
      }
      tokens.push({ type: "text", value: src.slice(i, j) });
      i = j;
    }
    return tokens;
  }

  function appendMathText(container, text) {
    if (!text) return;
    container.appendChild(document.createTextNode(text));
  }

  function renderTexNodes(tokens, state, container, stopOnBrace) {
    while (state.pos < tokens.length) {
      const tok = tokens[state.pos];
      if (stopOnBrace && tok.type === "}") {
        state.pos += 1;
        return;
      }
      if (tok.type === "space") {
        state.pos += 1;
        continue;
      }
      if (tok.type === "{") {
        state.pos += 1;
        const group = document.createElement("span");
        renderTexNodes(tokens, state, group, true);
        attachScripts(tokens, state, group);
        container.appendChild(group);
        continue;
      }
      if (tok.type === "^" || tok.type === "_") {
        const prev = container.lastChild || document.createElement("span");
        if (!prev.parentNode) container.appendChild(prev);
        attachScripts(tokens, state, prev);
        continue;
      }
      const node = renderSingleTexToken(tokens, state);
      if (node) {
        attachScripts(tokens, state, node);
        container.appendChild(node);
      }
    }
  }

  function readTexArg(tokens, state) {
    while (state.pos < tokens.length && tokens[state.pos].type === "space") {
      state.pos += 1;
    }
    const holder = document.createElement("span");
    if (state.pos >= tokens.length) return holder;
    const next = tokens[state.pos];
    if (next.type === "{") {
      state.pos += 1;
      renderTexNodes(tokens, state, holder, true);
      return holder;
    }
    const single = renderSingleTexToken(tokens, state);
    if (single) holder.appendChild(single);
    return holder;
  }

  function readRawTextGroup(tokens, state) {
    if (state.pos >= tokens.length || tokens[state.pos].type !== "{") {
      return "";
    }
    state.pos += 1;
    let out = "";
    let depth = 1;
    while (state.pos < tokens.length && depth > 0) {
      const tok = tokens[state.pos];
      state.pos += 1;
      if (tok.type === "{") depth += 1;
      else if (tok.type === "}") depth -= 1;
      else if (tok.type === "space") out += " ";
      else if (tok.type === "cmd") out += TEX_SYMBOLS[tok.value] !== undefined ? TEX_SYMBOLS[tok.value] : tok.value;
      else out += tok.value;
    }
    return out;
  }

  function renderSingleTexToken(tokens, state) {
    const tok = tokens[state.pos];
    state.pos += 1;
    if (!tok) return null;

    if (tok.type === "text") {
      return createEl("span", { text: tok.value });
    }

    const cmd = tok.value;
    if (cmd === "left" || cmd === "right") {
      if (state.pos < tokens.length) {
        const delim = tokens[state.pos];
        state.pos += 1;
        const ch = delim.type === "cmd" ? (TEX_SYMBOLS[delim.value] || delim.value) : delim.value;
        if (ch === ".") return createEl("span", { text: "" });
        return createEl("span", { text: ch });
      }
      return createEl("span", { text: "" });
    }
    if (cmd === "frac") {
      const num = readTexArg(tokens, state);
      const den = readTexArg(tokens, state);
      return createEl("span", {
        className: "math-frac",
        children: [
          createEl("span", { className: "math-frac-num", children: [num] }),
          createEl("span", { className: "math-frac-den", children: [den] })
        ]
      });
    }
    if (cmd === "sqrt") {
      const body = readTexArg(tokens, state);
      return createEl("span", {
        className: "math-sqrt",
        children: [
          createEl("span", { text: "\u221a" }),
          createEl("span", { className: "math-sqrt-body", children: [body] })
        ]
      });
    }
    if (cmd === "hat" || cmd === "widehat") {
      const target = readTexArg(tokens, state);
      target.className = "math-hat";
      return createEl("span", { children: [target] });
    }
    if (cmd === "bar") {
      const target = readTexArg(tokens, state);
      target.className = "math-bar";
      return createEl("span", { children: [target] });
    }
    if (cmd === "mathrm" || cmd === "mathbf" || cmd === "mathbb" || cmd === "mathcal") {
      const inner = readTexArg(tokens, state);
      if (cmd === "mathbf") inner.style.fontWeight = "700";
      if (cmd === "mathrm") inner.style.fontStyle = "normal";
      return inner;
    }
    if (cmd === "text") {
      const raw = readRawTextGroup(tokens, state);
      return createEl("span", { text: " " + raw.trim() + " " });
    }
    if (TEX_SYMBOLS[cmd] !== undefined) {
      return createEl("span", { text: TEX_SYMBOLS[cmd] });
    }
    return createEl("span", { text: cmd });
  }

  function attachScripts(tokens, state, targetNode) {
    while (state.pos < tokens.length && (tokens[state.pos].type === "^" || tokens[state.pos].type === "_")) {
      const scriptType = tokens[state.pos].type;
      state.pos += 1;
      const arg = readTexArg(tokens, state);
      const tag = scriptType === "^" ? "sup" : "sub";
      const el = document.createElement(tag);
      el.appendChild(arg);
      if (targetNode.nodeType === 1) {
        targetNode.appendChild(el);
      } else {
        appendMathText(el, "");
      }
    }
  }

  /**
   * Convert a LaTeX math string into clean DOM nodes without innerHTML.
   * @param {string} texString
   * @returns {HTMLElement}
   */
  function renderMathFormula(texString) {
    const wrapper = createEl("span", { className: "math-expr" });
    if (!texString) return wrapper;
    const tokens = tokenizeTex(String(texString));
    const state = { pos: 0 };
    renderTexNodes(tokens, state, wrapper, false);
    return wrapper;
  }

  const api = {
    loadPortfolioData: loadPortfolioData,
    setText: setText,
    clearEl: clearEl,
    createEl: createEl,
    createSvgIcon: createSvgIcon,
    getActiveTheme: getActiveTheme,
    applyTheme: applyTheme,
    updateThemeButton: updateThemeButton,
    initThemeToggle: initThemeToggle,
    getLang: getLang,
    initMobileMenu: initMobileMenu,
    formatNumber: formatNumber,
    formatIdrCompact: formatIdrCompact,
    formatPct: formatPct,
    getProvenanceInfo: getProvenanceInfo,
    renderMathFormula: renderMathFormula
  };

  global.loadPortfolioData = loadPortfolioData;
  global.PortfolioLoader = api;
})(typeof window !== "undefined" ? window : globalThis);
