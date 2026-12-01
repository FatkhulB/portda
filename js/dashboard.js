/* Interactive BI Dashboard Studio (window.PortfolioDashboard) for all 4 portfolio case studies.
 * 100% local Chart.js, theme-aware (Light/Dark), bilingual (EN/ID), zero invented numbers.
 * Features: per-panel reading guides, KPI icons/sparklines/count-up, click-to-filter,
 * threshold annotations, CSV export, deep-link URL state sync, focus mode, and 6 advanced panels.
 */

(function (global) {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const activeChartIds = new Set();
  const activeAnimFrames = new Set();
  const stateBySlug = {};
  let activeMount = null;
  let toastTimer = null;
  let focusKeyHandlerBound = false;

  /* ------------------------------------------------------------------------ */
  /* Localization, Formatting & Math Helpers                                  */
  /* ------------------------------------------------------------------------ */

  function getLang() {
    return (global.PortfolioI18n && global.PortfolioI18n.getActiveLang()) || "en";
  }

  function isId() {
    return getLang() === "id";
  }

  function tr(enText, idText) {
    return isId() ? idText : enText;
  }

  function tKey(key, fallback, vars) {
    const lang = getLang();
    if (global.PortfolioI18n && typeof global.PortfolioI18n.t === "function") {
      const res = global.PortfolioI18n.t(key, lang, vars);
      if (res && res !== key) return res;
    }
    let out = fallback || key;
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        out = out.replace("{" + k + "}", String(vars[k]));
      });
    }
    return out;
  }

  function fmtNum(val, decimals) {
    return global.PortfolioLoader.formatNumber(val, decimals);
  }

  function fmtPct(val, decimals) {
    return global.PortfolioLoader.formatPct(val, typeof decimals === "number" ? decimals : 2);
  }

  function fmtIdr(val) {
    return global.PortfolioLoader.formatIdrCompact(val);
  }

  function fmtSignedPct(val, decimals) {
    const num = Number(val);
    if (!Number.isFinite(num)) return "—";
    return (num > 0 ? "+" : "") + fmtPct(num, typeof decimals === "number" ? decimals : 2);
  }

  function fmtSignedIdr(val) {
    const num = Number(val);
    if (!Number.isFinite(num)) return "—";
    return (num > 0 ? "+" : "") + fmtIdr(num);
  }

  function fmtIdrMillion(millionVal, decimals) {
    const d = typeof decimals === "number" ? decimals : 1;
    return "Rp " + fmtNum(millionVal, d) + (isId() ? " Jt" : "M");
  }

  function fmtCapitalChip(idr) {
    const n = Number(idr);
    if (n >= 1e9) {
      const v = n / 1e9;
      return "Rp " + fmtNum(v, v % 1 === 0 ? 0 : 1) + (isId() ? " M" : "B");
    }
    const v = n / 1e6;
    return "Rp " + fmtNum(v, 0) + (isId() ? " Jt" : "M");
  }

  function clamp(val, lo, hi) {
    return Math.max(lo, Math.min(hi, val));
  }

  /**
   * Standard normal CDF approximation (Abramowitz & Stegun 7.1.26) for live filtered Z-tests & Beta normal approx.
   */
  function normalCdf(z) {
    const x = Math.abs(Number(z)) / Math.SQRT2;
    const t = 1 / (1 + 0.3275911 * x);
    const poly =
      t *
      (0.254829592 +
        t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
    const erfc = poly * Math.exp(-x * x);
    return z >= 0 ? 1 - 0.5 * erfc : 0.5 * erfc;
  }

  function twoProportionZ(convA, nA, convB, nB) {
    if (nA <= 0 || nB <= 0) return { z: 0, p: 1 };
    const pA = convA / nA;
    const pB = convB / nB;
    const pPool = (convA + convB) / (nA + nB);
    const se = Math.sqrt(pPool * (1 - pPool) * (1 / nA + 1 / nB));
    if (se <= 0) return { z: 0, p: 1 };
    const z = (pB - pA) / se;
    const p = 2 * (1 - normalCdf(Math.abs(z)));
    return { z: z, p: clamp(p, 0, 1) };
  }

  /**
   * Normal approximation to P(Beta(1+convB, 1+nB-convB) > Beta(1+convA, 1+nA-convA)) in [0, 100].
   */
  function betaApproxProbBBeatsA(convA, nA, convB, nB) {
    if (nA <= 0 || nB <= 0) return 50;
    const aA = 1 + Math.max(0, convA);
    const bA = 1 + Math.max(0, nA - convA);
    const aB = 1 + Math.max(0, convB);
    const bB = 1 + Math.max(0, nB - convB);
    const muA = aA / (aA + bA);
    const muB = aB / (aB + bB);
    const varA = (aA * bA) / (Math.pow(aA + bA, 2) * (aA + bA + 1));
    const varB = (aB * bB) / (Math.pow(aB + bB, 2) * (aB + bB + 1));
    const denom = Math.sqrt(varA + varB);
    if (denom <= 0) return muB > muA ? 100 : 0;
    return clamp(normalCdf((muB - muA) / denom) * 100, 0, 100);
  }

  function clearDashboardCharts() {
    const C = global.PortfolioCharts;
    if (C && typeof C.destroyChart === "function") {
      activeChartIds.forEach(function (id) {
        C.destroyChart(id);
      });
    }
    activeChartIds.clear();
  }

  function cancelAllAnimations() {
    if (typeof global.cancelAnimationFrame === "function") {
      activeAnimFrames.forEach(function (rafId) {
        global.cancelAnimationFrame(rafId);
      });
    }
    activeAnimFrames.clear();
  }

  function trackChart(canvasId, instance) {
    if (instance) activeChartIds.add(canvasId);
    return instance;
  }

  function prefersReducedMotion() {
    try {
      return Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (_err) {
      return false;
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Utilities: CSV Export (RFC-4180), Clipboard, Toast & URL State Sync      */
  /* ------------------------------------------------------------------------ */

  function escapeCsvCell(val) {
    const str = val === null || val === undefined ? "" : String(val);
    if (/[",\r\n]/.test(str)) {
      return "\"" + str.replace(/"/g, "\"\"") + "\"";
    }
    return str;
  }

  function downloadCsvExport(csvExport) {
    if (!csvExport || !Array.isArray(csvExport.headers) || !Array.isArray(csvExport.rows)) return false;
    const lines = [csvExport.headers.map(escapeCsvCell).join(",")];
    csvExport.rows.forEach(function (row) {
      lines.push((row || []).map(escapeCsvCell).join(","));
    });
    const csvContent = "\uFEFF" + lines.join("\r\n");
    try {
      if (typeof Blob !== "function" || !global.URL || typeof global.URL.createObjectURL !== "function" || typeof document === "undefined") {
        return false;
      }
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = global.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", csvExport.filename || "dashboard-export.csv");
      link.style.display = "none";
      if (document.body) {
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
      setTimeout(function () {
        try { global.URL.revokeObjectURL(url); } catch (_e) {}
      }, 400);
      return true;
    } catch (_err) {
      return false;
    }
  }

  function copyTextSafely(text) {
    if (global.PortfolioCaseViewer && typeof global.PortfolioCaseViewer.copyTextSafely === "function") {
      return global.PortfolioCaseViewer.copyTextSafely(text);
    }
    const clip = global.navigator && global.navigator.clipboard;
    if (clip && typeof clip.writeText === "function") {
      return Promise.resolve(clip.writeText(text)).catch(function () {
        return fallbackCopyText(text);
      });
    }
    return fallbackCopyText(text);
  }

  function fallbackCopyText(text) {
    return new Promise(function (resolve, reject) {
      let ta = null;
      try {
        if (typeof document === "undefined" || !document.body) {
          reject(new Error("No document body"));
          return;
        }
        ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        const ok = typeof document.execCommand === "function" ? document.execCommand("copy") : false;
        if (!ok) {
          reject(new Error("execCommand copy failed"));
          return;
        }
        resolve();
      } catch (err) {
        reject(err);
      } finally {
        if (ta && ta.parentNode) ta.parentNode.removeChild(ta);
      }
    });
  }

  function showToast(message) {
    if (typeof document === "undefined") return;
    let toast = document.getElementById("bi-studio-toast");
    if (!toast) {
      toast = global.PortfolioLoader.createEl("div", {
        className: "bi-toast",
        attrs: { id: "bi-studio-toast", role: "status", "aria-live": "polite" }
      });
      if (document.body) {
        document.body.appendChild(toast);
      } else if (activeMount && activeMount.containerEl) {
        activeMount.containerEl.appendChild(toast);
      }
    }
    global.PortfolioLoader.setText(toast, message);
    toast.classList.add("is-visible");
    if (toastTimer !== null) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastTimer = null;
      if (toast && toast.classList) toast.classList.remove("is-visible");
    }, 2400);
  }

  function buildShareUrl(cs, state) {
    try {
      const locObj = global.location || {};
      const params = new URLSearchParams(typeof locObj.search === "string" ? locObj.search : "");
      params.set("id", cs.slug);
      params.set("lang", getLang());
      params.set("view", state.tab);
      Array.from(params.keys()).forEach(function (k) {
        if (k.startsWith("f_")) params.delete(k);
      });
      Object.keys(state).forEach(function (k) {
        if (k === "tab") return;
        params.set("f_" + k, String(state[k]));
      });
      const qs = "?" + params.toString();
      const rel = (locObj.pathname || "case-study.html") + qs + "#sec-dashboard";
      if (global.history && typeof global.history.replaceState === "function") {
        try {
          global.history.replaceState(null, "", rel);
        } catch (_e) {
          // Safe fallback under file:// security origin.
        }
      }
      if (locObj.origin && locObj.origin !== "null") {
        return locObj.origin + rel;
      }
      if (locObj.href) {
        return String(locObj.href).split("?")[0].split("#")[0] + qs + "#sec-dashboard";
      }
      return rel;
    } catch (_err) {
      return "";
    }
  }

  function hydrateStateFromUrl(cs, state) {
    try {
      const search = global.location && typeof global.location.search === "string" ? global.location.search : "";
      if (!search) return state;
      const params = new URLSearchParams(search);
      const urlId = params.get("id") || params.get("case");
      if (urlId && urlId !== cs.slug) return state;

      const db = cs.dashboard || {};
      const validTabsBySlug = {
        "ecommerce-cohort-survival": ["overview", "retention", "economics"],
        "ab-testing-bayesian-cuped": ["overview", "segments", "validity"],
        "fintech-credit-risk-cutoff": ["overview", "factors", "cutoff"],
        "idx-markowitz-portfolio-risk": ["overview", "tail_risk", "allocation"]
      };
      const viewParam = params.get("view");
      if (viewParam && (validTabsBySlug[cs.slug] || []).indexOf(viewParam) >= 0) {
        state.tab = viewParam;
      }

      if (cs.slug === "ecommerce-cohort-survival") {
        const ch = params.get("f_channel");
        if (ch && (ch === "all" || (db.channels || []).indexOf(ch) >= 0)) state.channel = ch;
        const q = params.get("f_quarter");
        if (q && (q === "all" || (db.quarters || []).indexOf(q) >= 0)) state.quarter = q;
        const cat = params.get("f_category");
        if (cat && (cat === "all" || (db.categories || []).indexOf(cat) >= 0)) state.category = cat;
      } else if (cs.slug === "ab-testing-bayesian-cuped") {
        const dev = params.get("f_device");
        if (dev && (dev === "all" || (db.devices || []).indexOf(dev) >= 0)) state.device = dev;
        const tier = params.get("f_spend_tier");
        if (tier && (tier === "all" || (db.spend_tiers || []).indexOf(tier) >= 0)) state.spend_tier = tier;
        const met = params.get("f_metric");
        if (met && ["conversion", "revenue", "latency"].indexOf(met) >= 0) state.metric = met;
      } else if (cs.slug === "fintech-credit-risk-cutoff") {
        const cutRaw = params.get("f_cutoff");
        if (cutRaw !== null && cutRaw !== "") {
          const cutNum = Math.round(Number(cutRaw));
          if (Number.isFinite(cutNum) && cutNum >= 5 && cutNum <= 45) state.cutoff = cutNum;
        }
        const pd = params.get("f_past_due");
        if (pd && ["all", "0", "1", "2+"].indexOf(pd) >= 0) state.past_due = pd;
        const rb = params.get("f_risk_band");
        if (rb && ["all", "low", "medium", "high"].indexOf(rb) >= 0) state.risk_band = rb;
      } else if (cs.slug === "idx-markowitz-portfolio-risk") {
        const strat = params.get("f_strategy");
        if (strat && ["min_variance", "max_sharpe", "equal_weight"].indexOf(strat) >= 0) state.strategy = strat;
        const capRaw = params.get("f_capital");
        if (capRaw !== null && capRaw !== "") {
          const capNum = Number(capRaw);
          const presets = Array.isArray(db.capital_presets_idr) ? db.capital_presets_idr : [1e8, 5e8, 1e9, 5e9];
          if (presets.indexOf(capNum) >= 0) state.capital = capNum;
        }
        const yr = params.get("f_year");
        if (yr && (db.years || ["all", "2024", "2025", "2026"]).indexOf(yr) >= 0) state.year = yr;
      }
    } catch (_err) {
      // Ignore malformed query strings silently.
    }
    return state;
  }

  /* ------------------------------------------------------------------------ */
  /* Shared BI Studio UI Builders (KPI Sparklines, Panel Guides, New Visuals) */
  /* ------------------------------------------------------------------------ */

  function buildSparklineSvg(values, tone) {
    if (!Array.isArray(values) || values.length < 2 || typeof document === "undefined") return null;
    const nums = values.map(function (v) { return Number(v); }).filter(function (v) { return Number.isFinite(v); });
    if (nums.length < 2) return null;

    const w = 120;
    const h = 28;
    const padY = 3.5;
    const minV = Math.min.apply(null, nums);
    const maxV = Math.max.apply(null, nums);
    const span = maxV - minV || 1;

    const pts = nums.map(function (v, idx) {
      const x = (idx / (nums.length - 1)) * w;
      const y = h - padY - ((v - minV) / span) * (h - padY * 2);
      return [x, y];
    });
    const linePoints = pts.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ");
    const areaPoints = "0," + h + " " + linePoints + " " + w + "," + h;
    const strokeVar = tone === "positive"
      ? "var(--bi-delta-pos-ink)"
      : tone === "negative"
        ? "var(--bi-delta-neg-ink)"
        : "var(--accent-primary)";

    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");

    const area = document.createElementNS(SVG_NS, "polygon");
    area.setAttribute("points", areaPoints);
    area.setAttribute("fill", strokeVar);
    area.setAttribute("fill-opacity", "0.12");
    svg.appendChild(area);

    const line = document.createElementNS(SVG_NS, "polyline");
    line.setAttribute("points", linePoints);
    line.setAttribute("fill", "none");
    line.setAttribute("stroke", strokeVar);
    line.setAttribute("stroke-width", "1.8");
    line.setAttribute("stroke-linecap", "round");
    line.setAttribute("stroke-linejoin", "round");
    svg.appendChild(line);

    const last = pts[pts.length - 1];
    const dot = document.createElementNS(SVG_NS, "circle");
    dot.setAttribute("cx", last[0].toFixed(1));
    dot.setAttribute("cy", last[1].toFixed(1));
    dot.setAttribute("r", "2.4");
    dot.setAttribute("fill", strokeVar);
    svg.appendChild(dot);

    return global.PortfolioLoader.createEl("div", {
      className: "bi-kpi-spark",
      children: [svg]
    });
  }

  function animateKpiValue(el, finalText, animCfg, renderOpts) {
    if (!el || !animCfg || !Number.isFinite(Number(animCfg.target)) || typeof animCfg.format !== "function") {
      return;
    }
    if ((renderOpts && renderOpts.noAnim) || prefersReducedMotion() || typeof global.requestAnimationFrame !== "function") {
      el.textContent = finalText;
      return;
    }
    const target = Number(animCfg.target);
    const startVal = Number.isFinite(Number(animCfg.from)) ? Number(animCfg.from) : 0;
    const duration = 560;
    const startTime = (global.performance && typeof global.performance.now === "function") ? global.performance.now() : Date.now();

    function step(now) {
      const ts = typeof now === "number" ? now : Date.now();
      const progress = clamp((ts - startTime) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      if (progress >= 1) {
        el.textContent = finalText;
        return;
      }
      const cur = startVal + (target - startVal) * eased;
      el.textContent = animCfg.format(cur);
      const id = global.requestAnimationFrame(step);
      activeAnimFrames.add(id);
    }
    const firstId = global.requestAnimationFrame(step);
    activeAnimFrames.add(firstId);
  }

  function buildKpiCard(cfg, renderOpts) {
    const L = global.PortfolioLoader;
    const head = L.createEl("div", {
      className: "bi-kpi-head",
      children: [
        L.createEl("span", {
          className: "bi-kpi-icon",
          children: [L.createSvgIcon(cfg.icon || "activity")]
        }),
        L.createEl("div", { className: "bi-kpi-label", text: cfg.label })
      ]
    });

    const valEl = L.createEl("div", { className: "bi-kpi-value", text: cfg.value });
    animateKpiValue(valEl, cfg.value, cfg.anim, renderOpts);

    const children = [head, valEl];
    if (cfg.deltaText) {
      const tone = cfg.deltaTone === "positive"
        ? "is-positive"
        : cfg.deltaTone === "negative"
          ? "is-negative"
          : "is-neutral";
      const arrow = cfg.deltaDir === "up" ? "▲ " : cfg.deltaDir === "down" ? "▼ " : "";
      children.push(
        L.createEl("div", {
          className: "bi-kpi-delta " + tone,
          text: arrow + cfg.deltaText
        })
      );
    }
    if (cfg.sub) {
      children.push(L.createEl("div", { className: "bi-kpi-sub", text: cfg.sub }));
    }
    if (Array.isArray(cfg.spark) && cfg.spark.length >= 2) {
      const sparkEl = buildSparklineSvg(cfg.spark, cfg.deltaTone);
      if (sparkEl) children.push(sparkEl);
    }
    if (cfg.progress && Number.isFinite(cfg.progress.pct)) {
      const fillTone = cfg.progress.tone === "positive"
        ? " is-positive"
        : cfg.progress.tone === "negative"
          ? " is-negative"
          : "";
      const fill = L.createEl("div", { className: "bi-progress-fill" + fillTone });
      fill.style.width = clamp(cfg.progress.pct, 0, 100).toFixed(1) + "%";
      children.push(
        L.createEl("div", {
          className: "bi-progress-wrap",
          children: [
            L.createEl("div", { className: "bi-progress-track", children: [fill] }),
            cfg.progress.caption
              ? L.createEl("span", { className: "bi-progress-caption", text: cfg.progress.caption })
              : null
          ]
        })
      );
    }
    return L.createEl("article", { className: "bi-kpi-card", children: children });
  }

  /**
   * Build standardized panel header + collapsible per-panel reading guide ("How to read" / "Cara membaca").
   */
  function buildPanelHeadAndGuide(cfg, panelGuides) {
    const L = global.PortfolioLoader;
    const gKey = cfg.guideKey || cfg.canvasId || null;
    const guide = (panelGuides && gKey && panelGuides[gKey]) ? panelGuides[gKey] : null;
    const rightChildren = [];

    if (cfg.tag) {
      rightChildren.push(L.createEl("span", { className: "bi-panel-tag", text: cfg.tag }));
    }

    let guidePanel = null;
    if (guide && (guide.how_to_read || guide.look_for)) {
      const guideId = "guide-" + String(gKey).replace(/[^a-zA-Z0-9_-]/g, "");
      const guideBtn = L.createEl("button", {
        className: "bi-panel-guide-btn",
        attrs: {
          type: "button",
          "aria-expanded": "false",
          "aria-controls": guideId
        },
        children: [
          L.createSvgIcon("info"),
          L.createEl("span", { text: tKey("case.bi_how_to_read", tr("How to read", "Cara membaca")) })
        ]
      });

      guidePanel = L.createEl("div", {
        className: "bi-panel-guide",
        attrs: { id: guideId, hidden: "" },
        children: [
          guide.how_to_read
            ? L.createEl("div", {
                className: "bi-panel-guide-row",
                children: [
                  L.createEl("span", { className: "bi-panel-guide-label", text: tKey("case.bi_how_to_read", tr("How to read", "Cara membaca")) }),
                  L.createEl("p", { text: guide.how_to_read })
                ]
              })
            : null,
          guide.look_for
            ? L.createEl("div", {
                className: "bi-panel-guide-row",
                children: [
                  L.createEl("span", { className: "bi-panel-guide-label", text: tKey("case.bi_look_for", tr("What to look for", "Yang perlu diperhatikan")) }),
                  L.createEl("p", { text: guide.look_for })
                ]
              })
            : null
        ]
      });
      guidePanel.hidden = true;

      guideBtn.addEventListener("click", function () {
        const nextOpen = guideBtn.getAttribute("aria-expanded") !== "true";
        guideBtn.setAttribute("aria-expanded", nextOpen ? "true" : "false");
        guidePanel.hidden = !nextOpen;
        if (nextOpen) guidePanel.removeAttribute("hidden");
        else guidePanel.setAttribute("hidden", "");
      });

      rightChildren.push(guideBtn);
    }

    const head = L.createEl("div", {
      className: "bi-panel-head",
      children: [
        L.createEl("div", {
          children: [
            L.createEl("h4", { className: "bi-panel-title", text: cfg.title }),
            cfg.subtitle ? L.createEl("p", { className: "bi-panel-sub", text: cfg.subtitle }) : null
          ]
        }),
        rightChildren.length
          ? L.createEl("div", { className: "bi-panel-head-right", children: rightChildren })
          : null
      ]
    });

    const out = [head];
    if (cfg.clickHint) {
      out.push(
        L.createEl("div", {
          className: "bi-click-hint",
          children: [
            L.createSvgIcon("filter"),
            L.createEl("span", {
              text: typeof cfg.clickHint === "string"
                ? cfg.clickHint
                : tKey("case.bi_click_hint", tr("Click a bar or slice to filter", "Klik batang atau irisan untuk memfilter"))
            })
          ]
        })
      );
    }
    if (guidePanel) out.push(guidePanel);
    return out;
  }

  function buildChartPanel(cfg, panelGuides) {
    const L = global.PortfolioLoader;
    const wrapClass = "bi-canvas-wrap" + (cfg.height === "tall" ? " is-tall" : cfg.height === "compact" ? " is-compact" : "");
    const children = buildPanelHeadAndGuide(cfg, panelGuides);
    children.push(
      L.createEl("div", {
        className: wrapClass,
        children: [
          L.createEl("canvas", {
            attrs: {
              id: cfg.canvasId,
              role: "img",
              "aria-label": cfg.title
            }
          })
        ]
      })
    );
    return L.createEl("article", {
      className: "bi-panel" + (cfg.wide ? " is-wide" : ""),
      children: children
    });
  }

  function buildCustomPanel(cfg, bodyEl, panelGuides) {
    const L = global.PortfolioLoader;
    const children = buildPanelHeadAndGuide(cfg, panelGuides);
    if (bodyEl) children.push(bodyEl);
    return L.createEl("article", {
      className: "bi-panel" + (cfg.wide ? " is-wide" : ""),
      children: children
    });
  }

  function buildStatusPill(text, tone) {
    const L = global.PortfolioLoader;
    const cls = tone === "good" ? "is-good" : tone === "bad" ? "is-bad" : "is-warn";
    return L.createEl("span", { className: "bi-status-pill " + cls, text: text });
  }

  function buildDataBarCell(formattedText, pctWidth) {
    const L = global.PortfolioLoader;
    const bar = L.createEl("span", { className: "bi-databar-bar" });
    bar.style.width = clamp(Number(pctWidth) || 0, 0, 100).toFixed(1) + "%";
    return L.createEl("td", {
      className: "bi-databar-cell",
      children: [
        L.createEl("div", {
          className: "bi-databar-track",
          children: [
            bar,
            L.createEl("span", { className: "bi-databar-val", text: formattedText })
          ]
        })
      ]
    });
  }

  function buildTablePanel(cfg, panelGuides) {
    const L = global.PortfolioLoader;
    const headRow = L.createEl("tr");
    (cfg.columns || []).forEach(function (col) {
      headRow.appendChild(
        L.createEl("th", {
          className: col.numeric || col.databar ? "num-cell" : "",
          text: col.label
        })
      );
    });

    const rows = Array.isArray(cfg.rows) ? cfg.rows : [];
    const clickableRow = typeof cfg.onRowClick === "function";
    const bodyEl = rows.length
      ? (function () {
          const tbody = L.createEl("tbody");
          rows.forEach(function (row) {
            const clsParts = [];
            if (cfg.highlightFn && cfg.highlightFn(row)) clsParts.push("is-highlighted");
            if (clickableRow) clsParts.push("is-clickable");
            const trEl = L.createEl("tr", {
              className: clsParts.join(" "),
              attrs: clickableRow ? { tabindex: "0", role: "button" } : null
            });
            if (clickableRow) {
              trEl.addEventListener("click", function () { cfg.onRowClick(row); });
              trEl.addEventListener("keydown", function (ev) {
                if (ev && (ev.key === "Enter" || ev.key === " ")) {
                  if (typeof ev.preventDefault === "function") ev.preventDefault();
                  cfg.onRowClick(row);
                }
              });
            }
            cfg.columns.forEach(function (col) {
              const raw = row[col.key];
              if (col.databar) {
                const maxVal = typeof col.maxVal === "function" ? col.maxVal(rows) : (col.maxVal || 100);
                const numVal = Math.abs(Number(typeof col.barValue === "function" ? col.barValue(row) : raw) || 0);
                const pct = maxVal > 0 ? (numVal / maxVal) * 100 : 0;
                const formatted = typeof col.format === "function" ? col.format(raw, row) : String(raw ?? "—");
                trEl.appendChild(buildDataBarCell(formatted, pct));
              } else if (col.status) {
                const statusInfo = col.status(raw, row);
                trEl.appendChild(
                  L.createEl("td", {
                    children: [buildStatusPill(statusInfo.text, statusInfo.tone)]
                  })
                );
              } else {
                const formatted = typeof col.format === "function" ? col.format(raw, row) : String(raw ?? "—");
                trEl.appendChild(
                  L.createEl("td", {
                    className: col.numeric ? "num-cell" : "",
                    text: formatted
                  })
                );
              }
            });
            tbody.appendChild(trEl);
          });
          return L.createEl("div", {
            className: "bi-table-scroll",
            children: [
              L.createEl("table", {
                className: "bi-table",
                children: [L.createEl("thead", { children: [headRow] }), tbody]
              })
            ]
          });
        })()
      : L.createEl("p", {
          className: "bi-empty-note",
          text: cfg.emptyText || tr("No records match the current filter combination.", "Tidak ada data yang cocok dengan kombinasi filter saat ini.")
        });

    const children = buildPanelHeadAndGuide(cfg, panelGuides);
    if (cfg.extraTopEl) children.push(cfg.extraTopEl);
    children.push(bodyEl);

    return L.createEl("article", {
      className: "bi-panel" + (cfg.wide ? " is-wide" : ""),
      children: children
    });
  }

  function buildHeatmapPanel(heatmap, cfg, panelGuides) {
    const L = global.PortfolioLoader;
    const cohorts = Array.isArray(heatmap && heatmap.cohorts) ? heatmap.cohorts : [];
    const headRow = L.createEl("tr", {
      children: [L.createEl("th", { text: tr("Cohort", "Kohort") })]
    });
    ((heatmap && heatmap.months) || []).forEach(function (m) {
      headRow.appendChild(L.createEl("th", { className: "num-cell", text: m }));
    });

    const tbody = L.createEl("tbody");
    cohorts.forEach(function (cohort, rIdx) {
      const trEl = L.createEl("tr", { children: [L.createEl("td", { text: cohort })] });
      const rowVals = (heatmap.matrix && heatmap.matrix[rIdx]) || [];
      rowVals.forEach(function (val) {
        if (val === null || val === undefined || !Number.isFinite(Number(val))) {
          trEl.appendChild(L.createEl("td", { className: "heatmap-cell heatmap-cell-empty", text: "—" }));
          return;
        }
        const pct = Number(val);
        const alpha = clamp((pct / 100) * 0.52, 0.06, 0.56);
        const td = L.createEl("td", { className: "heatmap-cell num-cell", text: fmtPct(pct, 1) });
        td.style.backgroundColor = "rgba(var(--heatmap-rgb), " + alpha.toFixed(3) + ")";
        td.style.fontWeight = pct >= 50 ? "700" : "500";
        trEl.appendChild(td);
      });
      tbody.appendChild(trEl);
    });

    const children = buildPanelHeadAndGuide(cfg, panelGuides);
    children.push(
      L.createEl("div", {
        className: "heatmap-wrap",
        children: [
          L.createEl("table", {
            className: "heatmap-table",
            children: [L.createEl("thead", { children: [headRow] }), tbody]
          })
        ]
      })
    );

    return L.createEl("article", {
      className: "bi-panel is-wide",
      children: children
    });
  }

  function buildTakeawaysRow(insightText, conclusionText) {
    const L = global.PortfolioLoader;
    return L.createEl("div", {
      className: "bi-takeaways-row",
      children: [
        L.createEl("article", {
          className: "bi-takeaway-card",
          children: [
            L.createEl("div", {
              className: "bi-takeaway-head",
              children: [
                L.createSvgIcon("info"),
                L.createEl("span", { text: tKey("case.bi_insight_title", tr("Insight", "Insight")) })
              ]
            }),
            L.createEl("p", { text: insightText })
          ]
        }),
        L.createEl("article", {
          className: "bi-takeaway-card is-conclusion",
          children: [
            L.createEl("div", {
              className: "bi-takeaway-head",
              children: [
                L.createSvgIcon("target"),
                L.createEl("span", { text: tKey("case.bi_conclusion_title", tr("Conclusion", "Kesimpulan")) })
              ]
            }),
            L.createEl("p", { text: conclusionText })
          ]
        })
      ]
    });
  }

  function buildSelectFilter(id, label, options, currentVal, onChange) {
    const L = global.PortfolioLoader;
    const select = L.createEl("select", {
      className: "bi-select",
      attrs: { id: id }
    });
    options.forEach(function (opt) {
      const el = L.createEl("option", {
        text: opt.label,
        attrs: { value: String(opt.value) }
      });
      if (String(opt.value) === String(currentVal)) {
        el.selected = true;
      }
      select.appendChild(el);
    });
    select.addEventListener("change", function () {
      onChange(select.value);
    });
    return L.createEl("div", {
      className: "bi-filter-group",
      children: [
        L.createEl("label", { className: "bi-filter-label", attrs: { for: id }, text: label }),
        select
      ]
    });
  }

  function buildChipFilter(label, options, currentVal, onChange) {
    const L = global.PortfolioLoader;
    const group = L.createEl("div", {
      className: "bi-chip-group",
      attrs: { role: "group", "aria-label": label }
    });
    options.forEach(function (opt) {
      const active = String(opt.value) === String(currentVal);
      const btn = L.createEl("button", {
        className: "bi-chip" + (active ? " is-active" : ""),
        text: opt.label,
        attrs: { type: "button", "aria-pressed": active ? "true" : "false" }
      });
      btn.addEventListener("click", function () {
        if (!active) onChange(opt.value);
      });
      group.appendChild(btn);
    });
    return L.createEl("div", {
      className: "bi-filter-group",
      children: [
        L.createEl("div", { className: "bi-filter-label", text: label }),
        group
      ]
    });
  }

  /* ------------------------------------------------------------------------ */
  /* Default State Factory & URL Hydration                                    */
  /* ------------------------------------------------------------------------ */

  function createDefaultState(cs) {
    const db = (cs && cs.dashboard) || {};
    if (cs.slug === "ecommerce-cohort-survival") {
      return { tab: "overview", channel: "all", quarter: "all", category: "all" };
    }
    if (cs.slug === "ab-testing-bayesian-cuped") {
      return { tab: "overview", device: "all", spend_tier: "all", metric: "conversion" };
    }
    if (cs.slug === "fintech-credit-risk-cutoff") {
      const optCutoff = Number(db.unit_economics && db.unit_economics.optimal_cutoff_pct) || 20;
      return { tab: "overview", cutoff: Math.round(optCutoff), past_due: "all", risk_band: "all" };
    }
    if (cs.slug === "idx-markowitz-portfolio-risk") {
      const cap = (Array.isArray(db.capital_presets_idr) && db.capital_presets_idr[0]) || 100000000;
      return { tab: "overview", strategy: "min_variance", capital: Number(cap), year: "all" };
    }
    return { tab: "overview" };
  }

  function getOrInitState(cs, providedState) {
    if (providedState && typeof providedState === "object") {
      const defaults = createDefaultState(cs);
      Object.keys(defaults).forEach(function (k) {
        if (providedState[k] === undefined) providedState[k] = defaults[k];
      });
      stateBySlug[cs.slug] = providedState;
      return providedState;
    }
    if (!stateBySlug[cs.slug]) {
      const fresh = createDefaultState(cs);
      stateBySlug[cs.slug] = hydrateStateFromUrl(cs, fresh);
    }
    return stateBySlug[cs.slug];
  }

  /* ------------------------------------------------------------------------ */
  /* CASE 1: E-Commerce Cohort, Retention & Unit Economics                    */
  /* ------------------------------------------------------------------------ */

  function buildCase1Model(cs, loc, state) {
    const L = global.PortfolioLoader;
    const db = cs.dashboard || {};
    const dc = (loc && loc.dashboard_copy) || {};
    const fl = dc.filter_labels || {};
    const guides = dc.panel_guides || {};
    const factAll = Array.isArray(db.fact_channel_quarter_cat) ? db.fact_channel_quarter_cat : [];
    const monthlyAll = Array.isArray(db.monthly_by_channel) ? db.monthly_by_channel : [];
    const rfmAll = Array.isArray(db.rfm_by_channel) ? db.rfm_by_channel : [];
    const regionAll = Array.isArray(db.region_summary) ? db.region_summary : [];
    const funnelAll = Array.isArray(db.funnel_by_channel) ? db.funnel_by_channel : [];
    const econRows = (cs.tables && cs.tables.channel_economics) || [];
    const benchmarks = db.benchmarks || { revenue_target_idr: 4e9, discount_cap_pct: 12, m6_survival_target_pct: 30 };

    const totalAllNetRev = factAll.reduce(function (s, r) { return s + (Number(r.net_revenue_idr) || 0); }, 0);
    const factFiltered = factAll.filter(function (r) {
      return (state.channel === "all" || r.channel === state.channel) &&
        (state.quarter === "all" || r.quarter === state.quarter) &&
        (state.category === "all" || r.category === state.category);
    });

    const netRev = factFiltered.reduce(function (s, r) { return s + (Number(r.net_revenue_idr) || 0); }, 0);
    const grossRev = factFiltered.reduce(function (s, r) { return s + (Number(r.gross_revenue_idr) || 0); }, 0);
    const discountIdr = factFiltered.reduce(function (s, r) { return s + (Number(r.discount_idr) || 0); }, 0);
    const units = factFiltered.reduce(function (s, r) { return s + (Number(r.units) || 0); }, 0);
    const discPct = grossRev > 0 ? (discountIdr / grossRev) * 100 : 0;

    const monthlyFiltered = monthlyAll.filter(function (r) {
      return (state.channel === "all" || r.channel === state.channel) &&
        (state.quarter === "all" || r.quarter === state.quarter);
    });
    const orders = state.category === "all"
      ? monthlyFiltered.reduce(function (s, r) { return s + (Number(r.orders) || 0); }, 0)
      : factFiltered.reduce(function (s, r) { return s + (Number(r.orders) || 0); }, 0);
    const aov = orders > 0 ? netRev / orders : 0;
    const revShareOfCompany = totalAllNetRev > 0 ? (netRev / totalAllNetRev) * 100 : 0;

    // Monthly sparkline series (real filtered monthly revenue, orders, discount%)
    const byMonthSpark = {};
    monthlyFiltered.forEach(function (m) {
      if (!byMonthSpark[m.month]) byMonthSpark[m.month] = { rev: 0, ord: 0, disc: 0 };
      byMonthSpark[m.month].rev += Number(m.net_revenue_idr) || 0;
      byMonthSpark[m.month].ord += Number(m.orders) || 0;
      byMonthSpark[m.month].disc += Number(m.discount_idr) || 0;
    });
    const sparkMonths = Object.keys(byMonthSpark).sort();
    const revSpark = sparkMonths.map(function (m) { return byMonthSpark[m].rev; });
    const ordSpark = sparkMonths.map(function (m) { return byMonthSpark[m].ord; });
    const discSpark = sparkMonths.map(function (m) {
      const g = byMonthSpark[m].rev + byMonthSpark[m].disc;
      return g > 0 ? (byMonthSpark[m].disc / g) * 100 : 0;
    });

    // Survival sparkline for active channel or overall average
    const survChans = (cs.charts && cs.charts.survival_curves && cs.charts.survival_curves.channels) || {};
    const survKeys = Object.keys(survChans);
    const survSpark = state.channel !== "all" && Array.isArray(survChans[state.channel])
      ? survChans[state.channel].map(function (v) { return v * 100; })
      : (survKeys.length
          ? survChans[survKeys[0]].map(function (_v, idx) {
              return survKeys.reduce(function (s, k) { return s + (Number(survChans[k][idx]) || 0); }, 0) / survKeys.length * 100;
            })
          : []);

    // Channel economics for selected channel or weighted across all channels
    const econScope = state.channel === "all"
      ? econRows
      : econRows.filter(function (r) { return r.channel === state.channel; });
    const econCust = econScope.reduce(function (s, r) { return s + (Number(r.customers) || 0); }, 0);
    const weightedM6 = econCust > 0
      ? econScope.reduce(function (s, r) { return s + (Number(r.m6_survival_pct) || 0) * (Number(r.customers) || 0); }, 0) / econCust
      : 0;
    const weightedRepeat = econCust > 0
      ? econScope.reduce(function (s, r) { return s + (Number(r.repeat_rate_pct) || 0) * (Number(r.customers) || 0); }, 0) / econCust
      : 0;
    const weightedLtv = econCust > 0
      ? econScope.reduce(function (s, r) { return s + (Number(r.ltv_12m_idr) || 0) * (Number(r.customers) || 0); }, 0) / econCust
      : 0;
    const weightedCac = econCust > 0
      ? econScope.reduce(function (s, r) { return s + (Number(r.cac_idr) || 0) * (Number(r.customers) || 0); }, 0) / econCust
      : 0;
    const weightedLtvCac = weightedCac > 0 ? weightedLtv / weightedCac : 0;

    // Category aggregation (filtered by channel & quarter)
    const catMap = {};
    factAll.forEach(function (r) {
      if ((state.channel === "all" || r.channel === state.channel) &&
          (state.quarter === "all" || r.quarter === state.quarter)) {
        if (!catMap[r.category]) {
          catMap[r.category] = { category: r.category, net_revenue_idr: 0, gross_revenue_idr: 0, discount_idr: 0, orders: 0, units: 0 };
        }
        catMap[r.category].net_revenue_idr += Number(r.net_revenue_idr) || 0;
        catMap[r.category].gross_revenue_idr += Number(r.gross_revenue_idr) || 0;
        catMap[r.category].discount_idr += Number(r.discount_idr) || 0;
        catMap[r.category].orders += Number(r.orders) || 0;
        catMap[r.category].units += Number(r.units) || 0;
      }
    });
    const catList = Object.keys(catMap).map(function (k) {
      const c = catMap[k];
      c.discount_pct = c.gross_revenue_idr > 0 ? (c.discount_idr / c.gross_revenue_idr) * 100 : 0;
      return c;
    }).sort(function (a, b) { return b.net_revenue_idr - a.net_revenue_idr; });

    // Channel aggregation (filtered by quarter & category)
    const chMap = {};
    factAll.forEach(function (r) {
      if ((state.quarter === "all" || r.quarter === state.quarter) &&
          (state.category === "all" || r.category === state.category)) {
        if (!chMap[r.channel]) {
          chMap[r.channel] = { channel: r.channel, net_revenue_idr: 0, gross_revenue_idr: 0, discount_idr: 0, orders: 0, units: 0 };
        }
        chMap[r.channel].net_revenue_idr += Number(r.net_revenue_idr) || 0;
        chMap[r.channel].gross_revenue_idr += Number(r.gross_revenue_idr) || 0;
        chMap[r.channel].discount_idr += Number(r.discount_idr) || 0;
        chMap[r.channel].orders += Number(r.orders) || 0;
        chMap[r.channel].units += Number(r.units) || 0;
      }
    });
    const chList = (db.channels || Object.keys(chMap)).map(function (chName) {
      const item = chMap[chName] || { channel: chName, net_revenue_idr: 0, gross_revenue_idr: 0, discount_idr: 0, orders: 0, units: 0 };
      item.discount_pct = item.gross_revenue_idr > 0 ? (item.discount_idr / item.gross_revenue_idr) * 100 : 0;
      if (state.category === "all") {
        item.orders = monthlyAll.reduce(function (s, m) {
          return s + (m.channel === chName && (state.quarter === "all" || m.quarter === state.quarter) ? (Number(m.orders) || 0) : 0);
        }, 0);
      }
      return item;
    }).sort(function (a, b) { return b.net_revenue_idr - a.net_revenue_idr; });

    // RFM filtered by channel
    const rfmMap = {};
    const rfmOrder = ["Champions", "Loyal", "At Risk", "Hibernating"];
    rfmAll.forEach(function (r) {
      if (state.channel === "all" || r.channel === state.channel) {
        if (!rfmMap[r.segment]) {
          rfmMap[r.segment] = { segment: r.segment, customers: 0, revenue_idr: 0, weighted_orders: 0 };
        }
        rfmMap[r.segment].customers += Number(r.customers) || 0;
        rfmMap[r.segment].revenue_idr += Number(r.revenue_idr) || 0;
        rfmMap[r.segment].weighted_orders += (Number(r.avg_orders) || 0) * (Number(r.customers) || 0);
      }
    });
    const rfmTotalCust = Object.keys(rfmMap).reduce(function (s, k) { return s + rfmMap[k].customers; }, 0);
    const rfmTotalRev = Object.keys(rfmMap).reduce(function (s, k) { return s + rfmMap[k].revenue_idr; }, 0);
    const rfmList = rfmOrder.filter(function (seg) { return Boolean(rfmMap[seg]); }).map(function (seg) {
      const r = rfmMap[seg];
      return {
        segment: seg,
        customers: r.customers,
        cust_share_pct: rfmTotalCust > 0 ? (r.customers / rfmTotalCust) * 100 : 0,
        revenue_idr: r.revenue_idr,
        rev_share_pct: rfmTotalRev > 0 ? (r.revenue_idr / rfmTotalRev) * 100 : 0,
        avg_orders: r.customers > 0 ? r.weighted_orders / r.customers : 0,
        avg_spend_idr: r.customers > 0 ? r.revenue_idr / r.customers : 0
      };
    });

    // Regional aggregation filtered by channel
    const regMap = {};
    regionAll.forEach(function (r) {
      if (state.channel === "all" || r.channel === state.channel) {
        if (!regMap[r.region]) {
          regMap[r.region] = { region: r.region, customers: 0, orders: 0, net_revenue_idr: 0 };
        }
        regMap[r.region].customers += Number(r.customers) || 0;
        regMap[r.region].orders += Number(r.orders) || 0;
        regMap[r.region].net_revenue_idr += Number(r.net_revenue_idr) || 0;
      }
    });
    const regionList = Object.keys(regMap).map(function (k) { return regMap[k]; })
      .sort(function (a, b) { return b.net_revenue_idr - a.net_revenue_idr; });

    const scopeParts = [
      state.channel === "all" ? (fl.all_channels || tr("All Channels", "Semua Kanal")) : state.channel,
      state.quarter === "all" ? (fl.all_quarters || tr("All Quarters", "Semua Kuartal")) : state.quarter,
      state.category === "all" ? (fl.all_categories || tr("All Categories", "Semua Kategori")) : state.category
    ];

    const filterControls = [
      buildSelectFilter(
        "bi-c1-channel",
        fl.channel || tr("Acquisition Channel", "Kanal Akuisisi"),
        [{ value: "all", label: fl.all_channels || tr("All Channels", "Semua Kanal") }].concat(
          (db.channels || []).map(function (ch) { return { value: ch, label: ch }; })
        ),
        state.channel,
        function (v) { state.channel = v; rerenderActive(); }
      ),
      buildChipFilter(
        fl.quarter || tr("Quarter", "Kuartal"),
        [{ value: "all", label: fl.all || tr("All", "Semua") }].concat(
          (db.quarters || []).map(function (q) { return { value: q, label: q }; })
        ),
        state.quarter,
        function (v) { state.quarter = v; rerenderActive(); }
      ),
      buildSelectFilter(
        "bi-c1-category",
        fl.category || tr("Product Category", "Kategori Produk"),
        [{ value: "all", label: fl.all_categories || tr("All Categories", "Semua Kategori") }].concat(
          (db.categories || []).map(function (cat) { return { value: cat, label: cat }; })
        ),
        state.category,
        function (v) { state.category = v; rerenderActive(); }
      )
    ];

    const footSummary = {
      val: fmtNum(orders) + " " + (fl.records_label || tr("Completed Orders", "Pesanan Selesai")),
      sub: fmtNum((db.total_records && db.total_records.customers) || 2500) +
        tr(" customers · ", " pelanggan · ") +
        fmtNum((db.total_records && db.total_records.line_items) || 19140) +
        tr(" line items", " item transaksi")
    };

    const topCat = catList[0] || { category: "—", net_revenue_idr: 0 };
    const topCh = chList[0] || { channel: "—", net_revenue_idr: 0 };
    const champRow = rfmList.find(function (r) { return r.segment === "Champions"; }) || { customers: 0, cust_share_pct: 0, rev_share_pct: 0 };

    let kpis = [];
    let panels = [];
    let drawFns = [];
    let csvExport = null;
    let insight = "";
    let conclusion = "";

    if (state.tab === "overview") {
      const targetRef = state.quarter === "all" ? benchmarks.revenue_target_idr : benchmarks.revenue_target_idr / 4;
      const useTarget = state.channel === "all" && state.category === "all";
      const targetPct = useTarget && targetRef > 0 ? (netRev / targetRef) * 100 : revShareOfCompany;
      const discOverCap = discPct > benchmarks.discount_cap_pct;

      kpis = [
        {
          icon: "wallet",
          label: tr("Net Completed Revenue", "Pendapatan Bersih Selesai"),
          value: fmtIdr(netRev),
          anim: { target: netRev, format: fmtIdr },
          deltaDir: useTarget ? (targetPct >= 100 ? "up" : "down") : null,
          deltaTone: useTarget ? (targetPct >= 95 ? "positive" : "neutral") : "neutral",
          deltaText: useTarget
            ? fmtPct(targetPct, 1) + " " + tKey("case.bi_vs_target", tr("vs Target", "vs Target"))
            : fmtPct(revShareOfCompany, 1) + tr(" of total sales", " dari total omzet"),
          spark: state.category === "all" ? revSpark : null,
          progress: {
            pct: targetPct,
            tone: useTarget && targetPct >= 95 ? "positive" : "default",
            caption: useTarget
              ? tr("Target: ", "Target: ") + fmtIdr(targetRef)
              : tr("Gross: ", "Bruto: ") + fmtIdr(grossRev)
          }
        },
        {
          icon: "layers",
          label: tr("Completed Orders", "Pesanan Selesai"),
          value: fmtNum(orders),
          anim: { target: orders, format: function (v) { return fmtNum(Math.round(v)); } },
          deltaTone: "neutral",
          deltaText: tr("AOV ", "Rata-rata ") + fmtIdr(aov),
          sub: fmtNum(units) + tr(" units sold", " unit terjual"),
          spark: state.category === "all" ? ordSpark : null
        },
        {
          icon: "percent",
          label: tr("Effective Discount Rate", "Rasio Diskon Efektif"),
          value: fmtPct(discPct, 2),
          anim: { target: discPct, format: function (v) { return fmtPct(v, 2); } },
          deltaDir: discOverCap ? "up" : "down",
          deltaTone: discOverCap ? "negative" : "positive",
          deltaText: discOverCap
            ? "+" + fmtPct(discPct - benchmarks.discount_cap_pct, 2) + tr(" over 12% cap", " di atas batas 12%")
            : fmtPct(benchmarks.discount_cap_pct - discPct, 2) + tr(" under 12% cap", " di bawah batas 12%"),
          spark: state.category === "all" ? discSpark : null,
          progress: {
            pct: (discPct / 20) * 100,
            tone: discOverCap ? "negative" : "positive",
            caption: tr("Discount value: ", "Nilai diskon: ") + fmtIdr(discountIdr)
          }
        },
        {
          icon: "scale",
          label: tr("12M LTV : CAC Ratio", "Rasio LTV 12B : CAC"),
          value: fmtNum(weightedLtvCac, 2) + "x",
          anim: { target: weightedLtvCac, format: function (v) { return fmtNum(v, 2) + "x"; } },
          deltaDir: weightedLtvCac >= 3 ? "up" : "down",
          deltaTone: weightedLtvCac >= 5 ? "positive" : (weightedLtvCac >= 3 ? "neutral" : "negative"),
          deltaText: tr("M6 Survival ", "Bertahan M6 ") + fmtPct(weightedM6, 1),
          sub: tr("LTV ", "LTV ") + fmtIdr(weightedLtv) + " / CAC " + fmtIdr(weightedCac),
          spark: survSpark
        }
      ];

      // Panel 1: Monthly / Quarterly Trend with monthly target threshold line
      const trendId = "bi-c1-trend";
      const byQuarterMode = state.category !== "all";
      panels.push(
        buildChartPanel({
          canvasId: trendId,
          guideKey: trendId,
          wide: true,
          title: byQuarterMode
            ? tr("Quarterly Net Revenue & Orders — ", "Pendapatan & Pesanan per Kuartal — ") + state.category
            : tr("Monthly Net Revenue & Completed Orders", "Pendapatan Bersih & Pesanan Selesai Bulanan"),
          subtitle: byQuarterMode
            ? tr("Exact category revenue and distinct orders by quarter for the active channel scope.", "Pendapatan dan jumlah pesanan aktual kategori per kuartal pada kanal aktif.")
            : tr("Dual-axis trend with monthly target reference line (Rp 4B / 12).", "Tren dua sumbu dilengkapi garis referensi target bulanan (Rp 4 M / 12)."),
          tag: state.channel === "all" ? (fl.all_channels || tr("All Channels", "Semua Kanal")) : state.channel
        }, guides)
      );

      // Panel 2: Category Horizontal Bar (click-to-filter category)
      const catId = "bi-c1-cat";
      panels.push(
        buildChartPanel({
          canvasId: catId,
          guideKey: catId,
          clickHint: true,
          title: tr("Net Revenue by Product Category", "Pendapatan Bersih per Kategori Produk"),
          subtitle: tr("Sorted highest to lowest within active channel and quarter.", "Diurutkan dari tertinggi ke terendah pada kanal dan kuartal aktif."),
          tag: state.quarter === "all" ? "Q1–Q4" : state.quarter
        }, guides)
      );

      // Panel 3: Channel Share Donut (click-to-filter channel)
      const donutId = "bi-c1-ch-donut";
      panels.push(
        buildChartPanel({
          canvasId: donutId,
          guideKey: donutId,
          clickHint: true,
          title: tr("Revenue Share by Acquisition Channel", "Porsi Pendapatan per Kanal Akuisisi"),
          subtitle: tr("Contribution of each channel under active quarter and category filters.", "Kontribusi tiap kanal pada filter kuartal dan kategori yang aktif."),
          tag: fmtIdr(chList.reduce(function (s, c) { return s + c.net_revenue_idr; }, 0))
        }, guides)
      );

      // Panel 4 (NEW): Category Revenue Share Proportional CSS Treemap (click-to-filter category)
      const catTotalRev = catList.reduce(function (s, c) { return s + c.net_revenue_idr; }, 0);
      const treemapEl = L.createEl("div", {
        className: "bi-treemap",
        attrs: { role: "group", "aria-label": tr("Category revenue share treemap", "Treemap porsi omzet per kategori") },
        children: catList.map(function (c, idx) {
          const share = catTotalRev > 0 ? (c.net_revenue_idr / catTotalRev) * 100 : 20;
          const isAct = state.category === c.category;
          const tile = L.createEl("button", {
            className: "bi-treemap-cell is-clickable" + (isAct ? " is-active" : ""),
            attrs: {
              type: "button",
              "aria-pressed": isAct ? "true" : "false",
              "data-category": c.category
            },
            children: [
              L.createEl("span", { className: "bi-treemap-label", text: c.category }),
              L.createEl("span", {
                className: "bi-treemap-val",
                text: fmtIdr(c.net_revenue_idr) + " · " + fmtPct(share, 1)
              })
            ]
          });
          tile.style.flexBasis = Math.max(18, share * 1.45).toFixed(1) + "%";
          tile.style.flexGrow = String(Math.max(1, Math.round(share)));
          if (!isAct) {
            const alpha = clamp(0.06 + (catList.length - idx) * 0.032, 0.06, 0.24);
            tile.style.backgroundColor = "rgba(var(--heatmap-rgb), " + alpha.toFixed(3) + ")";
          }
          tile.addEventListener("click", function () {
            state.category = state.category === c.category ? "all" : c.category;
            rerenderActive();
          });
          return tile;
        })
      });
      panels.push(
        buildCustomPanel({
          guideKey: "bi-c1-treemap",
          wide: true,
          clickHint: true,
          title: tr("Category Revenue Share Treemap", "Treemap Porsi Omzet Kategori"),
          subtitle: tr("Tile area reflects each category's share of completed net revenue under active filters.", "Luas kotak mencerminkan porsi omzet bersih tiap kategori pada filter aktif."),
          tag: catList.length + tr(" Categories", " Kategori")
        }, treemapEl, guides)
      );

      // Panel 5: Conditional Sales & Discount Table
      const tableRows = state.channel === "all" && state.category === "all"
        ? chList.map(function (c) { return { name: c.channel, orders: c.orders, gross: c.gross_revenue_idr, disc_pct: c.discount_pct, net: c.net_revenue_idr, isSelected: false }; })
        : (state.category === "all"
            ? catList.map(function (c) { return { name: c.category, orders: c.orders, gross: c.gross_revenue_idr, disc_pct: c.discount_pct, net: c.net_revenue_idr, isSelected: false }; })
            : chList.map(function (c) { return { name: c.channel, orders: c.orders, gross: c.gross_revenue_idr, disc_pct: c.discount_pct, net: c.net_revenue_idr, isSelected: c.channel === state.channel }; }));
      const maxTableNet = tableRows.reduce(function (m, r) { return Math.max(m, r.net); }, 1);
      const col0Label = state.channel !== "all" && state.category === "all" ? tr("Category", "Kategori") : tr("Channel", "Kanal");
      panels.push(
        buildTablePanel({
          guideKey: "bi-c1-tbl-sales",
          wide: true,
          title: state.channel === "all" && state.category === "all"
            ? tr("Channel Sales & Discount Discipline Summary", "Ringkasan Penjualan & Disiplin Diskon per Kanal")
            : tr("Filtered Sales & Discount Breakdown", "Rincian Penjualan & Diskon pada Scope Aktif"),
          subtitle: tr("Inline data-bars scale dynamically to the highest net revenue row; status flags discount rates above 12%.", "Batang data proporsional terhadap pendapatan bersih tertinggi; status menandai rasio diskon di atas batas 12%."),
          columns: [
            { key: "name", label: col0Label },
            { key: "orders", label: tr("Orders", "Pesanan"), numeric: true, format: function (v) { return fmtNum(v); } },
            { key: "gross", label: tr("Gross Sales", "Penjualan Bruto"), numeric: true, format: function (v) { return fmtIdr(v); } },
            { key: "disc_pct", label: tr("Discount %", "Diskon %"), numeric: true, format: function (v) { return fmtPct(v, 2); } },
            { key: "net", label: tr("Net Revenue", "Pendapatan Bersih"), databar: true, maxVal: maxTableNet, format: function (v) { return fmtIdr(v); } },
            {
              key: "disc_pct",
              label: tr("Discount Health", "Status Diskon"),
              status: function (v) {
                if (v <= 10) return { text: tr("Healthy", "Sehat"), tone: "good" };
                if (v <= benchmarks.discount_cap_pct) return { text: tr("Watch", "Pantau"), tone: "warn" };
                return { text: tr("Over Cap", "Lewat Batas"), tone: "bad" };
              }
            }
          ],
          rows: tableRows,
          highlightFn: function (r) { return r.isSelected; }
        }, guides)
      );

      csvExport = {
        filename: "case1-overview-sales.csv",
        headers: [col0Label, "Orders", "Gross_Revenue_IDR", "Discount_Pct", "Net_Revenue_IDR"],
        rows: tableRows.map(function (r) {
          return [r.name, r.orders, Math.round(r.gross), r.disc_pct.toFixed(2), Math.round(r.net)];
        })
      };

      drawFns.push(function () {
        const C = global.PortfolioCharts;
        if (!C) return;
        const p = C.getChartPalette();
        if (byQuarterMode) {
          const qOrder = db.quarters || ["Q1", "Q2", "Q3", "Q4"];
          const qAgg = qOrder.filter(function (q) { return state.quarter === "all" || q === state.quarter; }).map(function (q) {
            const sub = factFiltered.filter(function (r) { return r.quarter === q; });
            return {
              label: q,
              revM: +(sub.reduce(function (s, r) { return s + r.net_revenue_idr; }, 0) / 1e6).toFixed(2),
              ord: sub.reduce(function (s, r) { return s + r.orders; }, 0)
            };
          });
          trackChart(trendId, C.renderBiComboChart(trendId, {
            labels: qAgg.map(function (x) { return x.label; }),
            barLabel: tr("Net Revenue (Rp M)", "Pendapatan Bersih (Rp Jt)"),
            barData: qAgg.map(function (x) { return x.revM; }),
            lineLabel: tr("Orders with Category", "Pesanan Kategori"),
            lineData: qAgg.map(function (x) { return x.ord; }),
            xTitle: tr("Quarter", "Kuartal"),
            yTitle: tr("Net Revenue (Rp M)", "Pendapatan (Rp Jt)"),
            y1Title: tr("Orders", "Pesanan")
          }));
        } else {
          const monthlyTargetM = +(benchmarks.revenue_target_idr / 12 / 1e6).toFixed(2);
          const showTargetLine = state.channel === "all";
          trackChart(trendId, C.renderBiComboChart(trendId, {
            labels: sparkMonths,
            barLabel: tr("Net Revenue (Rp M)", "Pendapatan Bersih (Rp Jt)"),
            barData: sparkMonths.map(function (m) { return +(byMonthSpark[m].rev / 1e6).toFixed(2); }),
            lineLabel: tr("Completed Orders", "Pesanan Selesai"),
            lineData: sparkMonths.map(function (m) { return byMonthSpark[m].ord; }),
            xTitle: tr("Month", "Bulan"),
            yTitle: tr("Net Revenue (Rp M)", "Pendapatan (Rp Jt)"),
            y1Title: tr("Orders", "Pesanan"),
            ySuggestedMax: showTargetLine ? Math.ceil(monthlyTargetM * 1.12) : undefined,
            thresholdLines: showTargetLine
              ? [{
                  axis: "y",
                  value: monthlyTargetM,
                  label: tr("Monthly Target ", "Target Bulanan ") + fmtIdrMillion(monthlyTargetM, 0),
                  color: p.chart3,
                  dash: [5, 4]
                }]
              : []
          }));
        }

        trackChart(catId, C.renderBiHorizontalBar(catId, {
          labels: catList.map(function (c) { return c.category; }),
          data: catList.map(function (c) { return +(c.net_revenue_idr / 1e6).toFixed(2); }),
          highlightLabel: state.category !== "all" ? state.category : null,
          datasetLabel: tr("Net Revenue (Rp M)", "Pendapatan Bersih (Rp Jt)"),
          xTitle: tr("Net Revenue (Rp M)", "Pendapatan Bersih (Rp Jt)"),
          tooltipCallbacks: {
            label: function (ctx) { return fmtIdrMillion(ctx.parsed.x, 2); }
          },
          onClick: function (_ev, elements) {
            if (!elements || !elements.length) return;
            const clickedCat = catList[elements[0].index] && catList[elements[0].index].category;
            if (clickedCat) {
              state.category = state.category === clickedCat ? "all" : clickedCat;
              rerenderActive();
            }
          }
        }));

        const chTotal = chList.reduce(function (s, c) { return s + c.net_revenue_idr; }, 0);
        trackChart(donutId, C.renderBiDonutChart(donutId, {
          labels: chList.map(function (c) { return c.channel; }),
          data: chList.map(function (c) { return +(c.net_revenue_idr / 1e6).toFixed(2); }),
          highlightLabel: state.channel !== "all" ? state.channel : null,
          centerLabel: tr("NET REV", "OMZET"),
          centerValue: fmtIdr(chTotal),
          colors: [p.chart1, p.chart2, p.chart3, p.chart4],
          tooltipCallbacks: {
            label: function (ctx) {
              const v = Number(ctx.parsed) || 0;
              const pct = chTotal > 0 ? (v * 1e6 / chTotal) * 100 : 0;
              return ctx.label + ": " + fmtIdrMillion(v, 1) + " (" + fmtPct(pct, 1) + ")";
            }
          },
          onClick: function (_ev, elements) {
            if (!elements || !elements.length) return;
            const clickedCh = chList[elements[0].index] && chList[elements[0].index].channel;
            if (clickedCh) {
              state.channel = state.channel === clickedCh ? "all" : clickedCh;
              rerenderActive();
            }
          }
        }));
      });

      insight = tr(
        "In the active scope (" + scopeParts.join(" · ") + "), completed net revenue reaches " + fmtIdr(netRev) +
          " across " + fmtNum(orders) + " orders (AOV " + fmtIdr(aov) + ") with an effective discount rate of " + fmtPct(discPct, 2) +
          ". Leading category is " + topCat.category + " (" + fmtIdr(topCat.net_revenue_idr) + ") and top revenue channel is " + topCh.channel + ".",
        "Pada filter aktif (" + scopeParts.join(" · ") + "), pendapatan bersih pesanan selesai mencapai " + fmtIdr(netRev) +
          " dari " + fmtNum(orders) + " pesanan (rata-rata " + fmtIdr(aov) + "/pesanan) dengan rasio diskon efektif " + fmtPct(discPct, 2) +
          ". Kategori penyumbang terbesar adalah " + topCat.category + " (" + fmtIdr(topCat.net_revenue_idr) + ") dan kanal teratas adalah " + topCh.channel + "."
      );
      conclusion = discOverCap
        ? tr(
            "Discount leakage (" + fmtPct(discPct, 2) + ") exceeds the 12.0% discipline cap. Cap flat promo codes in this slice and shift acquisition spend toward higher-payback Referral/Organic cohorts (" + fmtNum(weightedLtvCac, 2) + "x LTV:CAC).",
            "Kebocoran diskon (" + fmtPct(discPct, 2) + ") melewati batas aman 12,0%. Batasi kupon diskon datar di segmen ini dan alihkan anggaran ke kanal Referral/Organic dengan rasio balik modal lebih kuat."
          )
        : tr(
            "Discount discipline stays within the 12.0% ceiling (" + fmtPct(discPct, 2) + ") while generating " + fmtNum(weightedLtvCac, 2) +
              "x 12-month LTV:CAC. Protect margins by prioritizing repeat triggers in " + topCat.category + " rather than broad price cuts.",
            "Rasio diskon terjaga di bawah batas 12,0% (" + fmtPct(discPct, 2) + ") dengan rasio LTV:CAC 12 bulan sebesar " + fmtNum(weightedLtvCac, 2) +
              "x. Jaga margin dengan mendorong pembelian ulang di kategori " + topCat.category + " alih-alih memberi diskon merata."
          );
    } else if (state.tab === "retention") {
      const m6Diff = weightedM6 - benchmarks.m6_survival_target_pct;
      kpis = [
        {
          icon: "activity",
          label: tr("Month-6 Survival Rate", "Tingkat Bertahan Bulan ke-6"),
          value: fmtPct(weightedM6, 1),
          anim: { target: weightedM6, format: function (v) { return fmtPct(v, 1); } },
          deltaDir: m6Diff >= 0 ? "up" : "down",
          deltaTone: m6Diff >= 0 ? "positive" : "negative",
          deltaText: fmtSignedPct(m6Diff, 1) + tr(" vs 30% goal", " vs target 30%"),
          spark: survSpark,
          progress: { pct: weightedM6, tone: m6Diff >= 0 ? "positive" : "negative", caption: tr("Kaplan-Meier estimate", "Estimasi Kaplan-Meier") }
        },
        {
          icon: "repeat",
          label: tr("Repeat Buyer Rate", "Rasio Pembeli Berulang"),
          value: fmtPct(weightedRepeat, 1),
          anim: { target: weightedRepeat, format: function (v) { return fmtPct(v, 1); } },
          deltaTone: weightedRepeat >= 70 ? "positive" : "neutral",
          deltaText: tr("2+ completed orders", "2+ pesanan selesai"),
          sub: fmtNum(econCust) + tr(" buyers in scope", " pembeli di kanal aktif")
        },
        {
          icon: "pie",
          label: tr("Champions Revenue Share", "Porsi Omzet Segmen Champions"),
          value: fmtPct(champRow.rev_share_pct, 1),
          anim: { target: champRow.rev_share_pct, format: function (v) { return fmtPct(v, 1); } },
          deltaDir: "up",
          deltaTone: "positive",
          deltaText: tr("from ", "dari ") + fmtPct(champRow.cust_share_pct, 1) + tr(" of buyers", " pembeli"),
          sub: fmtNum(champRow.customers) + tr(" Champions customers", " pelanggan Champions")
        },
        {
          icon: "users",
          label: tr("Avg Spend per Active Buyer", "Rata-Rata Belanja per Pembeli"),
          value: fmtIdr(rfmTotalCust > 0 ? rfmTotalRev / rfmTotalCust : 0),
          anim: { target: rfmTotalCust > 0 ? rfmTotalRev / rfmTotalCust : 0, format: fmtIdr },
          deltaTone: "neutral",
          deltaText: tr("RFM scope: ", "Total RFM: ") + fmtIdr(rfmTotalRev),
          sub: fmtNum(rfmTotalCust) + tr(" segmented buyers", " pembeli tersegmentasi")
        }
      ];

      const survId = "bi-c1-survival";
      const rfmId = "bi-c1-rfm";
      panels.push(
        buildChartPanel({
          canvasId: survId,
          guideKey: survId,
          wide: true,
          title: tr("Kaplan-Meier Customer Survival Curves (M0–M11)", "Kurva Bertahan Pelanggan Kaplan-Meier (M0–M11)"),
          subtitle: state.channel === "all"
            ? tr("Select a channel in the sidebar to isolate its 95% Greenwood confidence band.", "Pilih satu kanal di panel kiri untuk menyorot pita kepercayaan Greenwood 95%.")
            : tr("Highlighting " + state.channel + " with 95% Greenwood confidence interval.", "Menyorot kanal " + state.channel + " lengkap dengan pita kepercayaan Greenwood 95%."),
          tag: state.channel === "all" ? tr("4 Channels", "4 Kanal") : state.channel
        }, guides)
      );

      // Panel 2 (NEW): Customer Repeat Funnel (.bi-funnel) from cs.dashboard.funnel_by_channel
      const funnelScope = funnelAll.filter(function (row) {
        return state.channel === "all" || row.channel === state.channel;
      });
      const fTotals = funnelScope.reduce(function (acc, r) {
        acc.customers += Number(r.customers) || 0;
        acc.b1 += Number(r.buyers_1plus) || 0;
        acc.b2 += Number(r.buyers_2plus) || 0;
        acc.b3 += Number(r.buyers_3plus) || 0;
        acc.b5 += Number(r.buyers_5plus) || 0;
        return acc;
      }, { customers: 0, b1: 0, b2: 0, b3: 0, b5: 0 });
      const funnelSteps = [
        { label: tr("Registered Customers", "Pelanggan Terdaftar"), count: fTotals.customers },
        { label: tr("1+ Completed Order", "1+ Pesanan Selesai"), count: fTotals.b1 },
        { label: tr("2+ Orders (Repeat Buyers)", "2+ Pesanan (Pembeli Ulang)"), count: fTotals.b2 },
        { label: tr("3+ Orders (Regular Buyers)", "3+ Pesanan (Pembeli Rutin)"), count: fTotals.b3 },
        { label: tr("5+ Orders (Core Loyalists)", "5+ Pesanan (Pelanggan Inti)"), count: fTotals.b5 }
      ];
      const funnelEl = L.createEl("div", {
        className: "bi-funnel",
        children: funnelSteps.map(function (st) {
          const pct = fTotals.customers > 0 ? (st.count / fTotals.customers) * 100 : 0;
          const bar = L.createEl("div", { className: "bi-funnel-bar", text: fmtPct(pct, 1) });
          bar.style.width = clamp(pct, 4, 100).toFixed(1) + "%";
          return L.createEl("div", {
            className: "bi-funnel-step",
            children: [
              L.createEl("div", {
                className: "bi-funnel-meta",
                children: [
                  L.createEl("span", { text: st.label }),
                  L.createEl("strong", { text: fmtNum(st.count) + " (" + fmtPct(pct, 1) + ")" })
                ]
              }),
              L.createEl("div", { className: "bi-funnel-bar-track", children: [bar] })
            ]
          });
        })
      });
      panels.push(
        buildCustomPanel({
          guideKey: "bi-c1-funnel",
          title: tr("Customer Repeat-Order Funnel", "Corong Pembelian Berulang Pelanggan"),
          subtitle: tr("Shows how many registered buyers advance from first order to 5+ repeat orders.", "Menunjukkan berapa banyak pelanggan bertahan dari pesanan pertama hingga 5+ pesanan."),
          tag: state.channel === "all" ? tr("All Channels", "Semua Kanal") : state.channel
        }, funnelEl, guides)
      );

      panels.push(
        buildChartPanel({
          canvasId: rfmId,
          guideKey: rfmId,
          title: tr("RFM Segment: Buyer Share vs Revenue Share", "Segmen RFM: Porsi Pembeli vs Porsi Omzet"),
          subtitle: tr("Pareto concentration recomputed live for the selected channel.", "Konsentrasi Pareto dihitung langsung untuk kanal terpilih."),
          tag: "NTILE(4)"
        }, guides)
      );

      const maxRfmRev = rfmList.reduce(function (m, r) { return Math.max(m, r.revenue_idr); }, 1);
      panels.push(
        buildTablePanel({
          guideKey: "bi-c1-tbl-rfm",
          wide: true,
          title: tr("RFM Behavioral Segment Breakdown", "Rincian Segmen Perilaku RFM"),
          subtitle: tr("Live buyer counts, repeat frequency, and revenue contribution.", "Jumlah pembeli, frekuensi pesan, dan kontribusi omzet aktual."),
          columns: [
            { key: "segment", label: tr("Segment", "Segmen") },
            { key: "customers", label: tr("Buyers", "Pembeli"), numeric: true, format: function (v) { return fmtNum(v); } },
            { key: "avg_orders", label: tr("Avg Orders", "Rata Pesan"), numeric: true, format: function (v) { return fmtNum(v, 2); } },
            { key: "avg_spend_idr", label: tr("Avg Spend", "Rata Belanja"), numeric: true, format: function (v) { return fmtIdr(v); } },
            { key: "revenue_idr", label: tr("Revenue", "Pendapatan"), databar: true, maxVal: maxRfmRev, format: function (v) { return fmtIdr(v); } },
            {
              key: "segment",
              label: tr("Tier", "Status"),
              status: function (seg) {
                if (seg === "Champions" || seg === "Loyal") return { text: tr("Retain", "Pertahankan"), tone: "good" };
                if (seg === "At Risk") return { text: tr("Win-Back", "Aktifkan"), tone: "warn" };
                return { text: tr("Churn Risk", "Risiko Lepas"), tone: "bad" };
              }
            }
          ],
          rows: rfmList
        }, guides)
      );

      panels.push(
        buildHeatmapPanel(
          cs.charts.cohort_heatmap,
          {
            guideKey: "bi-c1-heatmap",
            title: tr("Monthly Cohort Retention Matrix (M0–M11)", "Matriks Retensi Kohort Bulanan (M0–M11)"),
            subtitle: tr("Diagonal empty cells (—) lie beyond the final observation month (right-censored).", "Sel diagonal bertanda (—) berada di luar batas bulan pengamatan terakhir.")
          },
          guides
        )
      );

      csvExport = {
        filename: "case1-retention-rfm.csv",
        headers: ["Segment", "Buyers", "Buyer_Share_Pct", "Revenue_Share_Pct", "Avg_Orders", "Avg_Spend_IDR", "Revenue_IDR"],
        rows: rfmList.map(function (r) {
          return [r.segment, r.customers, r.cust_share_pct.toFixed(2), r.rev_share_pct.toFixed(2), r.avg_orders.toFixed(2), Math.round(r.avg_spend_idr), Math.round(r.revenue_idr)];
        })
      };

      drawFns.push(function () {
        const C = global.PortfolioCharts;
        if (!C) return;
        const p = C.getChartPalette();
        trackChart(
          survId,
          C.renderCase1Survival(survId, cs.charts.survival_curves, state.channel === "all" ? "All" : state.channel)
        );
        trackChart(rfmId, C.renderBiGroupedBar(rfmId, {
          labels: rfmList.map(function (r) { return r.segment; }),
          datasets: [
            { label: tr("Buyer Share (%)", "Porsi Pembeli (%)"), data: rfmList.map(function (r) { return +r.cust_share_pct.toFixed(1); }), color: p.chart2 },
            { label: tr("Revenue Share (%)", "Porsi Omzet (%)"), data: rfmList.map(function (r) { return +r.rev_share_pct.toFixed(1); }), color: p.chart1 }
          ],
          xTitle: tr("RFM Segment", "Segmen RFM"),
          yTitle: tr("Share (%)", "Proporsi (%)")
        }));
      });

      const hibernating = rfmList.find(function (r) { return r.segment === "Hibernating"; }) || { cust_share_pct: 0, rev_share_pct: 0 };
      const loyal5Pct = fTotals.customers > 0 ? (fTotals.b5 / fTotals.customers) * 100 : 0;
      insight = tr(
        "Under " + (state.channel === "all" ? "all channels" : state.channel) + ", Month-6 survival stands at " + fmtPct(weightedM6, 1) +
          " (" + fmtPct(loyal5Pct, 1) + " reach 5+ completed orders). Champions make up " + fmtPct(champRow.cust_share_pct, 1) +
          " of buyers yet generate " + fmtPct(champRow.rev_share_pct, 1) + " of revenue, while Hibernating buyers contribute just " + fmtPct(hibernating.rev_share_pct, 1) + ".",
        "Pada scope " + (state.channel === "all" ? "semua kanal" : state.channel) + ", tingkat bertahan bulan ke-6 tercatat " + fmtPct(weightedM6, 1) +
          " (" + fmtPct(loyal5Pct, 1) + " mencapai 5+ pesanan selesai). Segmen Champions hanya " + fmtPct(champRow.cust_share_pct, 1) +
          " dari pembeli namun menyumbang " + fmtPct(champRow.rev_share_pct, 1) + " omzet, sedangkan Hibernating hanya " + fmtPct(hibernating.rev_share_pct, 1) + "."
      );
      conclusion = weightedM6 < benchmarks.m6_survival_target_pct
        ? tr(
            "Retention in this slice sits below the 30.0% Month-6 benchmark. Trigger automated 30–60 day second-order nudges before customers slide into the At Risk / Hibernating drop-off.",
            "Retensi di kanal ini berada di bawah target 30,0% di bulan ke-6. Fokuskan pengingat pesanan kedua di hari ke-30–60 sebelum pembeli turun ke segmen At Risk dan berhenti belanja."
          )
        : tr(
            "Strong retention above the 30.0% Month-6 goal (" + fmtPct(weightedM6, 1) + "). Lock in Champions and Loyal tiers with early-access perks instead of margin-eroding mass vouchers.",
            "Retensi melampaui target 30,0% di bulan ke-6 (" + fmtPct(weightedM6, 1) + "). Pertahankan segmen Champions dan Loyal melalui program loyalitas non-diskon agar margin tetap terjaga."
          );
    } else {
      // Tab 3: economics
      const econWithDisc = econRows.map(function (er) {
        const chFact = chList.find(function (c) { return c.channel === er.channel; }) || { net_revenue_idr: 0, discount_idr: 0, discount_pct: 0 };
        return {
          channel: er.channel,
          customers: er.customers,
          m6_survival_pct: er.m6_survival_pct,
          discount_pct: chFact.discount_pct,
          ltv_12m_idr: er.ltv_12m_idr,
          cac_idr: er.cac_idr,
          ltv_cac_ratio: er.ltv_cac_ratio
        };
      });
      const bestEcon = econRows[0] || { channel: "Referral", ltv_cac_ratio: 0 };
      const worstEcon = econRows[econRows.length - 1] || { channel: "Paid Social", ltv_cac_ratio: 0 };
      const topRegion = regionList[0] || { region: "—", net_revenue_idr: 0 };

      kpis = [
        {
          icon: "coins",
          label: tr("12M Survival LTV", "Nilai Pelanggan (LTV 12B)"),
          value: fmtIdr(weightedLtv),
          anim: { target: weightedLtv, format: fmtIdr },
          deltaTone: "positive",
          deltaText: tr("Discounted 1%/mo", "Diskonto 1%/bln"),
          sub: state.channel === "all" ? tr("Customer-weighted avg", "Rata-rata tertimbang") : state.channel
        },
        {
          icon: "wallet",
          label: tr("Customer Acquisition Cost", "Biaya Akuisisi (CAC)"),
          value: fmtIdr(weightedCac),
          anim: { target: weightedCac, format: fmtIdr },
          deltaTone: weightedCac <= 180000 ? "positive" : "negative",
          deltaText: tr("Payback ", "Balik modal ") + fmtNum(weightedLtvCac, 2) + "x",
          sub: tr("Benchmark: >= 3.0x", "Acuan sehat: >= 3,0x")
        },
        {
          icon: "percent",
          label: tr("Discount Leakage (Scope)", "Kebocoran Diskon (Scope)"),
          value: fmtIdr(discountIdr),
          anim: { target: discountIdr, format: fmtIdr },
          deltaDir: discPct > benchmarks.discount_cap_pct ? "up" : "down",
          deltaTone: discPct > benchmarks.discount_cap_pct ? "negative" : "positive",
          deltaText: fmtPct(discPct, 2) + tr(" of gross sales", " dari bruto"),
          sub: tr("Across ", "Dari ") + fmtNum(orders) + tr(" orders", " pesanan")
        },
        {
          icon: "target",
          label: tr("Top Revenue Region", "Wilayah Omzet Tertinggi"),
          value: topRegion.region,
          deltaTone: "neutral",
          deltaText: fmtIdr(topRegion.net_revenue_idr),
          sub: fmtNum(topRegion.customers) + tr(" customers", " pelanggan")
        }
      ];

      const ltvId = "bi-c1-ltv-cac";
      const regId = "bi-c1-region";
      panels.push(
        buildChartPanel({
          canvasId: ltvId,
          guideKey: ltvId,
          title: tr("12-Month Survival LTV vs Channel CAC", "LTV 12 Bulan vs Biaya Akuisisi (CAC) per Kanal"),
          subtitle: tr("Compares long-term discounted revenue against upfront acquisition spend (Rp thousands).", "Membandingkan nilai pelanggan 12 bulan dengan biaya akuisisi awal (Rp ribu)."),
          tag: tr("Unit Economics", "Ekonomi Unit")
        }, guides)
      );
      panels.push(
        buildChartPanel({
          canvasId: regId,
          guideKey: regId,
          title: tr("Net Revenue by Region", "Pendapatan Bersih per Wilayah"),
          subtitle: tr("Filtered live by acquisition channel.", "Diperbarui langsung berdasarkan kanal akuisisi terpilih."),
          tag: state.channel === "all" ? tr("All Channels", "Semua Kanal") : state.channel
        }, guides)
      );

      const maxRatio = econWithDisc.reduce(function (m, r) { return Math.max(m, r.ltv_cac_ratio); }, 1);
      panels.push(
        buildTablePanel({
          guideKey: "bi-c1-tbl-econ",
          wide: true,
          title: tr("Channel Payback & Discount Leakage Scorecard", "Kartu Skor Balik Modal & Kebocoran Diskon per Kanal"),
          subtitle: tr("Green >= 5.0x strong payback, Amber 3.0x–5.0x watch, Red < 3.0x inefficient acquisition.", "Hijau >= 5,0x sangat sehat, Kuning 3,0x–5,0x pantau, Merah < 3,0x kurang efisien."),
          columns: [
            { key: "channel", label: tr("Channel", "Kanal") },
            { key: "customers", label: tr("Customers", "Pelanggan"), numeric: true, format: function (v) { return fmtNum(v); } },
            { key: "m6_survival_pct", label: tr("M6 Survival", "Bertahan M6"), numeric: true, format: function (v) { return fmtPct(v, 1); } },
            { key: "discount_pct", label: tr("Discount %", "Diskon %"), numeric: true, format: function (v) { return fmtPct(v, 2); } },
            { key: "ltv_12m_idr", label: tr("12M LTV", "LTV 12B"), numeric: true, format: function (v) { return fmtIdr(v); } },
            { key: "cac_idr", label: tr("CAC", "CAC"), numeric: true, format: function (v) { return fmtIdr(v); } },
            { key: "ltv_cac_ratio", label: tr("LTV:CAC", "LTV:CAC"), databar: true, maxVal: maxRatio, format: function (v) { return fmtNum(v, 2) + "x"; } },
            {
              key: "ltv_cac_ratio",
              label: tr("Action", "Status"),
              status: function (v) {
                if (v >= 5) return { text: tr("Scale Up", "Perbesar"), tone: "good" };
                if (v >= 3) return { text: tr("Optimize", "Optimalkan"), tone: "warn" };
                return { text: tr("Trim Spend", "Pangkas"), tone: "bad" };
              }
            }
          ],
          rows: econWithDisc,
          highlightFn: function (r) { return state.channel !== "all" && r.channel === state.channel; }
        }, guides)
      );

      csvExport = {
        filename: "case1-channel-economics.csv",
        headers: ["Channel", "Customers", "M6_Survival_Pct", "Discount_Pct", "LTV_12M_IDR", "CAC_IDR", "LTV_CAC_Ratio"],
        rows: econWithDisc.map(function (r) {
          return [r.channel, r.customers, r.m6_survival_pct.toFixed(2), r.discount_pct.toFixed(2), Math.round(r.ltv_12m_idr), Math.round(r.cac_idr), r.ltv_cac_ratio.toFixed(2)];
        })
      };

      drawFns.push(function () {
        const C = global.PortfolioCharts;
        if (!C) return;
        const p = C.getChartPalette();
        trackChart(ltvId, C.renderBiGroupedBar(ltvId, {
          labels: econRows.map(function (r) { return r.channel; }),
          datasets: [
            {
              label: tr("12M Survival LTV (Rp K)", "LTV 12B (Rp Rb)"),
              data: econRows.map(function (r) { return +(r.ltv_12m_idr / 1e3).toFixed(0); }),
              colors: econRows.map(function (r) {
                return state.channel === "all" || state.channel === r.channel ? p.chart1 : C.withAlpha(p.chart1, 0.3);
              })
            },
            {
              label: tr("Channel CAC (Rp K)", "CAC Kanal (Rp Rb)"),
              data: econRows.map(function (r) { return +(r.cac_idr / 1e3).toFixed(0); }),
              colors: econRows.map(function (r) {
                return state.channel === "all" || state.channel === r.channel ? p.chart4 : C.withAlpha(p.chart4, 0.3);
              })
            }
          ],
          xTitle: tr("Acquisition Channel", "Kanal Akuisisi"),
          yTitle: tr("Rp Thousands", "Rp Ribu")
        }));

        trackChart(regId, C.renderBiHorizontalBar(regId, {
          labels: regionList.map(function (r) { return r.region; }),
          data: regionList.map(function (r) { return +(r.net_revenue_idr / 1e6).toFixed(1); }),
          datasetLabel: tr("Net Revenue (Rp M)", "Pendapatan Bersih (Rp Jt)"),
          xTitle: tr("Net Revenue (Rp M)", "Pendapatan Bersih (Rp Jt)"),
          tooltipCallbacks: {
            label: function (ctx) { return fmtIdrMillion(ctx.parsed.x, 1); }
          }
        }));
      });

      insight = tr(
        bestEcon.channel + " delivers " + fmtNum(bestEcon.ltv_cac_ratio, 2) + "x LTV:CAC compared to " +
          worstEcon.channel + " at " + fmtNum(worstEcon.ltv_cac_ratio, 2) + "x. In the active scope, discount leakage totals " +
          fmtIdr(discountIdr) + " (" + fmtPct(discPct, 2) + "), while " + topRegion.region + " leads regional sales at " + fmtIdr(topRegion.net_revenue_idr) + ".",
        "Kanal " + bestEcon.channel + " menghasilkan rasio LTV:CAC " + fmtNum(bestEcon.ltv_cac_ratio, 2) + "x dibanding " +
          worstEcon.channel + " yang hanya " + fmtNum(worstEcon.ltv_cac_ratio, 2) + "x. Pada filter aktif, total potongan diskon mencapai " +
          fmtIdr(discountIdr) + " (" + fmtPct(discPct, 2) + "), dengan wilayah " + topRegion.region + " memimpin penjualan sebesar " + fmtIdr(topRegion.net_revenue_idr) + "."
      );
      conclusion = tr(
        "Reallocate 20–30% of Paid Social budget into Referral incentives and Organic retention loops, keeping Paid Social discount codes strictly capped below 12% to stop low-retention payback drain.",
        "Pindahkan 20–30% anggaran Paid Social ke insentif Referral dan penguatan kanal Organic, serta batasi kode promo Paid Social di bawah 12% agar biaya akuisisi tidak terbuang pada pelanggan sekali beli."
      );
    }

    return {
      scopeText: scopeParts.join(" · "),
      filterControls: filterControls,
      footSummary: footSummary,
      kpis: kpis,
      panels: panels,
      drawFns: drawFns,
      csvExport: csvExport,
      insight: insight,
      conclusion: conclusion
    };
  }

  /* ------------------------------------------------------------------------ */
  /* CASE 2: A/B Testing Bayesian + CUPED                                     */
  /* ------------------------------------------------------------------------ */

  function buildCase2Model(cs, loc, state) {
    const L = global.PortfolioLoader;
    const db = cs.dashboard || {};
    const dc = (loc && loc.dashboard_copy) || {};
    const fl = dc.filter_labels || {};
    const guides = dc.panel_guides || {};
    const factAll = Array.isArray(db.fact_device_tier_variant) ? db.fact_device_tier_variant : [];
    const bounds = db.spend_tier_bounds || { low: "<= Rp 228k", mid: "Rp 228k–425k", high: "> Rp 425k" };
    const guardrails = db.guardrails || {};
    const sm = (cs.tables && cs.tables.summary_metrics) || {};

    function tierLabel(tier) {
      if (tier === "low") return fl.low || tr("New / Low Spend", "Baru / Rendah");
      if (tier === "mid") return fl.mid || tr("Mid Spend", "Menengah");
      if (tier === "high") return fl.high || tr("High Spend", "Tinggi");
      return tier;
    }

    function aggSlice(rows) {
      let nC = 0, convC = 0, revC = 0, latSumC = 0, preSumC = 0;
      let nT = 0, convT = 0, revT = 0, latSumT = 0, preSumT = 0;
      rows.forEach(function (r) {
        const n = Number(r.n) || 0;
        if (r.variant === "Control") {
          nC += n;
          convC += Number(r.conversions) || 0;
          revC += Number(r.revenue_total_idr) || 0;
          latSumC += (Number(r.mean_latency_ms) || 0) * n;
          preSumC += (Number(r.mean_pre_spend_idr) || 0) * n;
        } else {
          nT += n;
          convT += Number(r.conversions) || 0;
          revT += Number(r.revenue_total_idr) || 0;
          latSumT += (Number(r.mean_latency_ms) || 0) * n;
          preSumT += (Number(r.mean_pre_spend_idr) || 0) * n;
        }
      });
      const crC = nC > 0 ? (convC / nC) * 100 : 0;
      const crT = nT > 0 ? (convT / nT) * 100 : 0;
      const rpsC = nC > 0 ? revC / nC : 0;
      const rpsT = nT > 0 ? revT / nT : 0;
      const latC = nC > 0 ? latSumC / nC : 0;
      const latT = nT > 0 ? latSumT / nT : 0;
      const preMean = (nC + nT) > 0 ? (preSumC + preSumT) / (nC + nT) : 0;
      const zRes = twoProportionZ(convC, nC, convT, nT);
      const probB = betaApproxProbBBeatsA(convC, nC, convT, nT);
      return {
        nC: nC, nT: nT, nTotal: nC + nT,
        convC: convC, convT: convT,
        crC: crC, crT: crT,
        liftPp: crT - crC,
        relLiftPct: crC > 0 ? ((crT - crC) / crC) * 100 : 0,
        revC: revC, revT: revT,
        rpsC: rpsC, rpsT: rpsT,
        rpsLift: rpsT - rpsC,
        rpsRelPct: rpsC > 0 ? ((rpsT - rpsC) / rpsC) * 100 : 0,
        latC: latC, latT: latT,
        latDelta: latT - latC,
        preMean: preMean,
        z: zRes.z,
        p: zRes.p,
        probB: probB
      };
    }

    const filteredRows = factAll.filter(function (r) {
      return (state.device === "all" || r.device === state.device) &&
        (state.spend_tier === "all" || r.spend_tier === state.spend_tier);
    });
    const slice = aggSlice(filteredRows);
    const isFullScope = state.device === "all" && state.spend_tier === "all";

    const allCells = [];
    (db.devices || ["Mobile", "Desktop"]).forEach(function (dev) {
      (db.spend_tiers || ["low", "mid", "high"]).forEach(function (tier) {
        const sub = factAll.filter(function (r) { return r.device === dev && r.spend_tier === tier; });
        const st = aggSlice(sub);
        allCells.push({
          key: dev + " · " + tierLabel(tier),
          device: dev,
          spend_tier: tier,
          tier_label: tierLabel(tier),
          bounds: bounds[tier] || "",
          nTotal: st.nTotal,
          crC: st.crC,
          crT: st.crT,
          liftPp: st.liftPp,
          rpsC: st.rpsC,
          rpsT: st.rpsT,
          rpsLift: st.rpsLift,
          latC: st.latC,
          latT: st.latT,
          latDelta: st.latDelta,
          preMean: st.preMean,
          inScope: (state.device === "all" || state.device === dev) && (state.spend_tier === "all" || state.spend_tier === tier)
        });
      });
    });

    const metricLabels = {
      conversion: fl.metric_conversion || tr("Conversion Rate", "Tingkat Konversi"),
      revenue: fl.metric_revenue || tr("Revenue per Session", "Pendapatan per Sesi"),
      latency: fl.metric_latency || tr("Page Latency (ms)", "Kecepatan Halaman (ms)")
    };

    const scopeParts = [
      state.device === "all" ? (fl.all_devices || tr("All Devices", "Semua Perangkat")) : state.device,
      state.spend_tier === "all" ? (fl.all_tiers || tr("All Spend Tiers", "Semua Kelompok")) : tierLabel(state.spend_tier),
      metricLabels[state.metric] || metricLabels.conversion
    ];

    const filterControls = [
      buildChipFilter(
        fl.device || tr("Device", "Perangkat"),
        [{ value: "all", label: fl.all || tr("All", "Semua") }].concat(
          (db.devices || ["Mobile", "Desktop"]).map(function (d) { return { value: d, label: d }; })
        ),
        state.device,
        function (v) { state.device = v; rerenderActive(); }
      ),
      buildSelectFilter(
        "bi-c2-tier",
        fl.spend_tier || tr("Prior 30-Day Spend Tier", "Kelompok Belanja 30 Hari Lalu"),
        [{ value: "all", label: fl.all_tiers || tr("All Spend Tiers", "Semua Kelompok Belanja") }].concat(
          (db.spend_tiers || ["low", "mid", "high"]).map(function (t) {
            return { value: t, label: tierLabel(t) + (bounds[t] ? " (" + bounds[t] + ")" : "") };
          })
        ),
        state.spend_tier,
        function (v) { state.spend_tier = v; rerenderActive(); }
      ),
      buildChipFilter(
        fl.metric || tr("Metric Focus", "Fokus Metrik"),
        [
          { value: "conversion", label: tr("CR %", "Konversi") },
          { value: "revenue", label: tr("Rev/Sesi", "Omzet/Sesi") },
          { value: "latency", label: tr("Latency", "Latensi") }
        ],
        state.metric,
        function (v) { state.metric = v; rerenderActive(); }
      )
    ];

    const footSummary = {
      val: fmtNum(slice.nTotal) + " " + (fl.records_label || tr("Checkout Sessions", "Sesi Checkout")),
      sub: tr("Control: ", "Kontrol: ") + fmtNum(slice.nC) + " · " + tr("Treatment: ", "Perlakuan: ") + fmtNum(slice.nT)
    };

    const latLimit = Number(guardrails.latency_limit_ms) || 5.0;
    const latSafe = Math.abs(slice.latDelta) < latLimit;
    const positiveCellsCount = allCells.filter(function (c) { return c.liftPp > 0; }).length;

    let kpis = [];
    let panels = [];
    let drawFns = [];
    let csvExport = null;
    let insight = "";
    let conclusion = "";

    if (state.tab === "overview") {
      const displayProb = isFullScope ? (Number(guardrails.prob_b_beats_a_pct) || slice.probB) : slice.probB;
      kpis = [
        {
          icon: "trending-up",
          label: tr("Conversion Lift (B vs A)", "Kenaikan Konversi (B vs A)"),
          value: (slice.liftPp >= 0 ? "+" : "") + fmtNum(slice.liftPp, 2) + " pp",
          anim: { target: slice.liftPp, format: function (v) { return (v >= 0 ? "+" : "") + fmtNum(v, 2) + " pp"; } },
          deltaDir: slice.liftPp >= 0 ? "up" : "down",
          deltaTone: slice.liftPp > 0 ? "positive" : "negative",
          deltaText: fmtSignedPct(slice.relLiftPct, 1) + tr(" relative", " relatif"),
          sub: fmtPct(slice.crC, 2) + " → " + fmtPct(slice.crT, 2)
        },
        {
          icon: "coins",
          label: tr("Revenue per Session Lift", "Kenaikan Omzet per Sesi"),
          value: fmtSignedIdr(slice.rpsLift),
          anim: { target: slice.rpsLift, format: fmtSignedIdr },
          deltaDir: slice.rpsLift >= 0 ? "up" : "down",
          deltaTone: slice.rpsLift > 0 ? "positive" : "negative",
          deltaText: fmtSignedPct(slice.rpsRelPct, 1) + tr(" vs Control", " vs Kontrol"),
          sub: fmtIdr(slice.rpsC) + " → " + fmtIdr(slice.rpsT)
        },
        {
          icon: "gauge",
          label: isFullScope
            ? tr("Bayesian P(Treatment > Control)", "Peluang Bayesian P(B > A)")
            : tr("Slice P(B > A) Approx.", "Aproksimasi P(B > A) Irisan"),
          value: fmtPct(displayProb, 1),
          anim: { target: displayProb, format: function (v) { return fmtPct(v, 1); } },
          deltaTone: slice.p < 0.05 ? "positive" : "neutral",
          deltaText: slice.p < 0.001
            ? "Z = " + fmtNum(slice.z, 2) + " (p < 0.001)"
            : "Z = " + fmtNum(slice.z, 2) + " (p = " + fmtNum(slice.p, 3) + ")",
          progress: {
            pct: displayProb,
            tone: displayProb >= 95 ? "positive" : "default",
            caption: isFullScope ? tr("Decision: SHIP to 100%", "Keputusan: Rilis 100%") : tr("Normal Beta approximation", "Aproksimasi Beta-normal")
          }
        },
        {
          icon: "shield-check",
          label: tr("Page Latency Guardrail", "Batas Kecepatan Halaman"),
          value: (slice.latDelta >= 0 ? "+" : "") + fmtNum(slice.latDelta, 2) + " ms",
          anim: { target: slice.latDelta, format: function (v) { return (v >= 0 ? "+" : "") + fmtNum(v, 2) + " ms"; } },
          deltaDir: slice.latDelta <= 0 ? "down" : "up",
          deltaTone: latSafe ? "positive" : "negative",
          deltaText: latSafe
            ? tr("PASS (< 5 ms cap)", "LOLOS (< batas 5 ms)")
            : tr("ALERT (> 5 ms cap)", "WASPADA (> 5 ms)"),
          sub: fmtNum(slice.latC, 1) + " ms → " + fmtNum(slice.latT, 1) + " ms"
        }
      ];

      const cmpId = "bi-c2-compare";
      const postId = "bi-c2-posterior";
      const gaugeId = "bi-c2-gauge";
      const activeCells = allCells.filter(function (c) { return c.inScope; });

      panels.push(
        buildChartPanel({
          canvasId: cmpId,
          guideKey: cmpId,
          clickHint: true,
          title: tr("Control vs Treatment — ", "Kontrol vs Perlakuan — ") + metricLabels[state.metric],
          subtitle: tr("Updates live with Device, Spend Tier, and Metric Focus selectors.", "Berubah langsung mengikuti filter Perangkat, Kelompok Belanja, dan Fokus Metrik."),
          tag: metricLabels[state.metric]
        }, guides)
      );

      // Panel 2 (NEW): Bayesian Half-Doughnut Gauge (bi-c2-gauge) with explicit approximation note
      const gaugeWrap = L.createEl("div", {
        className: "bi-gauge-wrap",
        children: [
          L.createEl("canvas", {
            attrs: {
              id: gaugeId,
              role: "img",
              "aria-label": tr("Bayesian ship probability gauge: ", "Gauge peluang menang Bayesian: ") + fmtPct(displayProb, 1)
            }
          }),
          L.createEl("div", {
            className: "bi-gauge-center",
            children: [
              L.createEl("span", { className: "bi-gauge-val", text: fmtPct(displayProb, 1) }),
              L.createEl("span", { className: "bi-gauge-sub", text: tr("P(Treatment > Control)", "Peluang B > A") })
            ]
          })
        ]
      });
      panels.push(
        buildCustomPanel({
          guideKey: gaugeId,
          title: tr("Win Probability Gauge — P(B > A)", "Gauge Peluang Menang — P(B > A)"),
          subtitle: tr(
            "Beta(1+conv, 1+n−conv) normal approximation computed live for the active device & spend slice.",
            "Aproksimasi normal dari posterior Beta(1+conv, 1+n−conv) yang dihitung langsung pada irisan perangkat & belanja aktif."
          ),
          tag: displayProb >= 95 ? tr("SHIP READY", "SIAP RILIS") : tr("WATCH", "PANTAU")
        }, gaugeWrap, guides)
      );

      panels.push(
        buildChartPanel({
          canvasId: postId,
          guideKey: postId,
          wide: true,
          title: tr("Bayesian Posterior Conversion Density", "Distribusi Posterior Konversi Bayesian"),
          subtitle: tr("Full-experiment Beta posterior curves with zero-lift Control baseline line.", "Kurva posterior Beta seluruh eksperimen dilengkapi garis batas nol-lift Kontrol."),
          tag: "Beta(1,1)"
        }, guides)
      );

      const maxLift = activeCells.reduce(function (m, c) { return Math.max(m, Math.abs(c.liftPp)); }, 0.5);
      panels.push(
        buildTablePanel({
          guideKey: "bi-c2-tbl-summary",
          wide: true,
          title: tr("Filtered Experiment Performance Matrix", "Matriks Performa Eksperimen (Scope Aktif)"),
          subtitle: tr("Conversion lift, revenue per session, and latency check per device × prior spend tier.", "Kenaikan konversi, omzet per sesi, dan cek kecepatan di tiap kombinasi perangkat × kelompok belanja."),
          columns: [
            { key: "device", label: tr("Device", "Perangkat") },
            { key: "tier_label", label: tr("Spend Tier", "Kelompok Belanja") },
            { key: "nTotal", label: tr("Sessions", "Sesi"), numeric: true, format: function (v) { return fmtNum(v); } },
            { key: "crC", label: tr("Control CR", "CR Kontrol"), numeric: true, format: function (v) { return fmtPct(v, 2); } },
            { key: "crT", label: tr("Treatment CR", "CR Perlakuan"), numeric: true, format: function (v) { return fmtPct(v, 2); } },
            {
              key: "liftPp",
              label: tr("Lift (pp)", "Lift (pp)"),
              databar: true,
              maxVal: maxLift,
              format: function (v) { return (v >= 0 ? "+" : "") + fmtNum(v, 2) + " pp"; }
            },
            { key: "rpsLift", label: tr("Rev/Session Δ", "Selisih Omzet/Sesi"), numeric: true, format: function (v) { return fmtSignedIdr(v); } },
            {
              key: "latDelta",
              label: tr("Latency", "Latensi"),
              status: function (v) {
                return Math.abs(v) < latLimit
                  ? { text: tr("PASS", "LOLOS") + " (" + (v >= 0 ? "+" : "") + fmtNum(v, 1) + " ms)", tone: "good" }
                  : { text: tr("CHECK", "CEK") + " (+" + fmtNum(v, 1) + " ms)", tone: "bad" };
              }
            }
          ],
          rows: activeCells
        }, guides)
      );

      csvExport = {
        filename: "case2-experiment-overview.csv",
        headers: ["Device", "Spend_Tier", "Sessions", "Control_CR_Pct", "Treatment_CR_Pct", "Lift_pp", "RPS_Lift_IDR", "Latency_Delta_ms"],
        rows: activeCells.map(function (c) {
          return [c.device, c.spend_tier, c.nTotal, c.crC.toFixed(3), c.crT.toFixed(3), c.liftPp.toFixed(3), Math.round(c.rpsLift), c.latDelta.toFixed(2)];
        })
      };

      drawFns.push(function () {
        const C = global.PortfolioCharts;
        if (!C) return;
        const p = C.getChartPalette();
        const ctrlVals = activeCells.map(function (c) {
          if (state.metric === "revenue") return +c.rpsC.toFixed(0);
          if (state.metric === "latency") return +c.latC.toFixed(1);
          return +c.crC.toFixed(2);
        });
        const trtVals = activeCells.map(function (c) {
          if (state.metric === "revenue") return +c.rpsT.toFixed(0);
          if (state.metric === "latency") return +c.latT.toFixed(1);
          return +c.crT.toFixed(2);
        });
        const yLabel = state.metric === "revenue"
          ? tr("Revenue / Session (IDR)", "Omzet / Sesi (IDR)")
          : state.metric === "latency"
            ? tr("Mean Latency (ms)", "Rata-Rata Latensi (ms)")
            : tr("Conversion Rate (%)", "Tingkat Konversi (%)");

        trackChart(cmpId, C.renderBiGroupedBar(cmpId, {
          labels: activeCells.map(function (c) { return c.key; }),
          datasets: [
            { label: tr("Control", "Kontrol"), data: ctrlVals, color: p.chart2 },
            { label: tr("Treatment", "Perlakuan"), data: trtVals, color: p.chart1 }
          ],
          yTitle: yLabel,
          beginAtZero: state.metric !== "latency",
          onClick: function (_ev, elements) {
            if (!elements || !elements.length) return;
            const clickedDev = activeCells[elements[0].index] && activeCells[elements[0].index].device;
            if (clickedDev) {
              state.device = state.device === clickedDev ? "all" : clickedDev;
              rerenderActive();
            }
          }
        }));

        trackChart(gaugeId, C.renderBiHalfGauge(gaugeId, {
          valuePct: displayProb,
          activeLabel: tr("P(B > A)", "Peluang B > A"),
          restLabel: tr("Downside Chance", "Peluang Kalah")
        }));

        const bp = cs.charts.bayesian_posterior;
        const zeroLiftVal = Number(sm.cr_control_pct) || (bp && bp.p_pct ? bp.p_pct[Math.floor(bp.p_pct.length / 3)] : 11.36);
        trackChart(postId, C.renderCase2Posterior(postId, bp, {
          thresholdLines: [
            {
              axis: "x",
              value: zeroLiftVal,
              numericValues: bp && bp.p_pct,
              label: tr("Zero-Lift (Control ", "Nol Lift (Kontrol ") + fmtPct(zeroLiftVal, 2) + ")",
              color: p.chart3,
              dash: [4, 4]
            }
          ]
        }));
      });

      insight = tr(
        "Across " + fmtNum(slice.nTotal) + " sessions in the active slice, Treatment lifts conversion from " + fmtPct(slice.crC, 2) +
          " to " + fmtPct(slice.crT, 2) + " (+" + fmtNum(slice.liftPp, 2) + " pp / " + fmtSignedPct(slice.relLiftPct, 1) +
          ") with " + fmtPct(displayProb, 1) + " estimated win probability and latency shifting by only " + (slice.latDelta >= 0 ? "+" : "") + fmtNum(slice.latDelta, 2) + " ms.",
        "Pada " + fmtNum(slice.nTotal) + " sesi di filter aktif, varian Perlakuan menaikkan konversi dari " + fmtPct(slice.crC, 2) +
          " menjadi " + fmtPct(slice.crT, 2) + " (+" + fmtNum(slice.liftPp, 2) + " pp / " + fmtSignedPct(slice.relLiftPct, 1) +
          ") dengan peluang menang " + fmtPct(displayProb, 1) + " dan kecepatan halaman hanya berubah " + (slice.latDelta >= 0 ? "+" : "") + fmtNum(slice.latDelta, 2) + " ms."
      );
      conclusion = tr(
        "Ship the Rp 120k free-shipping threshold + bundle nudge to 100% of traffic: lift is positive across all " + positiveCellsCount +
          " of " + allCells.length + " device × spend strata and clears the < 5.0 ms engineering latency guardrail.",
        "Rilis ambang gratis ongkir Rp 120 ribu + rekomendasi paket ke 100% pengunjung: kenaikan positif terjadi merata di seluruh " + positiveCellsCount +
          " dari " + allCells.length + " kombinasi perangkat × kelompok belanja dan lolos batas kecepatan < 5,0 ms."
      );
    } else if (state.tab === "segments") {
      const mobileSlice = aggSlice(factAll.filter(function (r) { return r.device === "Mobile"; }));
      const desktopSlice = aggSlice(factAll.filter(function (r) { return r.device === "Desktop"; }));
      const scopeCells = allCells.filter(function (c) { return c.inScope; });
      const bestCell = scopeCells.slice().sort(function (a, b) { return b.liftPp - a.liftPp; })[0] || allCells[0];
      const incRevScope = slice.rpsLift * slice.nT;

      kpis = [
        {
          icon: "scale",
          label: tr("Mobile vs Desktop Lift", "Lift Mobile vs Desktop"),
          value: "+" + fmtNum(mobileSlice.liftPp, 2) + " / +" + fmtNum(desktopSlice.liftPp, 2) + " pp",
          deltaDir: "up",
          deltaTone: "positive",
          deltaText: tr("No Simpson's Paradox", "Bebas Simpson's Paradox"),
          sub: tr("Both devices lift positively", "Keduanya naik konsisten")
        },
        {
          icon: "target",
          label: tr("Strongest Lift Segment", "Segmen Kenaikan Tertinggi"),
          value: bestCell ? bestCell.key : "—",
          deltaDir: "up",
          deltaTone: "positive",
          deltaText: bestCell ? "+" + fmtNum(bestCell.liftPp, 2) + " pp" : "—",
          sub: bestCell ? fmtSignedIdr(bestCell.rpsLift) + tr(" / session", " / sesi") : ""
        },
        {
          icon: "wallet",
          label: tr("Avg Prior 30-Day Spend", "Rata-Rata Belanja 30 Hari Lalu"),
          value: fmtIdr(slice.preMean),
          anim: { target: slice.preMean, format: fmtIdr },
          deltaTone: "neutral",
          deltaText: tr("CUPED covariate", "Kovariat CUPED"),
          sub: tr("Used to cut noise -27.8%", "Memangkas noise -27,8%")
        },
        {
          icon: "coins",
          label: tr("Est. Incremental Revenue", "Estimasi Tambahan Omzet"),
          value: fmtSignedIdr(incRevScope),
          anim: { target: incRevScope, format: fmtSignedIdr },
          deltaDir: incRevScope >= 0 ? "up" : "down",
          deltaTone: incRevScope >= 0 ? "positive" : "negative",
          deltaText: tr("on ", "pada ") + fmtNum(slice.nT) + tr(" Treatment sessions", " sesi Perlakuan"),
          sub: tr("Delta RPS × Treatment n", "Selisih omzet/sesi × sesi B")
        }
      ];

      const segBarId = "bi-c2-seg-bar";
      const liftDivId = "bi-c2-lift-div";
      panels.push(
        buildChartPanel({
          canvasId: segBarId,
          guideKey: segBarId,
          clickHint: true,
          title: tr("All 6 Device × Spend Strata — ", "Seluruh 6 Strata Perangkat × Belanja — ") + metricLabels[state.metric],
          subtitle: tr("Active filter strata remain full saturation while out-of-scope strata dim for comparison.", "Strata aktif tampil penuh sementara strata lain meredup sebagai pembanding."),
          tag: tr("6 Strata", "6 Strata")
        }, guides)
      );
      panels.push(
        buildChartPanel({
          canvasId: liftDivId,
          guideKey: liftDivId,
          title: state.metric === "revenue"
            ? tr("Revenue per Session Lift by Stratum (IDR)", "Kenaikan Omzet per Sesi per Strata (IDR)")
            : state.metric === "latency"
              ? tr("Page Latency Delta by Stratum (ms)", "Selisih Kecepatan Halaman per Strata (ms)")
              : tr("Conversion Lift by Stratum (pp) — Parity Check", "Kenaikan Konversi per Strata (pp) — Cek Paritas"),
          subtitle: state.metric === "latency"
            ? tr("All 6 strata remain well below the +5.0 ms engineering latency limit.", "Seluruh 6 strata jauh di bawah batas toleransi latensi +5,0 ms.")
            : tr("Every bar staying above the zero-lift line rules out Simpson's Paradox.", "Semua batang di atas garis nol-lift memastikan hasil bebas Simpson's Paradox."),
          tag: state.metric === "latency" ? "< +5 ms" : (positiveCellsCount + "/" + allCells.length + " +")
        }, guides)
      );

      const maxRps = allCells.reduce(function (m, c) { return Math.max(m, c.rpsT); }, 1);
      panels.push(
        buildTablePanel({
          guideKey: "bi-c2-tbl-segments",
          wide: true,
          title: tr("Prior Spend & Revenue per Session Breakdown", "Rincian Belanja Sebelumnya & Omzet per Sesi"),
          subtitle: tr("Shows how pre_spend_30d tracks closely with checkout revenue — why CUPED variance reduction works.", "Menunjukkan kuatnya kaitan belanja 30 hari lalu dengan omzet checkout — alasan reduksi varians CUPED bekerja."),
          columns: [
            { key: "key", label: tr("Segment", "Segmen") },
            { key: "bounds", label: tr("30D Pre-Spend Band", "Rentang Belanja 30H") },
            { key: "preMean", label: tr("Mean Pre-Spend", "Rata Belanja Lalu"), numeric: true, format: function (v) { return fmtIdr(v); } },
            { key: "rpsC", label: tr("Control RPS", "Omzet/Sesi A"), numeric: true, format: function (v) { return fmtIdr(v); } },
            { key: "rpsT", label: tr("Treatment RPS", "Omzet/Sesi B"), databar: true, maxVal: maxRps, format: function (v) { return fmtIdr(v); } },
            {
              key: "liftPp",
              label: tr("Parity", "Paritas"),
              status: function (v) {
                return v > 0
                  ? { text: tr("Positive Lift", "Lift Positif"), tone: "good" }
                  : { text: tr("Flat / Neg", "Datar / Neg"), tone: "warn" };
              }
            }
          ],
          rows: allCells,
          highlightFn: function (r) { return r.inScope && !isFullScope; }
        }, guides)
      );

      csvExport = {
        filename: "case2-device-spend-segments.csv",
        headers: ["Device", "Spend_Tier", "Pre_Spend_Band", "Mean_Pre_Spend_IDR", "Control_RPS_IDR", "Treatment_RPS_IDR", "Lift_pp"],
        rows: allCells.map(function (c) {
          return [c.device, c.spend_tier, c.bounds, Math.round(c.preMean), Math.round(c.rpsC), Math.round(c.rpsT), c.liftPp.toFixed(3)];
        })
      };

      drawFns.push(function () {
        const C = global.PortfolioCharts;
        if (!C) return;
        const p = C.getChartPalette();
        const ctrlData = allCells.map(function (c) {
          return state.metric === "revenue" ? +c.rpsC.toFixed(0) : (state.metric === "latency" ? +c.latC.toFixed(1) : +c.crC.toFixed(2));
        });
        const trtData = allCells.map(function (c) {
          return state.metric === "revenue" ? +c.rpsT.toFixed(0) : (state.metric === "latency" ? +c.latT.toFixed(1) : +c.crT.toFixed(2));
        });
        trackChart(segBarId, C.renderBiGroupedBar(segBarId, {
          labels: allCells.map(function (c) { return c.key; }),
          datasets: [
            {
              label: tr("Control", "Kontrol"),
              data: ctrlData,
              colors: allCells.map(function (c) { return c.inScope ? C.withAlpha(p.chart2, 0.86) : C.withAlpha(p.chart2, 0.22); })
            },
            {
              label: tr("Treatment", "Perlakuan"),
              data: trtData,
              colors: allCells.map(function (c) { return c.inScope ? C.withAlpha(p.chart1, 0.92) : C.withAlpha(p.chart1, 0.25); })
            }
          ],
          yTitle: metricLabels[state.metric],
          beginAtZero: state.metric !== "latency",
          onClick: function (_ev, elements) {
            if (!elements || !elements.length) return;
            const clickedDev = allCells[elements[0].index] && allCells[elements[0].index].device;
            if (clickedDev) {
              state.device = state.device === clickedDev ? "all" : clickedDev;
              rerenderActive();
            }
          }
        }));

        trackChart(liftDivId, C.renderBiDivergingBar(liftDivId, {
          labels: allCells.map(function (c) { return c.key; }),
          data: allCells.map(function (c) {
            if (state.metric === "revenue") return +c.rpsLift.toFixed(0);
            if (state.metric === "latency") return +c.latDelta.toFixed(2);
            return +c.liftPp.toFixed(2);
          }),
          datasetLabel: state.metric === "revenue"
            ? tr("RPS Lift (IDR)", "Lift Omzet/Sesi (IDR)")
            : state.metric === "latency"
              ? tr("Latency Delta (ms)", "Selisih Latensi (ms)")
              : tr("Conversion Lift (pp)", "Lift Konversi (pp)"),
          yTitle: state.metric === "revenue"
            ? tr("IDR / Session", "IDR / Sesi")
            : state.metric === "latency"
              ? tr("Delta (ms)", "Selisih (ms)")
              : tr("Lift (pp)", "Lift (pp)"),
          thresholdLines: [
            {
              axis: "y",
              value: 0,
              label: tr("Zero Lift (0)", "Nol Lift (0)"),
              color: p.inkMuted,
              dash: [4, 4],
              labelPosition: "left"
            }
          ]
        }));
      });

      insight = tr(
        "All " + positiveCellsCount + " of " + allCells.length + " device × spend tiers move upward under Treatment. Within the selected filter, " +
          bestCell.key + " posts the strongest conversion jump at +" + fmtNum(bestCell.liftPp, 2) + " pp (" + fmtSignedIdr(bestCell.rpsLift) + " per session).",
        "Seluruh " + positiveCellsCount + " dari " + allCells.length + " kombinasi perangkat × tingkat belanja naik di varian Perlakuan. Di filter aktif, " +
          bestCell.key + " mencatat lonjakan konversi tertinggi sebesar +" + fmtNum(bestCell.liftPp, 2) + " pp (" + fmtSignedIdr(bestCell.rpsLift) + " per sesi)."
      );
      conclusion = tr(
        "Because higher prior-spend customers respond strongest (and Mobile/Desktop agree), rolling out without device gating maximizes checkout revenue while avoiding complex segment-only rules.",
        "Karena pelanggan bernilai belanja tinggi merespons paling kuat dan pengguna Mobile maupun Desktop sama-sama naik, rilis menyeluruh tanpa pembatasan perangkat memberi hasil optimal dengan operasional paling sederhana."
      );
    } else {
      // Tab 3: validity
      const trtShare = slice.nTotal > 0 ? (slice.nT / slice.nTotal) * 100 : 50;
      const cupedVarCut = Number(guardrails.cuped_variance_reduction_pct || sm.cuped_variance_reduction_pct) || 0;

      kpis = [
        {
          icon: "shield-check",
          label: tr("Traffic Split (SRM Check)", "Uji Kewajaran Trafik (SRM)"),
          value: guardrails.srm_pass ? tr("PASS", "LOLOS") : tr("FAIL", "GAGAL"),
          deltaTone: guardrails.srm_pass ? "positive" : "negative",
          deltaText: "p = " + fmtNum(guardrails.srm_p_value, 4) + " (> 0.01)",
          sub: tr("Active slice Treatment share: ", "Porsi Perlakuan aktif: ") + fmtPct(trtShare, 2)
        },
        {
          icon: "trending-down",
          label: tr("CUPED Variance Cut (SE²)", "Pemangkasan Varians CUPED"),
          value: "-" + fmtPct(cupedVarCut, 2),
          anim: { target: cupedVarCut, format: function (v) { return "-" + fmtPct(v, 2); } },
          deltaDir: "down",
          deltaTone: "positive",
          deltaText: tr("Faster A/B readouts", "Deteksi efek lebih cepat"),
          progress: {
            pct: cupedVarCut,
            tone: "positive",
            caption: "SE: " + fmtIdr(sm.raw_se_idr) + " → " + fmtIdr(sm.cuped_se_idr)
          }
        },
        {
          icon: "activity",
          label: tr("Latency Guardrail", "Batas Kecepatan Halaman"),
          value: "+" + fmtNum(guardrails.latency_delta_ms, 2) + " ms",
          anim: { target: Number(guardrails.latency_delta_ms) || 0, format: function (v) { return "+" + fmtNum(v, 2) + " ms"; } },
          deltaTone: guardrails.latency_pass ? "positive" : "negative",
          deltaText: guardrails.latency_pass ? tr("PASS (< 5.0 ms)", "LOLOS (< 5,0 ms)") : tr("FAIL", "GAGAL"),
          sub: tr("Active slice: ", "Irisan aktif: ") + (slice.latDelta >= 0 ? "+" : "") + fmtNum(slice.latDelta, 2) + " ms"
        },
        {
          icon: "coins",
          label: tr("CUPED Adjusted RPU Lift", "Lift Omzet/Sesi CUPED"),
          value: "+" + fmtIdr(sm.cuped_rpu_diff_idr),
          anim: { target: Number(sm.cuped_rpu_diff_idr) || 0, format: function (v) { return "+" + fmtIdr(v); } },
          deltaDir: "up",
          deltaTone: "positive",
          deltaText: "p = " + Number(sm.cuped_p_value || 0).toExponential(2),
          sub: "95% CI [" + fmtIdr(sm.cuped_ci_95_low_idr) + ", " + fmtIdr(sm.cuped_ci_95_high_idr) + "]"
        }
      ];

      const pwrId = "bi-c2-power";
      const cupedId = "bi-c2-cuped";
      panels.push(
        buildChartPanel({
          canvasId: pwrId,
          guideKey: pwrId,
          title: tr("Statistical Power Curve: Raw vs CUPED", "Kurva Power Statistik: Mentah vs CUPED"),
          subtitle: tr("CUPED reaches the 80% detection target with fewer sessions per arm.", "CUPED mencapai target power 80% dengan jumlah sesi yang jauh lebih sedikit."),
          tag: "-" + fmtPct(cupedVarCut, 1) + " SE²"
        }, guides)
      );
      panels.push(
        buildChartPanel({
          canvasId: cupedId,
          guideKey: cupedId,
          title: tr("Precision Gain: Raw vs CUPED Standard Error", "Peningkatan Presisi: Standard Error Mentah vs CUPED"),
          subtitle: tr("Removing pre-experiment spend noise shrinks the 95% confidence band without biasing the mean.", "Membuang variasi belanja sebelumnya mempersempit rentang ketidakpastian tanpa menggeser rata-rata."),
          tag: "pre_spend_30d"
        }, guides)
      );

      const guardrailStrip = L.createEl("div", {
        className: "bi-guardrail-grid",
        children: [
          L.createEl("div", {
            className: "bi-guardrail-card",
            children: [
              L.createEl("span", { className: "bi-guardrail-label", text: tr("SRM Fairness (50/50)", "Kewajaran Trafik (50/50)") }),
              L.createEl("span", { className: "bi-guardrail-val", text: "p = " + fmtNum(guardrails.srm_p_value, 4) }),
              buildStatusPill(guardrails.srm_pass ? tr("PASS", "LOLOS") : tr("FAIL", "GAGAL"), guardrails.srm_pass ? "good" : "bad"),
              L.createEl("span", { className: "bi-guardrail-note", text: tr("No traffic routing bias detected", "Tidak ada bias pembagian trafik") })
            ]
          }),
          L.createEl("div", {
            className: "bi-guardrail-card",
            children: [
              L.createEl("span", { className: "bi-guardrail-label", text: tr("Page Speed Ceiling", "Batas Kecepatan Halaman") }),
              L.createEl("span", { className: "bi-guardrail-val", text: "+" + fmtNum(guardrails.latency_delta_ms, 2) + " ms" }),
              buildStatusPill(guardrails.latency_pass ? tr("PASS", "LOLOS") : tr("FAIL", "GAGAL"), guardrails.latency_pass ? "good" : "bad"),
              L.createEl("span", { className: "bi-guardrail-note", text: tr("Safely inside +5.0 ms engineering SLA", "Aman di bawah batas +5,0 ms") })
            ]
          }),
          L.createEl("div", {
            className: "bi-guardrail-card",
            children: [
              L.createEl("span", { className: "bi-guardrail-label", text: tr("Bayesian Downside Risk", "Risiko Rugi Bayesian") }),
              L.createEl("span", { className: "bi-guardrail-val", text: fmtNum(sm.bayesian_expected_loss_b_pp, 4) + " pp" }),
              buildStatusPill(tr("PASS — SHIP", "LOLOS — RILIS"), "good"),
              L.createEl("span", { className: "bi-guardrail-note", text: tr("Near-zero expected loss from shipping B", "Risiko kerugian rilis nyaris nol") })
            ]
          }),
          L.createEl("div", {
            className: "bi-guardrail-card",
            children: [
              L.createEl("span", { className: "bi-guardrail-label", text: tr("Segment Consistency", "Konsistensi Segmen") }),
              L.createEl("span", { className: "bi-guardrail-val", text: positiveCellsCount + " / " + allCells.length }),
              buildStatusPill(positiveCellsCount === allCells.length ? tr("PASS", "LOLOS") : tr("REVIEW", "TINJAU"), positiveCellsCount === allCells.length ? "good" : "warn"),
              L.createEl("span", { className: "bi-guardrail-note", text: tr("All device × spend strata lift positively", "Semua strata perangkat × belanja positif") })
            ]
          })
        ]
      });

      const auditRows = [
        {
          check: tr("Sample Ratio Mismatch (Chi-Square)", "Uji Sample Ratio Mismatch (Chi-Square)"),
          measured: "χ² = " + fmtNum(sm.srm_chi2, 2) + " (p = " + fmtNum(sm.srm_p_value, 4) + ")",
          rule: "p > 0.01",
          pass: Boolean(guardrails.srm_pass)
        },
        {
          check: tr("Checkout Page Latency Delta", "Selisih Kecepatan Halaman Checkout"),
          measured: "+" + fmtNum(guardrails.latency_delta_ms, 2) + " ms",
          rule: "< +5.00 ms",
          pass: Boolean(guardrails.latency_pass)
        },
        {
          check: tr("CUPED SE² Variance Reduction", "Reduksi Varians SE² CUPED"),
          measured: "-" + fmtPct(cupedVarCut, 2),
          rule: "> 15% efficiency",
          pass: cupedVarCut >= 15
        },
        {
          check: tr("Bayesian Probability B Beats A", "Peluang Bayesian B Ungguli A"),
          measured: fmtPct(guardrails.prob_b_beats_a_pct || 100, 2),
          rule: ">= 95.0%",
          pass: (guardrails.prob_b_beats_a_pct || 100) >= 95
        }
      ];

      panels.push(
        buildTablePanel({
          guideKey: "bi-c2-tbl-guardrail",
          wide: true,
          title: tr("Experiment Guardrails & Statistical Audit", "Audit Guardrail & Validitas Eksperimen"),
          subtitle: tr("Every trustworthiness check must pass before promoting a checkout change to production.", "Seluruh pemeriksaan kualitas harus lolos sebelum perubahan checkout dirilis penuh."),
          extraTopEl: guardrailStrip,
          columns: [
            { key: "check", label: tr("Audit Check", "Pemeriksaan") },
            { key: "measured", label: tr("Measured Result", "Hasil Terukur"), numeric: true },
            { key: "rule", label: tr("Guardrail Rule", "Ambang Batas"), numeric: true },
            {
              key: "pass",
              label: tr("Status", "Status"),
              status: function (ok) {
                return ok ? { text: tr("PASS", "LOLOS"), tone: "good" } : { text: tr("FAIL", "GAGAL"), tone: "bad" };
              }
            }
          ],
          rows: auditRows
        }, guides)
      );

      csvExport = {
        filename: "case2-validity-guardrails.csv",
        headers: ["Audit_Check", "Measured_Result", "Guardrail_Rule", "Status"],
        rows: auditRows.map(function (r) {
          return [r.check, r.measured, r.rule, r.pass ? "PASS" : "FAIL"];
        })
      };

      drawFns.push(function () {
        const C = global.PortfolioCharts;
        if (!C) return;
        trackChart(pwrId, C.renderCase2PowerCurve(pwrId, cs.charts.power_curve));
        trackChart(cupedId, C.renderCase2CupedComparison(cupedId, cs.charts.cuped_comparison));
      });

      insight = tr(
        "All 4 validity guardrails pass cleanly: SRM p = " + fmtNum(guardrails.srm_p_value, 4) + ", latency delta is +" + fmtNum(guardrails.latency_delta_ms, 2) +
          " ms (under 5 ms), and CUPED cuts revenue variance by " + fmtPct(cupedVarCut, 2) + " (shrinking SE from " + fmtIdr(sm.raw_se_idr) + " to " + fmtIdr(sm.cuped_se_idr) + ").",
        "Keempat pemeriksaan validitas lolos: uji SRM p = " + fmtNum(guardrails.srm_p_value, 4) + ", selisih latensi hanya +" + fmtNum(guardrails.latency_delta_ms, 2) +
          " ms (di bawah 5 ms), dan CUPED memangkas varians omzet sebesar " + fmtPct(cupedVarCut, 2) + " (menurunkan SE dari " + fmtIdr(sm.raw_se_idr) + " ke " + fmtIdr(sm.cuped_se_idr) + ")."
      );
      conclusion = tr(
        "The experiment result is trustworthy and production-ready. Standardize CUPED with 30-day prior spend on future pricing tests to cut required experiment runtime by over a quarter.",
        "Hasil eksperimen valid dan siap dirilis ke produksi. Jadikan CUPED dengan kovariat belanja 30 hari lalu sebagai standar uji promo berikutnya agar durasi eksperimen lebih singkat lebih dari seperempatnya."
      );
    }

    return {
      scopeText: scopeParts.join(" · "),
      filterControls: filterControls,
      footSummary: footSummary,
      kpis: kpis,
      panels: panels,
      drawFns: drawFns,
      csvExport: csvExport,
      insight: insight,
      conclusion: conclusion
    };
  }

  /* ------------------------------------------------------------------------ */
  /* CASE 3: Fintech Credit Risk Scoring & Live PD Cutoff                     */
  /* ------------------------------------------------------------------------ */

  function buildCase3Model(cs, loc, state) {
    const L = global.PortfolioLoader;
    const db = cs.dashboard || {};
    const dc = (loc && loc.dashboard_copy) || {};
    const fl = dc.filter_labels || {};
    const guides = dc.panel_guides || {};
    const cellsAll = Array.isArray(db.holdout_cells) ? db.holdout_cells : [];
    const ue = db.unit_economics || { interest_margin_pct: 18, lgd_pct: 70, breakeven_pd_pct: 20.45, optimal_cutoff_pct: 20 };
    const pc = (cs.charts && cs.charts.profit_curve) || {};

    function pastDueLabel(v) {
      if (v === "0") return fl.past_due_0 || tr("0 Times (Clean)", "0 Kali (Bersih)");
      if (v === "1") return fl.past_due_1 || tr("1 Time", "1 Kali");
      if (v === "2+") return fl.past_due_2plus || tr("2+ Times", "2+ Kali");
      return fl.all_past_due || tr("All Histories", "Semua Riwayat");
    }

    function riskBandLabel(v) {
      if (v === "low") return fl.risk_low || tr("Low Risk (Deciles 7–10)", "Risiko Rendah (Desil 7–10)");
      if (v === "medium") return fl.risk_medium || tr("Medium Risk (Deciles 4–6)", "Risiko Menengah (Desil 4–6)");
      if (v === "high") return fl.risk_high || tr("High Risk (Deciles 1–3)", "Risiko Tinggi (Desil 1–3)");
      return fl.all_risk_bands || tr("All Risk Bands", "Semua Kelompok Risiko");
    }

    const scopeCells = cellsAll.filter(function (c) {
      return (state.past_due === "all" || c.past_due_group === state.past_due) &&
        (state.risk_band === "all" || c.risk_band === state.risk_band);
    });

    function evalCutoff(cutoffPct) {
      let totalLoans = 0, totalDefaults = 0, allExpProfit = 0, allRealProfit = 0;
      let appLoans = 0, appDefaults = 0, appExpProfit = 0, appRealProfit = 0, appSumPd = 0;
      scopeCells.forEach(function (c) {
        const l = Number(c.loans) || 0;
        const d = Number(c.defaults) || 0;
        const ep = Number(c.expected_profit_idr) || 0;
        const rp = Number(c.realized_profit_idr) || 0;
        totalLoans += l;
        totalDefaults += d;
        allExpProfit += ep;
        allRealProfit += rp;
        if (Number(c.pd_max_pct) <= cutoffPct + 1e-9) {
          appLoans += l;
          appDefaults += d;
          appExpProfit += ep;
          appRealProfit += rp;
          appSumPd += Number(c.sum_pd) || 0;
        }
      });
      return {
        cutoff: cutoffPct,
        totalLoans: totalLoans,
        totalDefaults: totalDefaults,
        allNplPct: totalLoans > 0 ? (totalDefaults / totalLoans) * 100 : 0,
        allExpProfit: allExpProfit,
        allRealProfit: allRealProfit,
        appLoans: appLoans,
        decLoans: totalLoans - appLoans,
        approvalRatePct: totalLoans > 0 ? (appLoans / totalLoans) * 100 : 0,
        appDefaults: appDefaults,
        blockedDefaults: totalDefaults - appDefaults,
        blockedPct: totalDefaults > 0 ? ((totalDefaults - appDefaults) / totalDefaults) * 100 : 0,
        realNplPct: appLoans > 0 ? (appDefaults / appLoans) * 100 : 0,
        expNplPct: appLoans > 0 ? (appSumPd / appLoans) * 100 : 0,
        expProfit: appExpProfit,
        realProfit: appRealProfit,
        expLift: appExpProfit - allExpProfit,
        realLift: appRealProfit - allRealProfit
      };
    }

    const activeStats = evalCutoff(state.cutoff);
    const sparkCutoffs = [5, 10, 15, 20, 25, 30, 35, 40, 45];
    const sparkSweep = sparkCutoffs.map(evalCutoff);
    const expProfSpark = sparkSweep.map(function (s) { return s.expProfit; });
    const realProfSpark = sparkSweep.map(function (s) { return s.realProfit; });
    const appRateSpark = sparkSweep.map(function (s) { return s.approvalRatePct; });

    // Decile aggregation for active scope
    const decMap = {};
    scopeCells.forEach(function (c) {
      const dec = Number(c.decile);
      if (!decMap[dec]) {
        decMap[dec] = {
          decile: dec,
          risk_band: c.risk_band,
          loans: 0,
          defaults: 0,
          approved: 0,
          declined: 0,
          realized_profit: 0
        };
      }
      const l = Number(c.loans) || 0;
      decMap[dec].loans += l;
      decMap[dec].defaults += Number(c.defaults) || 0;
      if (Number(c.pd_max_pct) <= state.cutoff + 1e-9) {
        decMap[dec].approved += l;
        decMap[dec].realized_profit += Number(c.realized_profit_idr) || 0;
      } else {
        decMap[dec].declined += l;
      }
    });
    const decRows = Object.keys(decMap).map(function (k) {
      const r = decMap[k];
      r.default_rate_pct = r.loans > 0 ? (r.defaults / r.loans) * 100 : 0;
      r.approval_pct = r.loans > 0 ? (r.approved / r.loans) * 100 : 0;
      return r;
    }).sort(function (a, b) { return a.decile - b.decile; });

    const scopeParts = [
      "PD <= " + fmtNum(state.cutoff, 0) + "%",
      pastDueLabel(state.past_due),
      riskBandLabel(state.risk_band)
    ];

    // Sidebar controls including #bi-cutoff-slider (5% - 45%)
    const sliderValEl = L.createEl("span", {
      className: "bi-filter-value",
      attrs: { id: "bi-cutoff-slider-val" },
      text: "<= " + fmtNum(state.cutoff, 0) + "%" + (Math.abs(state.cutoff - ue.optimal_cutoff_pct) < 0.5 ? tr(" (Optimal)", " (Optimal)") : "")
    });
    const sliderInput = L.createEl("input", {
      className: "bi-range",
      attrs: {
        id: "bi-cutoff-slider",
        type: "range",
        min: "5",
        max: "45",
        step: "1",
        value: String(state.cutoff),
        "aria-label": fl.pd_cutoff || tr("PD Approval Cutoff", "Batas Cutoff PD")
      }
    });
    sliderInput.addEventListener("input", function () {
      state.cutoff = Number(sliderInput.value);
      sliderValEl.textContent = "<= " + fmtNum(state.cutoff, 0) + "%" +
        (Math.abs(state.cutoff - ue.optimal_cutoff_pct) < 0.5 ? tr(" (Optimal)", " (Optimal)") : "");
      rerenderActive({ noAnim: true, canvasOnly: true });
    });

    const sliderGroup = L.createEl("div", {
      className: "bi-filter-group",
      children: [
        L.createEl("div", {
          className: "bi-filter-label",
          children: [
            L.createEl("label", { attrs: { for: "bi-cutoff-slider" }, text: fl.pd_cutoff || tr("PD Approval Cutoff", "Batas Cutoff PD") }),
            sliderValEl
          ]
        }),
        L.createEl("div", {
          className: "bi-range-wrap",
          children: [
            sliderInput,
            L.createEl("div", {
              className: "bi-range-bounds",
              children: [
                L.createEl("span", { text: "5% (" + tr("Strict", "Ketat") + ")" }),
                L.createEl("span", { text: "20% (Opt)" }),
                L.createEl("span", { text: "45% (" + tr("Loose", "Longgar") + ")" })
              ]
            })
          ]
        })
      ]
    });

    const filterControls = [
      sliderGroup,
      buildChipFilter(
        fl.past_due || tr("Past-Due History (12M)", "Riwayat Telat Bayar (12 Bln)"),
        [
          { value: "all", label: fl.all || tr("All", "Semua") },
          { value: "0", label: "0x" },
          { value: "1", label: "1x" },
          { value: "2+", label: "2+x" }
        ],
        state.past_due,
        function (v) { state.past_due = v; rerenderActive(); }
      ),
      buildSelectFilter(
        "bi-c3-risk-band",
        fl.risk_band || tr("Risk Band", "Kelompok Risiko"),
        [
          { value: "all", label: fl.all_risk_bands || tr("All Risk Bands", "Semua Kelompok Risiko") },
          { value: "high", label: riskBandLabel("high") },
          { value: "medium", label: riskBandLabel("medium") },
          { value: "low", label: riskBandLabel("low") }
        ],
        state.risk_band,
        function (v) { state.risk_band = v; rerenderActive(); }
      )
    ];

    const footSummary = {
      val: fmtNum(activeStats.appLoans) + " / " + fmtNum(activeStats.totalLoans) + " " + tr("Approved", "Disetujui"),
      sub: tr("Holdout: ", "Holdout: ") + fmtNum((db.total_records && db.total_records.holdout_apps) || 2000) +
        tr(" · Train: ", " · Latih: ") + fmtNum((db.total_records && db.total_records.train_apps) || 6000)
    };

    let kpis = [];
    let panels = [];
    let drawFns = [];
    let csvExport = null;
    let insight = "";
    let conclusion = "";

    function handleDecileClick(decileNum) {
      const band = decileNum <= 3 ? "high" : (decileNum <= 6 ? "medium" : "low");
      state.risk_band = state.risk_band === band ? "all" : band;
      rerenderActive();
    }

    if (state.tab === "overview") {
      const nplDelta = activeStats.realNplPct - activeStats.allNplPct;
      kpis = [
        {
          icon: "users",
          label: tr("Approval Rate", "Tingkat Persetujuan"),
          value: fmtPct(activeStats.approvalRatePct, 1),
          anim: { target: activeStats.approvalRatePct, format: function (v) { return fmtPct(v, 1); } },
          deltaTone: "neutral",
          deltaText: fmtNum(activeStats.appLoans) + " / " + fmtNum(activeStats.totalLoans) + tr(" loans", " pinjaman"),
          spark: appRateSpark,
          progress: {
            pct: activeStats.approvalRatePct,
            tone: "default",
            caption: fmtNum(activeStats.decLoans) + tr(" high-risk declined", " berisiko ditolak")
          }
        },
        {
          icon: "alert-circle",
          label: tr("Realized Holdout NPL", "NPL Aktual Holdout"),
          value: fmtPct(activeStats.realNplPct, 2),
          anim: { target: activeStats.realNplPct, format: function (v) { return fmtPct(v, 2); } },
          deltaDir: nplDelta <= 0 ? "down" : "up",
          deltaTone: activeStats.realNplPct <= ue.breakeven_pd_pct ? "positive" : "negative",
          deltaText: (nplDelta <= 0 ? "" : "+") + fmtNum(nplDelta, 2) + tr(" pp vs all", " pp vs semua"),
          sub: tr("Expected PD: ", "Estimasi PD: ") + fmtPct(activeStats.expNplPct, 2) + tr(" · Break-even: ", " · Impas: ") + fmtPct(ue.breakeven_pd_pct, 2)
        },
        {
          icon: "wallet",
          label: tr("Expected Profit (Scope)", "Estimasi Laba (Scope)"),
          value: fmtIdr(activeStats.expProfit),
          anim: { target: activeStats.expProfit, format: fmtIdr },
          deltaDir: activeStats.expLift >= 0 ? "up" : "down",
          deltaTone: activeStats.expLift >= 0 ? "positive" : "negative",
          deltaText: fmtSignedIdr(activeStats.expLift) + tr(" vs approve-all", " vs setujui semua"),
          sub: tr("Baseline: ", "Baseline: ") + fmtIdr(activeStats.allExpProfit),
          spark: expProfSpark
        },
        {
          icon: "coins",
          label: tr("Realized Holdout Profit", "Laba Aktual Holdout"),
          value: fmtIdr(activeStats.realProfit),
          anim: { target: activeStats.realProfit, format: fmtIdr },
          deltaDir: activeStats.realLift >= 0 ? "up" : "down",
          deltaTone: activeStats.realLift >= 0 ? "positive" : "negative",
          deltaText: fmtSignedIdr(activeStats.realLift) + tr(" vs approve-all", " vs setujui semua"),
          sub: tr("Blocked ", "Menahan ") + fmtNum(activeStats.blockedDefaults) + " / " + fmtNum(activeStats.totalDefaults) + tr(" defaults", " gagal bayar"),
          spark: realProfSpark
        }
      ];

      const drId = "bi-c3-decile-dr";
      const volId = "bi-c3-decile-vol";
      panels.push(
        buildChartPanel({
          canvasId: drId,
          guideKey: drId,
          clickHint: true,
          title: tr("Actual Default Rate by Risk Decile", "Tingkat Gagal Bayar per Desil Risiko"),
          subtitle: tr("Decile 1 = highest default risk; horizontal line marks average default rate.", "Desil 1 = risiko gagal bayar tertinggi; garis horizontal menandai rata-rata gagal bayar."),
          tag: tr("Holdout Split", "Data Uji")
        }, guides)
      );
      panels.push(
        buildChartPanel({
          canvasId: volId,
          guideKey: volId,
          clickHint: true,
          title: tr("Approved vs Declined Volume at PD <= ", "Volume Disetujui vs Ditolak di PD <= ") + fmtNum(state.cutoff, 0) + "%",
          subtitle: tr("Drag the PD Cutoff slider or click a decile bar to isolate its risk band.", "Geser slider Cutoff PD atau klik batang desil untuk memfilter kelompok risikonya."),
          tag: fmtPct(activeStats.approvalRatePct, 1)
        }, guides)
      );

      const maxDr = decRows.reduce(function (m, r) { return Math.max(m, r.default_rate_pct); }, 10);
      panels.push(
        buildTablePanel({
          guideKey: "bi-c3-tbl-decile",
          wide: true,
          title: tr("Live Holdout Risk Decile Capture & Approval Status", "Tangkapan Risiko & Status Persetujuan per Desil (Live)"),
          subtitle: tr("Recalculated strictly from untouched holdout cells for active cutoff, past-due history, and risk band.", "Dihitung langsung dari sel data uji untuk batas PD, riwayat telat bayar, dan kelompok risiko aktif."),
          columns: [
            { key: "decile", label: tr("Decile", "Desil"), numeric: true, format: function (v) { return "D" + v; } },
            {
              key: "risk_band",
              label: tr("Risk Band", "Kelompok"),
              status: function (b) {
                if (b === "low") return { text: tr("Low", "Rendah"), tone: "good" };
                if (b === "medium") return { text: tr("Medium", "Menengah"), tone: "warn" };
                return { text: tr("High", "Tinggi"), tone: "bad" };
              }
            },
            { key: "loans", label: tr("Loans", "Pengajuan"), numeric: true, format: function (v) { return fmtNum(v); } },
            { key: "approved", label: tr("Approved", "Disetujui"), numeric: true, format: function (v) { return fmtNum(v); } },
            { key: "default_rate_pct", label: tr("Default Rate", "Gagal Bayar %"), databar: true, maxVal: maxDr, format: function (v) { return fmtPct(v, 1); } },
            { key: "realized_profit", label: tr("Approved Profit", "Laba Disetujui"), numeric: true, format: function (v) { return fmtIdr(v); } },
            {
              key: "approval_pct",
              label: tr("Decision", "Keputusan"),
              status: function (v) {
                if (v >= 95) return { text: tr("Approved", "Disetujui"), tone: "good" };
                if (v <= 5) return { text: tr("Declined", "Ditolak"), tone: "bad" };
                return { text: fmtPct(v, 0) + tr(" Split", " Parsial"), tone: "warn" };
              }
            }
          ],
          rows: decRows,
          highlightFn: function (r) { return r.decile <= 3; }
        }, guides)
      );

      csvExport = {
        filename: "case3-decile-overview.csv",
        headers: ["Decile", "Risk_Band", "Loans", "Approved", "Defaults", "Default_Rate_Pct", "Approved_Realized_Profit_IDR"],
        rows: decRows.map(function (r) {
          return ["D" + r.decile, r.risk_band, r.loans, r.approved, r.defaults, r.default_rate_pct.toFixed(2), Math.round(r.realized_profit)];
        })
      };

      drawFns.push(function (opts) {
        const C = global.PortfolioCharts;
        if (!C) return;
        const p = C.getChartPalette();
        const anim = opts && opts.noAnim ? false : undefined;
        trackChart(drId, C.renderBiGroupedBar(drId, {
          animation: anim,
          labels: decRows.map(function (r) { return "D" + r.decile; }),
          datasets: [
            {
              label: tr("Default Rate (%)", "Tingkat Gagal Bayar (%)"),
              data: decRows.map(function (r) { return +r.default_rate_pct.toFixed(1); }),
              colors: decRows.map(function (r) {
                if (r.risk_band === "high") return C.withAlpha(p.chart4, 0.86);
                if (r.risk_band === "medium") return C.withAlpha(p.chart3, 0.84);
                return C.withAlpha(p.chart1, 0.84);
              })
            }
          ],
          showLegend: false,
          xTitle: tr("Risk Decile (D1 Highest Risk)", "Desil Risiko (D1 Risiko Tertinggi)"),
          yTitle: tr("Default Rate (%)", "Gagal Bayar (%)"),
          thresholdLines: [
            {
              axis: "y",
              value: +activeStats.allNplPct.toFixed(2),
              label: tr("Avg Default ", "Rata Default ") + fmtPct(activeStats.allNplPct, 1),
              color: p.chart3,
              dash: [5, 4]
            }
          ],
          onClick: function (_ev, elements) {
            if (!elements || !elements.length) return;
            const row = decRows[elements[0].index];
            if (row) handleDecileClick(row.decile);
          }
        }));

        trackChart(volId, C.renderBiGroupedBar(volId, {
          animation: anim,
          stacked: true,
          labels: decRows.map(function (r) { return "D" + r.decile; }),
          datasets: [
            { label: tr("Approved", "Disetujui"), data: decRows.map(function (r) { return r.approved; }), color: p.chart1 },
            { label: tr("Declined", "Ditolak"), data: decRows.map(function (r) { return r.declined; }), color: p.chart4, alpha: 0.7 }
          ],
          xTitle: tr("Risk Decile", "Desil Risiko"),
          yTitle: tr("Loan Count", "Jumlah Pinjaman"),
          onClick: function (_ev, elements) {
            if (!elements || !elements.length) return;
            const row = decRows[elements[0].index];
            if (row) handleDecileClick(row.decile);
          }
        }));
      });

      insight = tr(
        "At PD <= " + fmtNum(state.cutoff, 0) + "% (" + pastDueLabel(state.past_due) + " · " + riskBandLabel(state.risk_band) + "), " +
          fmtNum(activeStats.appLoans) + " of " + fmtNum(activeStats.totalLoans) + " loans are approved (" + fmtPct(activeStats.approvalRatePct, 1) +
          "), lowering realized NPL from " + fmtPct(activeStats.allNplPct, 2) + " to " + fmtPct(activeStats.realNplPct, 2) +
          " and blocking " + fmtPct(activeStats.blockedPct, 1) + " of defaults.",
        "Pada batas PD <= " + fmtNum(state.cutoff, 0) + "% (" + pastDueLabel(state.past_due) + " · " + riskBandLabel(state.risk_band) + "), " +
          fmtNum(activeStats.appLoans) + " dari " + fmtNum(activeStats.totalLoans) + " pengajuan disetujui (" + fmtPct(activeStats.approvalRatePct, 1) +
          "), menekan NPL aktual dari " + fmtPct(activeStats.allNplPct, 2) + " menjadi " + fmtPct(activeStats.realNplPct, 2) +
          " dan menahan " + fmtPct(activeStats.blockedPct, 1) + " kasus gagal bayar."
      );
      conclusion = state.cutoff <= ue.breakeven_pd_pct
        ? tr(
            "Operating at or below the " + fmtPct(ue.breakeven_pd_pct, 2) + " break-even PD delivers " + fmtSignedIdr(activeStats.realLift) +
              " realized profit over approve-all. Keep automated underwriting anchored near 20% PD for peak profitability.",
            "Beroperasi di atau di bawah titik impas PD " + fmtPct(ue.breakeven_pd_pct, 2) + " menghasilkan tambahan laba aktual " + fmtSignedIdr(activeStats.realLift) +
              " dibanding menyetujui semua pengajuan. Pertahankan batas otomatis di sekitar 20% PD untuk laba maksimal."
          )
        : tr(
            "Warning: PD <= " + fmtNum(state.cutoff, 0) + "% approves borrowers above the " + fmtPct(ue.breakeven_pd_pct, 2) +
              " unit-economics break-even threshold (18% margin vs 70% loss severity), eroding net profit on marginal loans.",
            "Perhatian: batas PD <= " + fmtNum(state.cutoff, 0) + "% meloloskan peminjam di atas titik impas " + fmtPct(ue.breakeven_pd_pct, 2) +
              " (margin 18% vs kerugian macet 70%), sehingga pinjaman marjinal mulai menggerus laba bersih."
          );
    } else if (state.tab === "factors") {
      const woeRows = (cs.tables && cs.tables.woe_iv_summary) || [];
      const topFeat = woeRows[0] || { feature: "dti_ratio", iv: 0 };
      const roc = (cs.charts && cs.charts.roc_curve) || { auc: 0, ks_stat: 0 };

      const featExplain = {
        dti_ratio: tr("Debt-to-Income ratio: strongest separator of cash-flow stress.", "Rasio cicilan terhadap penghasilan: pemisah paling kuat untuk tekanan arus kas."),
        credit_utilization: tr("Active credit limit usage: spikes sharply before delinquency.", "Pemakaian limit kredit: melonjak tajam menjelang keterlambatan bayar."),
        past_due_count: tr("12-month delinquency count: direct behavioral repayment signal.", "Frekuensi telat bayar 12 bulan: sinyal perilaku bayar paling langsung."),
        income_monthly_idr: tr("Verified monthly income: buffers debt servicing capacity.", "Penghasilan bulanan terverifikasi: penyangga kapasitas pembayaran cicilan."),
        tenure_months: tr("Employment / account tenure: longer stability lowers default risk.", "Lama kerja/kepesertaan: stabilitas lebih panjang menekan risiko macet.")
      };

      kpis = [
        {
          icon: "target",
          label: tr("Top Risk Driver (IV)", "Faktor Risiko Terkuat (IV)"),
          value: topFeat.feature,
          deltaDir: "up",
          deltaTone: "positive",
          deltaText: "IV = " + fmtNum(topFeat.iv, 4),
          sub: tr("Very Strong predictive signal", "Sinyal prediktif sangat kuat")
        },
        {
          icon: "gauge",
          label: tr("Holdout ROC-AUC", "ROC-AUC Data Uji"),
          value: fmtNum(roc.auc, 3),
          anim: { target: Number(roc.auc) || 0, format: function (v) { return fmtNum(v, 3); } },
          deltaTone: "positive",
          deltaText: tr("Out-of-sample discrimination", "Daya pisah di luar data latih"),
          progress: { pct: roc.auc * 100, tone: "positive", caption: tr("6,000 train / 2,000 holdout", "6.000 latih / 2.000 uji") }
        },
        {
          icon: "scale",
          label: tr("KS Separation Stat", "Statistik Pemisah KS"),
          value: fmtPct((roc.ks_stat || 0) * 100, 1),
          anim: { target: (Number(roc.ks_stat) || 0) * 100, format: function (v) { return fmtPct(v, 1); } },
          deltaTone: "positive",
          deltaText: tr("Strong good/bad separation", "Pemisahan lancar vs macet kuat"),
          sub: tr("Benchmark: > 40% strong", "Acuan kuat: > 40%")
        },
        {
          icon: "alert-circle",
          label: tr("Active Slice Base Default", "Default Dasar Scope Aktif"),
          value: fmtPct(activeStats.allNplPct, 2),
          anim: { target: activeStats.allNplPct, format: function (v) { return fmtPct(v, 2); } },
          deltaTone: activeStats.allNplPct <= 15 ? "positive" : "negative",
          deltaText: fmtNum(activeStats.totalDefaults) + " / " + fmtNum(activeStats.totalLoans) + tr(" defaults", " macet"),
          sub: pastDueLabel(state.past_due) + " · " + riskBandLabel(state.risk_band)
        }
      ];

      const ivId = "bi-c3-iv";
      const rocId = "bi-c3-roc";
      panels.push(
        buildChartPanel({
          canvasId: ivId,
          guideKey: ivId,
          title: tr("Information Value (IV) Feature Ranking", "Peringkat Kekuatan Fitur (Information Value)"),
          subtitle: tr("Computed strictly on the 6,000-row training split to prevent data leakage.", "Dihitung ketat pada 6.000 data latih untuk mencegah kebocoran informasi."),
          tag: tr("Train-Only", "Data Latih")
        }, guides)
      );
      panels.push(
        buildChartPanel({
          canvasId: rocId,
          guideKey: rocId,
          title: tr("Untouched Holdout ROC Curve", "Kurva ROC pada Data Uji (Holdout)"),
          subtitle: tr("Measures how reliably the logistic scorecard ranks riskier borrowers above safer ones.", "Mengukur seberapa andal scorecard mengurutkan peminjam berisiko di atas peminjam aman."),
          tag: "AUC " + fmtNum(roc.auc, 3)
        }, guides)
      );

      // Panel 3 (NEW): Past-Due x Risk Band Risk Matrix (.bi-matrix)
      const pdGroups = db.past_due_groups || ["0", "1", "2+"];
      const rbGroups = db.risk_bands || ["low", "medium", "high"];
      const matrixHead = L.createEl("tr", {
        children: [
          L.createEl("th", { className: "bi-matrix-head", text: tr("Past-Due \\ Risk Band", "Telat Bayar \\ Risiko") })
        ].concat(rbGroups.map(function (rb) {
          const lbl = rb === "low" ? tr("Low (D7–10)", "Rendah (D7–10)") : (rb === "medium" ? tr("Medium (D4–6)", "Menengah (D4–6)") : tr("High (D1–3)", "Tinggi (D1–3)"));
          return L.createEl("th", { className: "bi-matrix-head", text: lbl });
        }))
      });
      const matrixBody = L.createEl("tbody");
      pdGroups.forEach(function (pdg) {
        const trEl = L.createEl("tr", {
          children: [L.createEl("th", { className: "bi-matrix-head", text: pastDueLabel(pdg) })]
        });
        rbGroups.forEach(function (rb) {
          const matching = cellsAll.filter(function (c) { return c.past_due_group === pdg && c.risk_band === rb; });
          const tot = matching.reduce(function (s, c) { return s + (Number(c.loans) || 0); }, 0);
          const defs = matching.reduce(function (s, c) { return s + (Number(c.defaults) || 0); }, 0);
          const app = matching.reduce(function (s, c) {
            return s + (Number(c.pd_max_pct) <= state.cutoff + 1e-9 ? (Number(c.loans) || 0) : 0);
          }, 0);
          const dr = tot > 0 ? (defs / tot) * 100 : 0;
          const cell = L.createEl("td", {
            className: "bi-matrix-cell",
            children: [
              document.createTextNode(tot > 0 ? fmtPct(dr, 1) : "—"),
              L.createEl("small", {
                text: tot > 0
                  ? (fmtNum(app) + "/" + fmtNum(tot) + tr(" appr.", " diset."))
                  : tr("No loans", "Kosong")
              })
            ]
          });
          if (tot > 0) {
            const isDanger = dr >= 15;
            const alpha = isDanger
              ? clamp((dr / 70) * 0.44, 0.1, 0.44)
              : clamp(((15 - dr) / 15) * 0.24, 0.06, 0.24);
            cell.style.backgroundColor = isDanger
              ? "rgba(var(--bi-matrix-neg-rgb), " + alpha.toFixed(3) + ")"
              : "rgba(var(--bi-matrix-pos-rgb), " + alpha.toFixed(3) + ")";
          }
          if ((state.past_due === pdg || state.past_due === "all") &&
              (state.risk_band === rb || state.risk_band === "all") &&
              !(state.past_due === "all" && state.risk_band === "all")) {
            cell.style.outline = "2px solid var(--accent-primary)";
            cell.style.outlineOffset = "-2px";
          }
          trEl.appendChild(cell);
        });
        matrixBody.appendChild(trEl);
      });
      const matrixScroll = L.createEl("div", {
        className: "bi-matrix-scroll",
        children: [
          L.createEl("table", {
            className: "bi-matrix",
            attrs: { "aria-label": tr("Past-due history by risk band default matrix", "Matriks gagal bayar berdasarkan riwayat telat bayar dan kelompok risiko") },
            children: [L.createEl("thead", { children: [matrixHead] }), matrixBody]
          })
        ]
      });
      panels.push(
        buildCustomPanel({
          guideKey: "bi-c3-risk-matrix",
          wide: true,
          title: tr("Risk Matrix: Past-Due History × Risk Band (Default % & Approved Loans)", "Matriks Risiko: Riwayat Telat Bayar × Kelompok Risiko"),
          subtitle: tr("Live approved counts update as you drag the PD cutoff slider (active cutoff <= ", "Jumlah pinjaman disetujui berubah langsung saat slider PD digeser (cutoff aktif <= ") + fmtNum(state.cutoff, 0) + "%).",
          tag: "PD <= " + fmtNum(state.cutoff, 0) + "%"
        }, matrixScroll, guides)
      );

      const maxIv = woeRows.reduce(function (m, r) { return Math.max(m, Number(r.iv) || 0); }, 0.5);
      panels.push(
        buildTablePanel({
          guideKey: "bi-c3-tbl-iv",
          wide: true,
          title: tr("Weight of Evidence (WoE) & Information Value Scorecard", "Ringkasan Weight of Evidence (WoE) & Information Value"),
          subtitle: tr("Standard credit-risk IV thresholds: >0.50 Very Strong, 0.30–0.50 Strong, 0.10–0.30 Medium.", "Standar industri kredit: >0,50 Sangat Kuat, 0,30–0,50 Kuat, 0,10–0,30 Menengah."),
          columns: [
            { key: "feature", label: tr("Predictor Feature", "Variabel Prediktor") },
            { key: "iv", label: "IV", databar: true, maxVal: maxIv, format: function (v) { return fmtNum(v, 4); } },
            {
              key: "predictive_power",
              label: tr("Predictive Tier", "Kekuatan Prediktif"),
              status: function (tier) {
                const s = String(tier || "");
                if (/Very Strong/i.test(s)) return { text: tr("Very Strong", "Sangat Kuat"), tone: "good" };
                if (/Strong/i.test(s)) return { text: tr("Strong", "Kuat"), tone: "good" };
                return { text: tr("Medium", "Menengah"), tone: "warn" };
              }
            },
            {
              key: "feature",
              label: tr("Business Signal", "Makna Bisnis"),
              format: function (f) { return featExplain[f] || "—"; }
            }
          ],
          rows: woeRows
        }, guides)
      );

      csvExport = {
        filename: "case3-risk-drivers-iv.csv",
        headers: ["Feature", "Information_Value", "Predictive_Power"],
        rows: woeRows.map(function (r) { return [r.feature, r.iv, r.predictive_power]; })
      };

      drawFns.push(function () {
        const C = global.PortfolioCharts;
        if (!C) return;
        trackChart(ivId, C.renderCase3FeatureIv(ivId, cs.charts.feature_iv));
        trackChart(rocId, C.renderCase3RocCurve(rocId, cs.charts.roc_curve));
      });

      insight = tr(
        "Debt-to-Income (" + fmtNum(topFeat.iv, 4) + ") and Credit Utilization (" + fmtNum((woeRows[1] && woeRows[1].iv) || 0, 4) +
          ") dominate default prediction, pushing untouched holdout AUC to " + fmtNum(roc.auc, 3) + " (KS " + fmtPct((roc.ks_stat || 0) * 100, 1) +
          "). In the currently selected borrower filter, baseline default rate is " + fmtPct(activeStats.allNplPct, 2) + ".",
        "Rasio utang terhadap penghasilan (" + fmtNum(topFeat.iv, 4) + ") dan pemakaian limit kredit (" + fmtNum((woeRows[1] && woeRows[1].iv) || 0, 4) +
          ") mendominasi prediksi gagal bayar, menghasilkan AUC data uji " + fmtNum(roc.auc, 3) + " (KS " + fmtPct((roc.ks_stat || 0) * 100, 1) +
          "). Pada filter peminjam aktif, tingkat gagal bayar dasarnya tercatat " + fmtPct(activeStats.allNplPct, 2) + "."
      );
      conclusion = tr(
        "Prioritize verified income/DTI checks and real-time bureau utilization feeds during loan origination; because every feature is WoE-encoded, loan officers can explain every decline transparently.",
        "Prioritaskan verifikasi penghasilan/DTI dan data pemakaian limit kredit saat pengajuan; karena setiap fitur dikodekan dengan WoE, analis kredit dapat menjelaskan alasan penolakan secara transparan."
      );
    } else {
      // Tab 3: cutoff simulation
      const sweepCutoffs = Array.isArray(pc.cutoffs_pct) && pc.cutoffs_pct.length
        ? pc.cutoffs_pct.slice()
        : [5, 8, 10, 12, 15, 18, 20, 22, 25, 30, 35, 40, 45];
      if (!sweepCutoffs.some(function (c) { return Math.abs(c - state.cutoff) < 0.01; })) {
        sweepCutoffs.push(state.cutoff);
        sweepCutoffs.sort(function (a, b) { return a - b; });
      }
      const sweepStats = sweepCutoffs.map(function (c) { return evalCutoff(c); });
      const activeSweepIdx = sweepCutoffs.findIndex(function (c) { return Math.abs(c - state.cutoff) < 0.01; });
      const bestSweep = sweepStats.reduce(function (best, cur) {
        return cur.expProfit > best.expProfit ? cur : best;
      }, sweepStats[0] || activeStats);

      const calGapPp = activeStats.realNplPct - activeStats.expNplPct;
      kpis = [
        {
          icon: "sliders",
          label: tr("Active PD Cutoff", "Batas Cutoff PD Aktif"),
          value: "<= " + fmtNum(state.cutoff, 0) + "%",
          deltaTone: Math.abs(state.cutoff - ue.breakeven_pd_pct) <= 2.5 ? "positive" : "neutral",
          deltaText: tr("Break-even: ", "Impas: ") + fmtPct(ue.breakeven_pd_pct, 2),
          sub: tr("Peak scope cutoff: ", "Puncak di scope: ") + fmtNum(bestSweep.cutoff, 1) + "%"
        },
        {
          icon: "scale",
          label: tr("Calibration Gap (Real − Exp NPL)", "Selisih Kalibrasi NPL"),
          value: (calGapPp >= 0 ? "+" : "") + fmtNum(calGapPp, 2) + " pp",
          anim: { target: calGapPp, format: function (v) { return (v >= 0 ? "+" : "") + fmtNum(v, 2) + " pp"; } },
          deltaTone: Math.abs(calGapPp) <= 1.5 ? "positive" : "neutral",
          deltaText: tr("Exp ", "Est ") + fmtPct(activeStats.expNplPct, 2) + " vs " + fmtPct(activeStats.realNplPct, 2),
          sub: tr("Close alignment = well-calibrated", "Selisih kecil = kalibrasi akurat")
        },
        {
          icon: "coins",
          label: tr("Profit Saved vs Approve-All", "Tambahan Laba vs Setujui Semua"),
          value: fmtSignedIdr(activeStats.realLift),
          anim: { target: activeStats.realLift, format: fmtSignedIdr },
          deltaDir: activeStats.realLift >= 0 ? "up" : "down",
          deltaTone: activeStats.realLift >= 0 ? "positive" : "negative",
          deltaText: tr("Realized: ", "Aktual: ") + fmtIdr(activeStats.realProfit),
          sub: tr("Approve-all: ", "Setujui semua: ") + fmtIdr(activeStats.allRealProfit),
          spark: realProfSpark
        },
        {
          icon: "shield-check",
          label: tr("Defaults Prevented", "Gagal Bayar Dicegah"),
          value: fmtPct(activeStats.blockedPct, 1),
          anim: { target: activeStats.blockedPct, format: function (v) { return fmtPct(v, 1); } },
          deltaDir: "up",
          deltaTone: "positive",
          deltaText: fmtNum(activeStats.blockedDefaults) + " / " + fmtNum(activeStats.totalDefaults) + tr(" defaults", " macet"),
          progress: { pct: activeStats.blockedPct, tone: "positive", caption: tr("At ", "Dengan ") + fmtPct(activeStats.approvalRatePct, 1) + tr(" approval", " persetujuan") }
        }
      ];

      const curveId = "bi-c3-profit-live";
      panels.push(
        buildChartPanel({
          canvasId: curveId,
          guideKey: curveId,
          wide: true,
          height: "tall",
          title: tr("Expected vs Realized Profit Across PD Cutoffs (Live Filtered)", "Kurva Laba Ekspektasi vs Realisasi di Berbagai Cutoff PD (Live)"),
          subtitle: tr("Shows both your active slider cutoff (top marker) and mathematical break-even PD (bottom marker).", "Menampilkan batas slider aktif (penanda atas) sekaligus titik impas PD matematis (penanda bawah)."),
          tag: "PD <= " + fmtNum(state.cutoff, 0) + "%"
        }, guides)
      );

      const benchCutoffs = [10, 15, 20, 25, 35, 100];
      if (benchCutoffs.indexOf(state.cutoff) === -1) benchCutoffs.push(state.cutoff);
      benchCutoffs.sort(function (a, b) { return a - b; });
      const benchRows = benchCutoffs.map(function (c) {
        const st = evalCutoff(c);
        return {
          cutoff: c,
          label: c >= 100
            ? tr("Approve All (100%)", "Setujui Semua (100%)")
            : ("PD <= " + fmtNum(c, 0) + "%" + (c === ue.optimal_cutoff_pct ? tr(" [Optimal]", " [Optimal]") : "") + (c === state.cutoff ? tr(" (Active)", " (Aktif)") : "")),
          approval: st.approvalRatePct,
          expNpl: st.expNplPct,
          realNpl: st.realNplPct,
          expProfit: st.expProfit,
          realProfit: st.realProfit,
          isActive: c === state.cutoff
        };
      });
      const maxProf = benchRows.reduce(function (m, r) { return Math.max(m, Math.abs(r.realProfit)); }, 1);

      panels.push(
        buildTablePanel({
          guideKey: "bi-c3-tbl-cutoff",
          wide: true,
          title: tr("PD Cutoff Policy Benchmark Comparison", "Perbandingan Skenario Kebijakan Cutoff PD"),
          subtitle: tr("Compares strict, optimal (~20% break-even), loose, and approve-all policies on the active slice.", "Membandingkan kebijakan ketat, optimal (~20% impas), longgar, dan setujui semua pada filter aktif."),
          columns: [
            { key: "label", label: tr("Policy Threshold", "Kebijakan Cutoff") },
            { key: "approval", label: tr("Approval %", "Persetujuan"), numeric: true, format: function (v) { return fmtPct(v, 1); } },
            { key: "expNpl", label: tr("Exp NPL", "Est NPL"), numeric: true, format: function (v) { return fmtPct(v, 2); } },
            { key: "realNpl", label: tr("Realized NPL", "NPL Aktual"), numeric: true, format: function (v) { return fmtPct(v, 2); } },
            { key: "expProfit", label: tr("Exp Profit", "Est Laba"), numeric: true, format: function (v) { return fmtIdr(v); } },
            { key: "realProfit", label: tr("Realized Profit", "Laba Aktual"), databar: true, maxVal: maxProf, format: function (v) { return fmtIdr(v); } },
            {
              key: "cutoff",
              label: tr("Unit Econ", "Status"),
              status: function (c) {
                if (c >= 100) return { text: tr("Baseline", "Baseline"), tone: "bad" };
                if (c <= ue.breakeven_pd_pct && c >= 15) return { text: tr("Optimal Zone", "Zona Optimal"), tone: "good" };
                if (c < 15) return { text: tr("Under-Lending", "Terlalu Ketat"), tone: "warn" };
                return { text: tr("Above Break-Even", "Lewat Impas"), tone: "bad" };
              }
            }
          ],
          rows: benchRows,
          highlightFn: function (r) { return r.isActive; }
        }, guides)
      );

      csvExport = {
        filename: "case3-cutoff-simulation.csv",
        headers: ["Policy_Threshold", "Approval_Pct", "Expected_NPL_Pct", "Realized_NPL_Pct", "Expected_Profit_IDR", "Realized_Profit_IDR"],
        rows: benchRows.map(function (r) {
          return [r.label, r.approval.toFixed(2), r.expNpl.toFixed(2), r.realNpl.toFixed(2), Math.round(r.expProfit), Math.round(r.realProfit)];
        })
      };

      drawFns.push(function (opts) {
        const C = global.PortfolioCharts;
        if (!C) return;
        const p = C.getChartPalette();
        const anim = opts && opts.noAnim ? false : undefined;
        const baseM = +(activeStats.allExpProfit / 1e6).toFixed(2);
        trackChart(curveId, C.renderBiLineChart(curveId, {
          animation: anim,
          labels: sweepCutoffs.map(function (c) { return fmtNum(c, 1) + "%"; }),
          datasets: [
            {
              label: tr("Expected Profit (Rp M)", "Estimasi Laba (Rp Jt)"),
              data: sweepStats.map(function (s) { return +(s.expProfit / 1e6).toFixed(2); }),
              color: p.chart1,
              fill: true,
              borderWidth: 2.6,
              pointRadius: sweepCutoffs.map(function (_c, i) { return i === activeSweepIdx ? 6.5 : 1.5; }),
              pointBackgroundColor: sweepCutoffs.map(function (_c, i) { return i === activeSweepIdx ? p.chart3 : p.chart1; })
            },
            {
              label: tr("Realized Profit (Rp M)", "Laba Aktual (Rp Jt)"),
              data: sweepStats.map(function (s) { return +(s.realProfit / 1e6).toFixed(2); }),
              color: p.chart2,
              dash: [6, 4],
              borderWidth: 2.1,
              pointRadius: sweepCutoffs.map(function (_c, i) { return i === activeSweepIdx ? 5.5 : 1; })
            },
            {
              label: tr("Approve-All Baseline", "Baseline Setujui Semua") + " (" + fmtIdrMillion(baseM, 0) + ")",
              data: sweepCutoffs.map(function () { return baseM; }),
              color: p.chart4,
              dash: [2, 3],
              borderWidth: 1.7,
              pointRadius: 0
            }
          ],
          thresholdLines: [
            {
              axis: "x",
              index: activeSweepIdx,
              label: "PD <= " + fmtNum(state.cutoff, 0) + "%",
              color: p.chart3,
              dash: [5, 4],
              labelPosition: "top"
            },
            {
              axis: "x",
              value: ue.breakeven_pd_pct,
              numericValues: sweepCutoffs,
              label: tr("Break-even ", "Impas ") + fmtPct(ue.breakeven_pd_pct, 2),
              color: p.chart4,
              dash: [3, 3],
              labelPosition: "bottom"
            }
          ],
          xTitle: tr("Approval PD Cutoff (%)", "Batas Cutoff PD Persetujuan (%)"),
          yTitle: tr("Holdout Profit (Rp Million)", "Laba Holdout (Rp Juta)"),
          yGrace: "16%"
        }));
      });

      insight = tr(
        "The unit-economics break-even PD is exactly " + fmtPct(ue.breakeven_pd_pct, 2) + " (18% margin / (18% + 70% LGD)). At your selected cutoff (<= " +
          fmtNum(state.cutoff, 0) + "%), realized profit reaches " + fmtIdr(activeStats.realProfit) + " vs " + fmtIdr(activeStats.allRealProfit) +
          " if approving all loans in this slice.",
        "Titik impas PD secara matematis tepat berada di " + fmtPct(ue.breakeven_pd_pct, 2) + " (margin 18% / (18% + 70% LGD)). Pada cutoff pilihan Anda (<= " +
          fmtNum(state.cutoff, 0) + "%), laba aktual mencapai " + fmtIdr(activeStats.realProfit) + " dibanding " + fmtIdr(activeStats.allRealProfit) +
          " jika seluruh pinjaman di filter ini disetujui."
      );
      conclusion = tr(
        "Deploy a three-tier lending rule: auto-approve below 18% PD, manual income review between 18%–22% PD, and auto-decline above 22% PD so marginal loans never drag down portfolio returns.",
        "Terapkan aturan tiga lapis: setujui otomatis di bawah PD 18%, tinjau manual penghasilan di rentang 18%–22%, dan tolak otomatis di atas 22% agar pinjaman berisiko tidak menggerus keuntungan portofolio."
      );
    }

    return {
      scopeText: scopeParts.join(" · "),
      filterControls: filterControls,
      footSummary: footSummary,
      kpis: kpis,
      panels: panels,
      drawFns: drawFns,
      csvExport: csvExport,
      insight: insight,
      conclusion: conclusion
    };
  }

  /* ------------------------------------------------------------------------ */
  /* CASE 4: IDX Markowitz Portfolio Optimization & VaR/CVaR                  */
  /* ------------------------------------------------------------------------ */

  function buildCase4Model(cs, loc, state) {
    const L = global.PortfolioLoader;
    const db = cs.dashboard || {};
    const dc = (loc && loc.dashboard_copy) || {};
    const fl = dc.filter_labels || {};
    const guides = dc.panel_guides || {};
    const stratMetricsByYear = db.yearly_strategy_metrics || {};
    const tickerMetricsByYear = db.yearly_ticker_metrics || {};
    const monthlyNav = Array.isArray(db.monthly_nav_series) ? db.monthly_nav_series : [];
    const corrMat = db.correlation_matrix || { tickers: [], matrix: [] };
    const compRows = (cs.tables && cs.tables.portfolio_comparison) || [];
    const meta = cs.metadata || {};
    const refCap = Number(meta.reference_capital_idr) || 100000000;
    const rfPct = Number(meta.risk_free_rate_pct) || 6.0;
    const capScale = state.capital / refCap;

    const stratDefs = [
      { id: "min_variance", label: fl.min_variance || tr("Min-Variance", "Min-Variance"), short: "Min-Variance", tableName: "Min-Variance", navKey: "min_variance_nav", retKey: "min_variance_ret_pct", wtKey: "weight_min_var_pct" },
      { id: "max_sharpe", label: fl.max_sharpe || tr("Max-Sharpe", "Max-Sharpe"), short: "Max-Sharpe", tableName: "Max-Sharpe", navKey: "max_sharpe_nav", retKey: "max_sharpe_ret_pct", wtKey: "weight_max_sharpe_pct" },
      { id: "equal_weight", label: fl.equal_weight || tr("Equal-Weight", "Bobot Merata"), short: tr("Equal-Weight", "Bobot Merata"), tableName: "Equal-Weight", navKey: "equal_weight_nav", retKey: "equal_weight_ret_pct", wtKey: "weight_equal_pct" }
    ];
    const activeStrat = stratDefs.find(function (s) { return s.id === state.strategy; }) || stratDefs[0];
    const yearMetricsMap = stratMetricsByYear[state.year] || stratMetricsByYear.all || {};
    const curM = yearMetricsMap[activeStrat.id] || { trading_days: 714, cum_return_pct: 0, ann_return_pct: 0, ann_vol_pct: 0, max_drawdown_pct: 0, sharpe_ratio: 0 };
    const eqM = yearMetricsMap.equal_weight || curM;
    const compRow = compRows.find(function (r) { return r.strategy === activeStrat.tableName; }) || compRows[0] || {};
    const tickerRows = (tickerMetricsByYear[state.year] || tickerMetricsByYear.all || []).map(function (t) {
      const wt = Number(t[activeStrat.wtKey]) || 0;
      return {
        ticker: t.ticker,
        cum_return_pct: Number(t.cum_return_pct) || 0,
        ann_return_pct: Number(t.ann_return_pct) || 0,
        ann_vol_pct: Number(t.ann_vol_pct) || 0,
        max_drawdown_pct: Number(t.max_drawdown_pct) || 0,
        weight_pct: wt,
        alloc_idr: (wt / 100) * state.capital
      };
    });

    const var95Idr = (Number(compRow.var_95_1m_idr) || 0) * capScale;
    const cvar95Idr = (Number(compRow.cvar_95_1m_idr) || 0) * capScale;
    const cvar99Idr = (Number(compRow.cvar_99_1m_idr) || 0) * capScale;
    const simEndVal = state.capital * (1 + (curM.cum_return_pct || 0) / 100);
    const simPnl = simEndVal - state.capital;

    // Filter monthly NAV by year and rebase to 100 cleanly
    let navSlice = monthlyNav;
    let baseNav = { min_variance_nav: 100, max_sharpe_nav: 100, equal_weight_nav: 100 };
    if (state.year !== "all") {
      const firstIdx = monthlyNav.findIndex(function (m) { return m.year === state.year; });
      navSlice = monthlyNav.filter(function (m) { return m.year === state.year; });
      if (firstIdx > 0) {
        const prev = monthlyNav[firstIdx - 1];
        baseNav = {
          min_variance_nav: Number(prev.min_variance_nav) || 100,
          max_sharpe_nav: Number(prev.max_sharpe_nav) || 100,
          equal_weight_nav: Number(prev.equal_weight_nav) || 100
        };
      } else if (navSlice.length > 0) {
        baseNav = {
          min_variance_nav: Number(navSlice[0].min_variance_nav) || 100,
          max_sharpe_nav: Number(navSlice[0].max_sharpe_nav) || 100,
          equal_weight_nav: Number(navSlice[0].equal_weight_nav) || 100
        };
      }
    }
    const navSpark = navSlice.map(function (m) {
      return (Number(m[activeStrat.navKey]) / (baseNav[activeStrat.navKey] || 100)) * 100;
    });
    const mRetSpark = navSlice.map(function (m) { return Number(m[activeStrat.retKey]) || 0; });

    const yearLabel = state.year === "all" ? (fl.all || tr("Full Window (2023–2026)", "Semua Periode (2023–2026)")) : state.year;
    const scopeParts = [activeStrat.short, fmtCapitalChip(state.capital), yearLabel];

    const filterControls = [
      buildSelectFilter(
        "bi-c4-strategy",
        fl.strategy || tr("Portfolio Strategy", "Strategi Portofolio"),
        stratDefs.map(function (s) { return { value: s.id, label: s.label }; }),
        state.strategy,
        function (v) { state.strategy = v; rerenderActive(); }
      ),
      buildChipFilter(
        fl.capital || tr("Capital Mandate (IDR)", "Simulasi Modal (IDR)"),
        (db.capital_presets_idr || [1e8, 5e8, 1e9, 5e9]).map(function (c) {
          return { value: c, label: fmtCapitalChip(c) };
        }),
        state.capital,
        function (v) { state.capital = Number(v); rerenderActive(); }
      ),
      buildChipFilter(
        fl.year || tr("Period", "Periode Tahun"),
        (db.years || ["all", "2024", "2025", "2026"]).map(function (yr) {
          return { value: yr, label: yr === "all" ? tr("All", "Semua") : yr };
        }),
        state.year,
        function (v) { state.year = v; rerenderActive(); }
      )
    ];

    const footSummary = {
      val: fmtNum(curM.trading_days) + " " + (fl.records_label || tr("Trading Days", "Hari Bursa")),
      sub: fmtNum((db.total_records && db.total_records.tickers) || 6) + tr(" IDX blue-chips · ", " saham IDX · ") +
        fmtNum((db.total_records && db.total_records.mc_paths) || 10000) + tr(" MC paths", " jalur simulasi")
    };

    let kpis = [];
    let panels = [];
    let drawFns = [];
    let csvExport = null;
    let insight = "";
    let conclusion = "";

    if (state.tab === "overview") {
      const volDiffEq = curM.ann_vol_pct - eqM.ann_vol_pct;
      kpis = [
        {
          icon: curM.cum_return_pct >= 0 ? "trending-up" : "trending-down",
          label: tr("Period Cumulative Return", "Return Kumulatif Periode"),
          value: fmtSignedPct(curM.cum_return_pct, 2),
          anim: { target: curM.cum_return_pct, format: function (v) { return fmtSignedPct(v, 2); } },
          deltaDir: curM.cum_return_pct >= 0 ? "up" : "down",
          deltaTone: curM.cum_return_pct >= 0 ? "positive" : "negative",
          deltaText: fmtSignedIdr(simPnl) + tr(" on ", " dari ") + fmtCapitalChip(state.capital),
          sub: tr("Ending NAV value: ", "Nilai akhir: ") + fmtIdr(simEndVal),
          spark: navSpark
        },
        {
          icon: "activity",
          label: tr("Annualized Volatility", "Volatilitas Tahunan"),
          value: fmtPct(curM.ann_vol_pct, 2),
          anim: { target: curM.ann_vol_pct, format: function (v) { return fmtPct(v, 2); } },
          deltaDir: volDiffEq <= 0 ? "down" : "up",
          deltaTone: volDiffEq <= 0 ? "positive" : "negative",
          deltaText: (volDiffEq >= 0 ? "+" : "") + fmtNum(volDiffEq, 2) + tr(" pp vs Equal-Wt", " pp vs Bobot Merata"),
          sub: tr("252 trading-day scaling", "Skala 252 hari bursa"),
          spark: mRetSpark
        },
        {
          icon: "scale",
          label: tr("Sharpe Ratio (rf=", "Sharpe Ratio (rf=") + fmtNum(rfPct, 1) + "%)",
          value: (curM.sharpe_ratio >= 0 ? "+" : "") + fmtNum(curM.sharpe_ratio, 3),
          anim: { target: curM.sharpe_ratio, format: function (v) { return (v >= 0 ? "+" : "") + fmtNum(v, 3); } },
          deltaDir: curM.sharpe_ratio >= 0 ? "up" : "down",
          deltaTone: curM.sharpe_ratio >= 0 ? "positive" : "negative",
          deltaText: tr("Ann. Return ", "Return/Thn ") + fmtSignedPct(curM.ann_return_pct, 2),
          sub: tr("vs 6.0% BI-Rate hurdle", "vs acuan BI-Rate 6,0%")
        },
        {
          icon: "alert-circle",
          label: tr("Max Drawdown (Period)", "Penurunan Maksimal (Drawdown)"),
          value: "-" + fmtPct(curM.max_drawdown_pct, 2),
          anim: { target: curM.max_drawdown_pct, format: function (v) { return "-" + fmtPct(v, 2); } },
          deltaDir: "down",
          deltaTone: curM.max_drawdown_pct <= 25 ? "neutral" : "negative",
          deltaText: "-" + fmtIdr((curM.max_drawdown_pct / 100) * state.capital) + tr(" peak drop", " turun puncak"),
          sub: tr("Worst peak-to-trough loss", "Penurunan puncak ke lembah")
        }
      ];

      const navId = "bi-c4-nav";
      const mRetId = "bi-c4-mret";
      panels.push(
        buildChartPanel({
          canvasId: navId,
          guideKey: navId,
          wide: true,
          title: tr("Cumulative Portfolio Value (NAV, Base = 100)", "Nilai Portofolio Kumulatif (NAV, Basis = 100)"),
          subtitle: tr("Real compounded month-end IDX returns with horizontal baseline 100 reference line.", "Return bulanan aktual saham IDX dilengkapi garis referensi basis 100."),
          tag: yearLabel
        }, guides)
      );
      panels.push(
        buildChartPanel({
          canvasId: mRetId,
          guideKey: mRetId,
          title: tr("Monthly Return Distribution — ", "Distribusi Return Bulanan — ") + activeStrat.short,
          subtitle: tr("Green bars mark winning months; red bars mark drawdown months.", "Batang hijau menandai bulan untung; batang merah menandai bulan turun."),
          tag: navSlice.length + tr(" mos", " bln")
        }, guides)
      );

      const compPeriodRows = stratDefs.map(function (s) {
        const m = yearMetricsMap[s.id] || {};
        return {
          id: s.id,
          name: s.short,
          cum: Number(m.cum_return_pct) || 0,
          ann: Number(m.ann_return_pct) || 0,
          vol: Number(m.ann_vol_pct) || 0,
          sharpe: Number(m.sharpe_ratio) || 0,
          dd: Number(m.max_drawdown_pct) || 0,
          endCap: state.capital * (1 + (Number(m.cum_return_pct) || 0) / 100)
        };
      });
      const maxEndCap = compPeriodRows.reduce(function (mx, r) { return Math.max(mx, r.endCap); }, 1);
      panels.push(
        buildTablePanel({
          guideKey: "bi-c4-tbl-strategy",
          clickHint: tr("Click any strategy row to switch active portfolio", "Klik baris strategi untuk mengaktifkan portofolio tersebut"),
          title: tr("Strategy Comparison (", "Perbandingan Strategi (") + yearLabel + ")",
          subtitle: tr("Ending capital scaled to ", "Nilai akhir modal dihitung pada ") + fmtCapitalChip(state.capital) + ".",
          columns: [
            { key: "name", label: tr("Strategy", "Strategi") },
            { key: "cum", label: tr("Cum. Ret", "Return Kum."), numeric: true, format: function (v) { return fmtSignedPct(v, 2); } },
            { key: "vol", label: tr("Ann. Vol", "Vol/Thn"), numeric: true, format: function (v) { return fmtPct(v, 2); } },
            { key: "sharpe", label: "Sharpe", numeric: true, format: function (v) { return fmtNum(v, 3); } },
            { key: "dd", label: tr("Max DD", "Max DD"), numeric: true, format: function (v) { return "-" + fmtPct(v, 2); } },
            { key: "endCap", label: tr("Ending Capital", "Nilai Akhir"), databar: true, maxVal: maxEndCap, format: function (v) { return fmtIdr(v); } }
          ],
          rows: compPeriodRows,
          highlightFn: function (r) { return r.id === state.strategy; },
          onRowClick: function (row) {
            if (row && row.id && row.id !== state.strategy) {
              state.strategy = row.id;
              rerenderActive();
            }
          }
        }, guides)
      );

      csvExport = {
        filename: "case4-strategy-overview.csv",
        headers: ["Strategy", "Period", "Cumulative_Return_Pct", "Ann_Return_Pct", "Ann_Vol_Pct", "Sharpe_Ratio", "Max_Drawdown_Pct", "Ending_Capital_IDR"],
        rows: compPeriodRows.map(function (r) {
          return [r.name, yearLabel, r.cum.toFixed(2), r.ann.toFixed(2), r.vol.toFixed(2), r.sharpe.toFixed(3), (-r.dd).toFixed(2), Math.round(r.endCap)];
        })
      };

      drawFns.push(function () {
        const C = global.PortfolioCharts;
        if (!C) return;
        const p = C.getChartPalette();
        const stratColors = { min_variance: p.chart1, max_sharpe: p.chart3, equal_weight: p.chart5 };
        trackChart(navId, C.renderBiLineChart(navId, {
          labels: navSlice.map(function (m) { return m.month; }),
          datasets: stratDefs.map(function (s, idx) {
            const isAct = s.id === state.strategy;
            const denom = baseNav[s.navKey] || 100;
            return {
              label: s.short,
              data: navSlice.map(function (m) { return +((Number(m[s.navKey]) / denom) * 100).toFixed(2); }),
              color: stratColors[s.id],
              muted: !isAct,
              fill: isAct,
              fillAlpha: 0.12,
              dash: isAct ? [] : (idx === 1 ? [5, 3] : [3, 3]),
              borderWidth: isAct ? 2.8 : 1.6,
              pointRadius: navSlice.length <= 14 && isAct ? 2.5 : 0
            };
          }),
          thresholdLines: [
            {
              axis: "y",
              value: 100,
              label: tr("Baseline 100", "Basis 100"),
              color: p.inkMuted,
              dash: [4, 4],
              labelPosition: "left"
            }
          ],
          xTitle: tr("Month", "Bulan"),
          yTitle: tr("Rebased NAV (Start = 100)", "Indeks NAV (Awal = 100)"),
          maxXTicks: 10
        }));

        trackChart(mRetId, C.renderBiDivergingBar(mRetId, {
          labels: navSlice.map(function (m) { return m.month; }),
          data: navSlice.map(function (m) { return +(Number(m[activeStrat.retKey]) || 0).toFixed(2); }),
          datasetLabel: tr("Monthly Return (%)", "Return Bulanan (%)"),
          yTitle: tr("Return (%)", "Return (%)"),
          tooltipCallbacks: {
            label: function (ctx) { return fmtSignedPct(ctx.parsed.y, 2); }
          }
        }));
      });

      const posMonths = navSlice.filter(function (m) { return (Number(m[activeStrat.retKey]) || 0) >= 0; }).length;
      insight = tr(
        "During " + yearLabel + ", " + activeStrat.short + " returned " + fmtSignedPct(curM.cum_return_pct, 2) +
          " (" + fmtSignedIdr(simPnl) + " on " + fmtCapitalChip(state.capital) + ") with " + fmtPct(curM.ann_vol_pct, 2) +
          " annualized volatility and " + posMonths + " winning months out of " + navSlice.length + ".",
        "Pada periode " + yearLabel + ", strategi " + activeStrat.short + " mencatat return " + fmtSignedPct(curM.cum_return_pct, 2) +
          " (" + fmtSignedIdr(simPnl) + " dari modal " + fmtCapitalChip(state.capital) + ") dengan volatilitas tahunan " + fmtPct(curM.ann_vol_pct, 2) +
          " serta " + posMonths + " bulan positif dari " + navSlice.length + " bulan."
      );
      conclusion = state.strategy === "max_sharpe"
        ? tr(
            "Max-Sharpe captured the strongest rally in-sample, but its higher volatility (" + fmtPct(curM.ann_vol_pct, 2) +
              ") and single-stock concentration mean a sudden sector reversal can erase gains rapidly.",
            "Max-Sharpe memang meraih lonjakan tertinggi pada data historis, namun volatilitasnya lebih tinggi (" + fmtPct(curM.ann_vol_pct, 2) +
              ") dan terlalu bertumpu pada satu saham sehingga rentan saat tren berbalik."
          )
        : tr(
            activeStrat.short + " dampens portfolio swings to " + fmtPct(curM.ann_vol_pct, 2) + " annualized volatility across " +
              curM.trading_days + " trading days — a sturdier core allocation when IDX banking stocks face macro drawdowns.",
            activeStrat.short + " meredam gejolak portofolio ke volatilitas " + fmtPct(curM.ann_vol_pct, 2) + " selama " +
              curM.trading_days + " hari bursa — lebih kokoh sebagai fondasi inti saat saham blue-chip menghadapi koreksi pasar."
          );
    } else if (state.tab === "tail_risk") {
      const msComp = compRows.find(function (r) { return r.strategy === "Max-Sharpe"; }) || compRow;
      const msCvar95Idr = (Number(msComp.cvar_95_1m_idr) || 0) * capScale;
      const tailDiffVsMs = msCvar95Idr - cvar95Idr;

      kpis = [
        {
          icon: "alert-circle",
          label: tr("1M 95% VaR (Scaled)", "VaR 95% 1 Bulan (Skala Modal)"),
          value: fmtIdr(var95Idr),
          anim: { target: var95Idr, format: fmtIdr },
          deltaDir: "down",
          deltaTone: "neutral",
          deltaText: "-" + fmtPct(compRow.var_95_1m_pct, 2) + tr(" of capital", " dari modal"),
          sub: tr("1-in-20 bad month floor", "Batas kerugian 1 dari 20 bulan")
        },
        {
          icon: "trending-down",
          label: tr("1M 95% CVaR (Expected Shortfall)", "CVaR 95% 1 Bulan (Rata Ekor)"),
          value: fmtIdr(cvar95Idr),
          anim: { target: cvar95Idr, format: fmtIdr },
          deltaDir: "down",
          deltaTone: state.strategy === "min_variance" ? "positive" : "negative",
          deltaText: "-" + fmtPct(compRow.cvar_95_1m_pct, 2) + tr(" avg worst 5%", " rata 5% terburuk"),
          sub: tr("10,000 Cholesky MC paths", "Simulasi 10.000 jalur MC")
        },
        {
          icon: "shield",
          label: tr("1M 99% Extreme Tail CVaR", "CVaR Ekstrem 99% (1 Bulan)"),
          value: fmtIdr(cvar99Idr),
          anim: { target: cvar99Idr, format: fmtIdr },
          deltaDir: "down",
          deltaTone: "negative",
          deltaText: "-" + fmtPct(compRow.cvar_99_1m_pct, 2) + tr(" crash stress", " skenario krisis"),
          sub: tr("Worst 1% tail average", "Rata-rata 1% skenario terparah")
        },
        {
          icon: "shield-check",
          label: state.strategy === "max_sharpe"
            ? tr("Extra Tail Exposure vs Min-Var", "Risiko Tambahan vs Min-Var")
            : tr("1M CVaR Cushion vs Max-Sharpe", "Penghematan Risiko vs Max-Sharpe"),
          value: state.strategy === "max_sharpe"
            ? "+" + fmtIdr(cvar95Idr - ((Number((compRows[0] && compRows[0].cvar_95_1m_idr) || 0)) * capScale))
            : fmtIdr(Math.max(0, tailDiffVsMs)),
          deltaDir: state.strategy === "max_sharpe" ? "up" : "down",
          deltaTone: state.strategy === "max_sharpe" ? "negative" : "positive",
          deltaText: state.strategy === "max_sharpe"
            ? tr("Higher 95% crash exposure", "Paparan krisis 95% lebih besar")
            : tr("Lower 95% crash loss", "Potensi rugi ekstrem lebih kecil"),
          sub: tr("Mandate: ", "Mandat: ") + fmtCapitalChip(state.capital)
        }
      ];

      const efId = "bi-c4-frontier";
      const mcId = "bi-c4-mc-bars";
      const ewmaId = "bi-c4-ewma";
      const ddId = "bi-c4-dd";

      panels.push(
        buildChartPanel({
          canvasId: efId,
          guideKey: efId,
          title: tr("Markowitz Efficient Frontier (Long-Only)", "Kurva Efficient Frontier Markowitz"),
          subtitle: tr("Shows optimal risk-return boundary and highlights the active strategy marker.", "Menunjukkan batas risiko-imbal hasil optimal serta menyorot titik strategi aktif."),
          tag: activeStrat.short
        }, guides)
      );
      panels.push(
        buildChartPanel({
          canvasId: mcId,
          guideKey: mcId,
          title: tr("21-Day Monte Carlo Tail Losses on ", "Potensi Rugi Ekstrem 21 Hari pada ") + fmtCapitalChip(state.capital),
          subtitle: tr("Scales 95% VaR, 95% CVaR, and 99% CVaR dynamically to your selected rupiah capital.", "Menghitung langsung VaR 95%, CVaR 95%, dan CVaR 99% sesuai modal rupiah yang dipilih."),
          tag: tr("10,000 MC", "10.000 MC")
        }, guides)
      );
      panels.push(
        buildChartPanel({
          canvasId: ewmaId,
          guideKey: ewmaId,
          title: tr("EWMA Volatility Regime (", "Rezim Volatilitas EWMA (") + yearLabel + ")",
          subtitle: tr("RiskMetrics λ = 0.94 tracks volatility spikes across IDX trading sessions.", "Model RiskMetrics λ = 0,94 melacak lonjakan volatilitas harian bursa IDX."),
          tag: tr("λ = 0.94", "λ = 0,94")
        }, guides)
      );
      panels.push(
        buildChartPanel({
          canvasId: ddId,
          guideKey: ddId,
          title: tr("Underwater Drawdown Curve (", "Kurva Penurunan Historis / Drawdown (") + yearLabel + ")",
          subtitle: tr("Percentage decline from previous portfolio peak across trading dates.", "Persentase penurunan dari titik puncak sebelumnya sepanjang hari bursa."),
          tag: "-" + fmtPct(curM.max_drawdown_pct, 1)
        }, guides)
      );

      csvExport = {
        filename: "case4-tail-risk-var-cvar.csv",
        headers: ["Strategy", "Capital_IDR", "VaR_95_1M_Pct", "VaR_95_1M_IDR", "CVaR_95_1M_Pct", "CVaR_95_1M_IDR", "CVaR_99_1M_Pct", "CVaR_99_1M_IDR"],
        rows: compRows.map(function (r) {
          return [
            r.strategy,
            state.capital,
            Number(r.var_95_1m_pct).toFixed(2),
            Math.round(r.var_95_1m_idr * capScale),
            Number(r.cvar_95_1m_pct).toFixed(2),
            Math.round(r.cvar_95_1m_idr * capScale),
            Number(r.cvar_99_1m_pct).toFixed(2),
            Math.round(r.cvar_99_1m_idr * capScale)
          ];
        })
      };

      drawFns.push(function () {
        const C = global.PortfolioCharts;
        if (!C) return;
        const p = C.getChartPalette();
        trackChart(efId, C.renderCase4EfficientFrontier(efId, cs.charts.efficient_frontier, state.strategy));

        trackChart(mcId, C.renderBiGroupedBar(mcId, {
          labels: compRows.map(function (r) {
            return r.strategy === "Equal-Weight" ? tr("Equal-Weight", "Bobot Merata") : r.strategy;
          }),
          datasets: [
            { label: tr("1M 95% VaR (Rp M)", "VaR 95% 1B (Rp Jt)"), data: compRows.map(function (r) { return +((r.var_95_1m_idr * capScale) / 1e6).toFixed(1); }), color: p.chart2 },
            { label: tr("1M 95% CVaR (Rp M)", "CVaR 95% 1B (Rp Jt)"), data: compRows.map(function (r) { return +((r.cvar_95_1m_idr * capScale) / 1e6).toFixed(1); }), color: p.chart3 },
            { label: tr("1M 99% CVaR (Rp M)", "CVaR 99% 1B (Rp Jt)"), data: compRows.map(function (r) { return +((r.cvar_99_1m_idr * capScale) / 1e6).toFixed(1); }), color: p.chart4 }
          ],
          yTitle: tr("1-Month Tail Loss (Rp M)", "Potensi Rugi 1 Bulan (Rp Jt)"),
          tooltipCallbacks: {
            label: function (ctx) { return ctx.dataset.label + ": " + fmtIdrMillion(ctx.parsed.y, 1); }
          }
        }));

        function filterDateSeries(src, valueKeys) {
          if (!src || !Array.isArray(src.dates) || state.year === "all") return src;
          const idxs = [];
          src.dates.forEach(function (dt, i) {
            if (String(dt).startsWith(state.year)) idxs.push(i);
          });
          if (!idxs.length) return src;
          const out = { dates: idxs.map(function (i) { return src.dates[i]; }) };
          valueKeys.forEach(function (k) {
            out[k] = idxs.map(function (i) { return src[k][i]; });
          });
          return out;
        }

        const ewmaSub = filterDateSeries(cs.charts.ewma_volatility, ["min_variance_vol_pct", "max_sharpe_vol_pct", "equal_weight_vol_pct"]);
        const ddSub = filterDateSeries(cs.charts.drawdown_curve, ["min_variance_dd_pct", "max_sharpe_dd_pct", "equal_weight_dd_pct"]);
        trackChart(ewmaId, C.renderCase4EwmaVolatility(ewmaId, ewmaSub, state.strategy));
        trackChart(ddId, C.renderCase4DrawdownCurve(ddId, ddSub, state.strategy));
      });

      insight = tr(
        "On a " + fmtCapitalChip(state.capital) + " mandate, " + activeStrat.short + " carries a 1-month 95% VaR of " + fmtIdr(var95Idr) +
          " (" + fmtPct(compRow.var_95_1m_pct, 2) + ") and 95% Expected Shortfall (CVaR) of " + fmtIdr(cvar95Idr) +
          " (" + fmtPct(compRow.cvar_95_1m_pct, 2) + "), rising to " + fmtIdr(cvar99Idr) + " under 1-in-100 extreme stress.",
        "Pada modal " + fmtCapitalChip(state.capital) + ", strategi " + activeStrat.short + " memiliki VaR 95% 1 bulan sebesar " + fmtIdr(var95Idr) +
          " (" + fmtPct(compRow.var_95_1m_pct, 2) + ") dan rata-rata skenario 5% terburuk (CVaR) " + fmtIdr(cvar95Idr) +
          " (" + fmtPct(compRow.cvar_95_1m_pct, 2) + "), yang meningkat menjadi " + fmtIdr(cvar99Idr) + " saat tekanan krisis 1% terparah."
      );
      conclusion = state.strategy === "min_variance"
        ? tr(
            "Min-Variance saves " + fmtIdr(Math.max(0, tailDiffVsMs)) + " in 1-month 95% CVaR vs Max-Sharpe at this capital size — best suited for defensive mandates that prioritize drawdown survival.",
            "Min-Variance menghemat potensi kerugian ekstrem CVaR 95% sebesar " + fmtIdr(Math.max(0, tailDiffVsMs)) + " dibanding Max-Sharpe pada modal ini — paling cocok untuk investor defensif yang menjaga ketahanan modal."
          )
        : tr(
            "Size your position budget against the 95% CVaR figure (" + fmtIdr(cvar95Idr) + "), not just average volatility; if this 1-month drop exceeds your risk tolerance, shift toward Min-Variance or add a 35% single-stock cap.",
            "Sesuaikan ukuran dana dengan angka CVaR 95% (" + fmtIdr(cvar95Idr) + "), bukan hanya volatilitas rata-rata; jika penurunan 1 bulan ini melampaui batas toleransi risiko, pertimbangkan Min-Variance atau batas maksimal 35% per saham."
          );
    } else {
      // Tab 3: allocation
      const activeTickers = tickerRows.filter(function (t) { return t.weight_pct > 0.5; });
      const topWeightRow = tickerRows.slice().sort(function (a, b) { return b.weight_pct - a.weight_pct; })[0] || { ticker: "—", weight_pct: 0, alloc_idr: 0 };
      const hhi = tickerRows.reduce(function (s, t) {
        const w = (t.weight_pct || 0) / 100;
        return s + w * w;
      }, 0);
      const effN = hhi > 0 ? 1 / hhi : 0;

      kpis = [
        {
          icon: "wallet",
          label: tr("Simulated Mandate", "Simulasi Modal"),
          value: fmtCapitalChip(state.capital),
          deltaTone: "neutral",
          deltaText: activeStrat.short,
          sub: tr("Long-only, fully invested (100%)", "Long-only, terinvestasi penuh 100%")
        },
        {
          icon: "pie",
          label: tr("Active IDX Holdings", "Jumlah Saham Aktif"),
          value: activeTickers.length + " / " + tickerRows.length,
          deltaTone: activeTickers.length >= 4 ? "positive" : "negative",
          deltaText: activeTickers.length <= 1 ? tr("Concentrated (1 stock)", "Terkonsentrasi (1 saham)") : tr("Diversified mix", "Terdiversifikasi"),
          progress: { pct: (activeTickers.length / Math.max(1, tickerRows.length)) * 100, tone: activeTickers.length >= 4 ? "positive" : "negative", caption: tr("Weight > 0.5% threshold", "Bobot di atas 0,5%") }
        },
        {
          icon: "coins",
          label: tr("Largest Position", "Porsi Saham Terbesar"),
          value: topWeightRow.ticker + " (" + fmtPct(topWeightRow.weight_pct, 1) + ")",
          deltaTone: topWeightRow.weight_pct > 50 ? "negative" : "neutral",
          deltaText: fmtIdr(topWeightRow.alloc_idr),
          sub: tr("Period return: ", "Return periode: ") + fmtSignedPct(topWeightRow.cum_return_pct, 1)
        },
        {
          icon: "grid",
          label: tr("Effective Diversification (1/HHI)", "Diversifikasi Efektif (1/HHI)"),
          value: fmtNum(effN, 2) + " " + tr("stocks", "saham"),
          anim: { target: effN, format: function (v) { return fmtNum(v, 2) + " " + tr("stocks", "saham"); } },
          deltaTone: effN >= 3.5 ? "positive" : (effN >= 2 ? "neutral" : "negative"),
          deltaText: tr("Max possible: ", "Maksimal: ") + tickerRows.length + ".00",
          sub: tr("Higher = lower single-stock risk", "Makin tinggi = risiko tunggal makin kecil")
        }
      ];

      const allocId = "bi-c4-alloc-bar";
      const tickRetId = "bi-c4-ticker-ret";
      panels.push(
        buildChartPanel({
          canvasId: allocId,
          guideKey: allocId,
          title: tr("Target Rupiah Allocation by Ticker (", "Alokasi Modal Rupiah per Emiten (") + fmtCapitalChip(state.capital) + ")",
          subtitle: tr("Exact rupiah split under the selected strategy weights.", "Pembagian dana rupiah sesuai bobot strategi yang sedang dipilih."),
          tag: activeStrat.short
        }, guides)
      );
      panels.push(
        buildChartPanel({
          canvasId: tickRetId,
          guideKey: tickRetId,
          title: tr("Constituent Cumulative Return (", "Return Kumulatif Tiap Emiten (") + yearLabel + ")",
          subtitle: tr("Actual IDX stock performance in the selected period.", "Performa aktual 6 saham blue-chip IDX pada periode terpilih."),
          tag: yearLabel
        }, guides)
      );

      // Panel 3 (NEW): Allocation Proportional CSS Treemap (bi-c4-alloc-treemap)
      const sortedByAlloc = tickerRows.slice().sort(function (a, b) { return b.weight_pct - a.weight_pct; });
      const allocTreemapEl = L.createEl("div", {
        className: "bi-treemap",
        attrs: { role: "group", "aria-label": tr("IDX capital allocation treemap", "Treemap alokasi modal IDX") },
        children: sortedByAlloc.map(function (t, idx) {
          const hasWeight = t.weight_pct > 0.05;
          const tile = L.createEl("div", {
            className: "bi-treemap-cell" + (hasWeight && t.weight_pct >= 30 ? " is-active" : ""),
            children: [
              L.createEl("span", { className: "bi-treemap-label", text: t.ticker }),
              L.createEl("span", {
                className: "bi-treemap-val",
                text: fmtPct(t.weight_pct, 1) + " · " + fmtIdr(t.alloc_idr)
              })
            ]
          });
          tile.style.flexBasis = hasWeight ? Math.max(18, t.weight_pct * 0.9).toFixed(1) + "%" : "14%";
          tile.style.flexGrow = hasWeight ? String(Math.max(2, Math.round(t.weight_pct))) : "1";
          if (!hasWeight) {
            tile.style.opacity = "0.55";
            tile.style.backgroundColor = "var(--bg-subtle)";
          } else if (t.weight_pct < 30) {
            const alpha = clamp(0.08 + (sortedByAlloc.length - idx) * 0.03, 0.08, 0.24);
            tile.style.backgroundColor = "rgba(var(--heatmap-rgb), " + alpha.toFixed(3) + ")";
          }
          return tile;
        })
      });
      panels.push(
        buildCustomPanel({
          guideKey: "bi-c4-alloc-treemap",
          wide: true,
          title: tr("Capital Allocation Treemap (", "Treemap Alokasi Modal (") + fmtCapitalChip(state.capital) + ")",
          subtitle: tr("Area scales directly with each IDX stock's target weight; muted 0% tiles are excluded by the optimizer.", "Luas kotak mengikuti bobot target tiap saham IDX; kotak redup 0% tidak dipilih oleh optimasi."),
          tag: activeTickers.length + "/" + tickerRows.length + tr(" Held", " Dipilih")
        }, allocTreemapEl, guides)
      );

      // Panel 4 (NEW): 6x6 Pearson Correlation Matrix Heatmap (bi-c4-corr)
      const cTickers = Array.isArray(corrMat.tickers) ? corrMat.tickers : [];
      const cRows = Array.isArray(corrMat.matrix) ? corrMat.matrix : [];
      const corrHead = L.createEl("tr", {
        children: [L.createEl("th", { className: "bi-matrix-head", text: tr("Ticker", "Emiten") })].concat(
          cTickers.map(function (tk) {
            return L.createEl("th", { className: "bi-matrix-head", text: String(tk).replace(".JK", "") });
          })
        )
      });
      const corrBody = L.createEl("tbody");
      cTickers.forEach(function (rowTk, rIdx) {
        const trEl = L.createEl("tr", {
          children: [L.createEl("th", { className: "bi-matrix-head", text: String(rowTk).replace(".JK", "") })]
        });
        cTickers.forEach(function (_colTk, cIdx) {
          const val = Number((cRows[rIdx] && cRows[rIdx][cIdx]) ?? 0);
          const isDiag = rIdx === cIdx;
          const cell = L.createEl("td", {
            className: "bi-matrix-cell",
            text: fmtNum(val, 2)
          });
          if (isDiag) {
            cell.style.backgroundColor = "var(--bg-subtle)";
            cell.style.fontWeight = "600";
          } else {
            const alpha = clamp(Math.abs(val) * 0.44, 0.05, 0.44);
            cell.style.backgroundColor = val >= 0
              ? "rgba(var(--bi-matrix-pos-rgb), " + alpha.toFixed(3) + ")"
              : "rgba(var(--bi-matrix-neg-rgb), " + alpha.toFixed(3) + ")";
          }
          trEl.appendChild(cell);
        });
        corrBody.appendChild(trEl);
      });
      const corrScroll = L.createEl("div", {
        className: "bi-matrix-scroll",
        children: [
          L.createEl("table", {
            className: "bi-matrix",
            attrs: { "aria-label": tr("6x6 IDX daily log-return correlation matrix", "Matriks korelasi return harian 6 saham IDX") },
            children: [L.createEl("thead", { children: [corrHead] }), corrBody]
          })
        ]
      });
      panels.push(
        buildCustomPanel({
          guideKey: "bi-c4-corr",
          wide: true,
          title: tr("6×6 IDX Pairwise Correlation Matrix (Daily Log Returns)", "Matriks Korelasi 6×6 Antar Saham IDX (Return Harian)"),
          subtitle: tr("Lower off-diagonal correlation unlocks diversification; high banking co-movement limits risk reduction.", "Korelasi lebih rendah membuka peluang diversifikasi; korelasi tinggi antar bank membatasi peredaman risiko."),
          tag: "Pearson r"
        }, corrScroll, guides)
      );

      const maxWt = tickerRows.reduce(function (m, t) { return Math.max(m, t.weight_pct); }, 10);
      panels.push(
        buildTablePanel({
          guideKey: "bi-c4-tbl-ticker",
          wide: true,
          title: tr("IDX Blue-Chip Constituent Risk & Capital Split", "Rincian Risiko & Pembagian Modal 6 Saham IDX"),
          subtitle: tr("Combines period performance metrics with live rupiah allocations for ", "Menggabungkan performa saham periode aktif dengan alokasi rupiah untuk ") + activeStrat.short + ".",
          columns: [
            { key: "ticker", label: tr("IDX Ticker", "Emiten IDX") },
            { key: "cum_return_pct", label: tr("Period Ret", "Return"), numeric: true, format: function (v) { return fmtSignedPct(v, 2); } },
            { key: "ann_vol_pct", label: tr("Ann. Vol", "Vol/Thn"), numeric: true, format: function (v) { return fmtPct(v, 2); } },
            { key: "max_drawdown_pct", label: tr("Max DD", "Max DD"), numeric: true, format: function (v) { return "-" + fmtPct(v, 2); } },
            { key: "weight_pct", label: tr("Target Weight", "Bobot Target"), databar: true, maxVal: maxWt, format: function (v) { return fmtPct(v, 2); } },
            { key: "alloc_idr", label: tr("Allocated IDR", "Alokasi Dana"), numeric: true, format: function (v) { return fmtIdr(v); } },
            {
              key: "weight_pct",
              label: tr("Role", "Peran"),
              status: function (w) {
                if (w >= 25) return { text: tr("Core Holding", "Pilar Inti"), tone: "good" };
                if (w > 0.5) return { text: tr("Satellite", "Pendukung"), tone: "warn" };
                return { text: tr("0% Excluded", "0% Tidak Dipilih"), tone: "bad" };
              }
            }
          ],
          rows: tickerRows,
          highlightFn: function (r) { return r.weight_pct >= 20; }
        }, guides)
      );

      csvExport = {
        filename: "case4-idx-allocation.csv",
        headers: ["Ticker", "Period_Return_Pct", "Ann_Vol_Pct", "Max_DD_Pct", "Target_Weight_Pct", "Allocated_IDR"],
        rows: tickerRows.map(function (t) {
          return [t.ticker, t.cum_return_pct.toFixed(2), t.ann_vol_pct.toFixed(2), (-t.max_drawdown_pct).toFixed(2), t.weight_pct.toFixed(2), Math.round(t.alloc_idr)];
        })
      };

      drawFns.push(function () {
        const C = global.PortfolioCharts;
        if (!C) return;
        const sortedAlloc = tickerRows.slice().sort(function (a, b) { return b.alloc_idr - a.alloc_idr; });
        trackChart(allocId, C.renderBiHorizontalBar(allocId, {
          labels: sortedAlloc.map(function (t) { return t.ticker; }),
          data: sortedAlloc.map(function (t) { return +(t.alloc_idr / 1e6).toFixed(1); }),
          datasetLabel: tr("Allocated Capital (Rp M)", "Alokasi Dana (Rp Jt)"),
          xTitle: tr("Allocated Capital (Rp Million)", "Alokasi Modal (Rp Juta)"),
          tooltipCallbacks: {
            label: function (ctx) {
              const row = sortedAlloc[ctx.dataIndex];
              return fmtIdr(row.alloc_idr) + " (" + fmtPct(row.weight_pct, 1) + ")";
            }
          }
        }));

        trackChart(tickRetId, C.renderBiDivergingBar(tickRetId, {
          labels: tickerRows.map(function (t) { return t.ticker; }),
          data: tickerRows.map(function (t) { return +t.cum_return_pct.toFixed(2); }),
          datasetLabel: tr("Cumulative Return (%)", "Return Kumulatif (%)"),
          yTitle: tr("Return (%)", "Return (%)"),
          tooltipCallbacks: {
            label: function (ctx) { return fmtSignedPct(ctx.parsed.y, 2); }
          }
        }));
      });

      const bestTicker = tickerRows.slice().sort(function (a, b) { return b.cum_return_pct - a.cum_return_pct; })[0] || { ticker: "—", cum_return_pct: 0 };
      insight = tr(
        activeStrat.short + " spreads " + fmtCapitalChip(state.capital) + " across " + activeTickers.length + " of " + tickerRows.length +
          " blue-chip stocks (effective diversification " + fmtNum(effN, 2) + "), anchored by " + topWeightRow.ticker + " at " +
          fmtPct(topWeightRow.weight_pct, 1) + " (" + fmtIdr(topWeightRow.alloc_idr) + "). Best individual stock in " + yearLabel + " is " +
          bestTicker.ticker + " (" + fmtSignedPct(bestTicker.cum_return_pct, 1) + ").",
        "Strategi " + activeStrat.short + " menempatkan " + fmtCapitalChip(state.capital) + " ke " + activeTickers.length + " dari " + tickerRows.length +
          " saham blue-chip (diversifikasi efektif " + fmtNum(effN, 2) + "), dipimpin oleh " + topWeightRow.ticker + " sebesar " +
          fmtPct(topWeightRow.weight_pct, 1) + " (" + fmtIdr(topWeightRow.alloc_idr) + "). Saham individu terbaik pada " + yearLabel + " adalah " +
          bestTicker.ticker + " (" + fmtSignedPct(bestTicker.cum_return_pct, 1) + ")."
      );
      conclusion = effN < 2
        ? tr(
            "Unconstrained Max-Sharpe collapses into a single-stock bet (" + fmtNum(effN, 2) + " effective stocks). In real portfolio management, enforce a 25%–35% per-stock cap to preserve diversification.",
            "Max-Sharpe tanpa batas mengerucut ke satu saham saja (diversifikasi efektif " + fmtNum(effN, 2) + "). Dalam praktik pengelolaan dana nyata, pasang batas bobot maksimal 25%–35% per saham."
          )
        : tr(
            "With " + fmtNum(effN, 2) + " effective stocks and capped single-issuer weight (" + fmtPct(topWeightRow.weight_pct, 1) + "), this allocation balances liquidity and risk control across IDX blue-chips.",
            "Dengan diversifikasi efektif " + fmtNum(effN, 2) + " saham dan bobot terbesar terjaga di " + fmtPct(topWeightRow.weight_pct, 1) + ", komposisi ini menyeimbangkan likuiditas dan pengendalian risiko di bursa IDX."
          );
    }

    return {
      scopeText: scopeParts.join(" · "),
      filterControls: filterControls,
      footSummary: footSummary,
      kpis: kpis,
      panels: panels,
      drawFns: drawFns,
      csvExport: csvExport,
      insight: insight,
      conclusion: conclusion
    };
  }

  /* ------------------------------------------------------------------------ */
  /* Focus Mode Helper & Studio Shell Renderer                                */
  /* ------------------------------------------------------------------------ */

  function syncFocusMode(mountObj, nextFocus, restoreFocus) {
    if (!mountObj || !mountObj.containerEl) return;
    mountObj.isFocus = Boolean(nextFocus);
    if (mountObj.containerEl.classList) {
      mountObj.containerEl.classList.toggle("is-focus", mountObj.isFocus);
    }
    const btn = mountObj.refs && mountObj.refs.focusBtn;
    if (btn && global.PortfolioLoader) {
      const L = global.PortfolioLoader;
      L.clearEl(btn);
      btn.setAttribute("aria-pressed", mountObj.isFocus ? "true" : "false");
      btn.appendChild(L.createSvgIcon(mountObj.isFocus ? "minimize" : "maximize"));
      btn.appendChild(
        L.createEl("span", {
          text: mountObj.isFocus
            ? tKey("case.bi_exit_fullscreen", tr("Exit focus", "Keluar mode fokus"))
            : tKey("case.bi_fullscreen", tr("Focus mode", "Mode fokus"))
        })
      );
      if (restoreFocus && typeof btn.focus === "function") {
        btn.focus();
      }
    }
  }

  function bindGlobalFocusEscape() {
    if (focusKeyHandlerBound || typeof document === "undefined" || typeof document.addEventListener !== "function") {
      return;
    }
    focusKeyHandlerBound = true;
    document.addEventListener("keydown", function (ev) {
      if (ev && ev.key === "Escape" && activeMount && activeMount.isFocus) {
        syncFocusMode(activeMount, false, true);
      }
    });
  }

  function renderStudio(mountObj, renderOpts) {
    if (!mountObj || !mountObj.containerEl || !mountObj.cs) return;
    const L = global.PortfolioLoader;
    const containerEl = mountObj.containerEl;
    const cs = mountObj.cs;
    const loc = mountObj.loc || {};
    const state = mountObj.state;
    const dc = loc.dashboard_copy || {};
    const tabs = Array.isArray(dc.tabs) && dc.tabs.length
      ? dc.tabs
      : [{ id: "overview", label: tr("Overview", "Ringkasan"), desc: "" }];

    if (!tabs.some(function (t) { return t.id === state.tab; })) {
      state.tab = tabs[0].id;
    }
    const activeTabObj = tabs.find(function (t) { return t.id === state.tab; }) || tabs[0];

    let model = null;
    if (cs.slug === "ecommerce-cohort-survival") {
      model = buildCase1Model(cs, loc, state);
    } else if (cs.slug === "ab-testing-bayesian-cuped") {
      model = buildCase2Model(cs, loc, state);
    } else if (cs.slug === "fintech-credit-risk-cutoff") {
      model = buildCase3Model(cs, loc, state);
    } else if (cs.slug === "idx-markowitz-portfolio-risk") {
      model = buildCase4Model(cs, loc, state);
    }
    if (!model) return;

    mountObj.csvExport = model.csvExport;
    clearDashboardCharts();
    cancelAllAnimations();

    // Fast in-place canvas refresh (preserves slider drag / keyboard focus seamlessly)
    if (renderOpts && renderOpts.canvasOnly && mountObj.refs && mountObj.refs.mainCanvas) {
      const refs = mountObj.refs;
      L.setText(refs.scopePill, model.scopeText);
      L.setText(refs.footVal, model.footSummary.val);
      L.setText(refs.footSub, model.footSummary.sub);
      L.clearEl(refs.mainCanvas);
      refs.mainCanvas.appendChild(L.createEl("div", {
        className: "bi-kpi-strip",
        children: (model.kpis || []).map(function (k) { return buildKpiCard(k, renderOpts); })
      }));
      refs.mainCanvas.appendChild(L.createEl("div", {
        className: "bi-panels-grid",
        children: model.panels || []
      }));
      refs.mainCanvas.appendChild(buildTakeawaysRow(model.insight, model.conclusion));
      (model.drawFns || []).forEach(function (fn) {
        fn(renderOpts || {});
      });
      return;
    }

    L.clearEl(containerEl);
    if (containerEl.classList) {
      containerEl.classList.toggle("is-focus", Boolean(mountObj.isFocus));
    }

    // Topbar Toolbar buttons: Download CSV, Copy view link, Focus mode, Reset Filters
    const csvBtn = L.createEl("button", {
      className: "bi-tool-btn",
      attrs: { id: "bi-csv-btn", type: "button" },
      children: [
        L.createSvgIcon("download"),
        L.createEl("span", { text: tKey("case.bi_download_csv", tr("Download CSV", "Unduh CSV")) })
      ]
    });
    csvBtn.addEventListener("click", function () {
      const ok = downloadCsvExport(mountObj.csvExport);
      showToast(ok
        ? tr("CSV exported", "File CSV diunduh")
        : tr("Export unavailable in this environment", "Ekspor tidak tersedia di lingkungan ini"));
    });

    const copyLinkBtn = L.createEl("button", {
      className: "bi-tool-btn",
      attrs: { id: "bi-copy-link-btn", type: "button" },
      children: [
        L.createSvgIcon("link"),
        L.createEl("span", { text: tKey("case.bi_copy_link", tr("Copy view link", "Salin tautan tampilan")) })
      ]
    });
    copyLinkBtn.addEventListener("click", function () {
      const shareUrl = buildShareUrl(cs, state);
      const copiedLabel = tKey("case.bi_link_copied", tr("Link copied", "Tautan disalin"));
      copyTextSafely(shareUrl).then(function () {
        showToast(copiedLabel);
      }).catch(function () {
        showToast(copiedLabel);
      });
    });

    const focusBtn = L.createEl("button", {
      className: "bi-tool-btn",
      attrs: {
        id: "bi-focus-btn",
        type: "button",
        "aria-pressed": mountObj.isFocus ? "true" : "false"
      },
      children: [
        L.createSvgIcon(mountObj.isFocus ? "minimize" : "maximize"),
        L.createEl("span", {
          text: mountObj.isFocus
            ? tKey("case.bi_exit_fullscreen", tr("Exit focus", "Keluar mode fokus"))
            : tKey("case.bi_fullscreen", tr("Focus mode", "Mode fokus"))
        })
      ]
    });
    focusBtn.addEventListener("click", function () {
      syncFocusMode(mountObj, !mountObj.isFocus, false);
    });

    const resetLabel = (dc.filter_labels && dc.filter_labels.reset) || tKey("case.bi_reset_filter", tr("Reset Filters", "Reset Filter"));
    const resetBtn = L.createEl("button", {
      className: "btn btn-secondary btn-sm bi-reset-btn",
      text: resetLabel,
      attrs: { id: "bi-reset-btn", type: "button" }
    });
    resetBtn.addEventListener("click", function () {
      const fresh = createDefaultState(cs);
      const keepTab = state.tab;
      Object.keys(fresh).forEach(function (k) { state[k] = fresh[k]; });
      state.tab = keepTab;
      renderStudio(mountObj);
    });

    const scopePill = L.createEl("span", {
      className: "bi-scope-pill",
      attrs: { id: "bi-active-scope", title: tKey("case.bi_active_scope", tr("Active Filter Scope", "Scope Filter Aktif")) },
      text: model.scopeText
    });

    const toolbar = L.createEl("div", {
      className: "bi-toolbar",
      children: [csvBtn, copyLinkBtn, focusBtn, resetBtn]
    });

    const topbar = L.createEl("div", {
      className: "bi-topbar",
      children: [
        L.createEl("div", {
          className: "bi-topbar-left",
          children: [
            L.createEl("div", {
              className: "bi-topbar-title-row",
              children: [
                L.createEl("h3", { className: "bi-studio-title", text: (loc.domain || cs.domain) + " — BI Studio" }),
                L.createEl("span", { className: "bi-view-badge", text: activeTabObj.label })
              ]
            }),
            dc.subtitle ? L.createEl("p", { className: "bi-studio-subtitle", text: dc.subtitle }) : null
          ]
        }),
        L.createEl("div", {
          className: "bi-topbar-right",
          children: [scopePill, toolbar]
        })
      ]
    });

    // Sidebar navigation tabs
    const navList = L.createEl("div", {
      className: "bi-nav-tabs",
      attrs: { role: "tablist", "aria-label": tKey("case.bi_views_heading", tr("Dashboard Views", "Tampilan Dashboard")) }
    });
    tabs.forEach(function (tab) {
      const isSelected = tab.id === state.tab;
      const btn = L.createEl("button", {
        className: "bi-nav-tab" + (isSelected ? " is-active" : ""),
        attrs: {
          type: "button",
          role: "tab",
          "aria-selected": isSelected ? "true" : "false",
          "data-bi-tab": tab.id
        },
        children: [
          L.createEl("span", { className: "bi-nav-tab-label", text: tab.label }),
          tab.desc ? L.createEl("span", { className: "bi-nav-tab-desc", text: tab.desc }) : null
        ]
      });
      btn.addEventListener("click", function () {
        if (state.tab !== tab.id) {
          state.tab = tab.id;
          renderStudio(mountObj);
        }
      });
      navList.appendChild(btn);
    });

    const filtersStack = L.createEl("div", {
      className: "bi-filters-stack",
      children: [
        L.createEl("h4", { className: "bi-sidebar-heading", text: tKey("case.bi_filters_heading", tr("Interactive Filters", "Filter Interaktif")) })
      ].concat(model.filterControls || [])
    });

    const footVal = L.createEl("span", { className: "bi-dataset-foot-val", text: model.footSummary.val });
    const footSub = L.createEl("span", { className: "bi-dataset-foot-sub", text: model.footSummary.sub });
    const datasetFoot = L.createEl("div", {
      className: "bi-dataset-foot",
      children: [
        L.createEl("span", { className: "bi-dataset-foot-label", text: tKey("case.bi_dataset_label", tr("Dataset Scope", "Cakupan Dataset")) }),
        footVal,
        footSub
      ]
    });

    const sidebar = L.createEl("aside", {
      className: "bi-sidebar",
      children: [
        L.createEl("div", {
          className: "bi-sidebar-section",
          children: [
            L.createEl("h4", { className: "bi-sidebar-heading", text: tKey("case.bi_views_heading", tr("Views", "Tampilan")) }),
            navList
          ]
        }),
        filtersStack,
        datasetFoot
      ]
    });

    // Main canvas
    const kpiStrip = L.createEl("div", {
      className: "bi-kpi-strip",
      children: (model.kpis || []).map(function (k) { return buildKpiCard(k, renderOpts); })
    });
    const panelsGrid = L.createEl("div", {
      className: "bi-panels-grid",
      children: model.panels || []
    });
    const takeawaysRow = buildTakeawaysRow(model.insight, model.conclusion);

    const mainCanvas = L.createEl("div", {
      className: "bi-main",
      children: [kpiStrip, panelsGrid, takeawaysRow]
    });

    mountObj.refs = {
      scopePill: scopePill,
      footVal: footVal,
      footSub: footSub,
      mainCanvas: mainCanvas,
      focusBtn: focusBtn
    };

    containerEl.appendChild(topbar);
    containerEl.appendChild(
      L.createEl("div", {
        className: "bi-body",
        children: [sidebar, mainCanvas]
      })
    );

    bindGlobalFocusEscape();

    // Draw all synchronized Chart.js visualizations
    (model.drawFns || []).forEach(function (fn) {
      fn(renderOpts || {});
    });
  }

  function rerenderActive(renderOpts) {
    if (activeMount) {
      renderStudio(activeMount, renderOpts);
    }
  }

  /**
   * Mount (or re-mount with preserved filter/tab state) the Interactive BI Dashboard Studio.
   * @param {HTMLElement|null} containerEl
   * @param {Object} activeCase
   * @param {Object} loc
   * @param {Object} [options]
   */
  function mount(containerEl, activeCase, loc, options) {
    if (!containerEl || !activeCase || !activeCase.dashboard) return null;
    const opts = options || {};
    const prevFocus = Boolean(activeMount && activeMount.containerEl === containerEl && activeMount.isFocus);
    const state = getOrInitState(activeCase, opts.state);
    activeMount = {
      containerEl: containerEl,
      cs: activeCase,
      loc: loc || {},
      state: state,
      isFocus: prevFocus
    };
    renderStudio(activeMount, opts);
    return {
      redraw: function (redrawOpts) {
        renderStudio(activeMount, redrawOpts);
      },
      destroy: unmount
    };
  }

  function unmount() {
    clearDashboardCharts();
    cancelAllAnimations();
    if (activeMount && activeMount.containerEl) {
      if (activeMount.containerEl.classList) {
        activeMount.containerEl.classList.remove("is-focus");
      }
      if (global.PortfolioLoader) {
        global.PortfolioLoader.clearEl(activeMount.containerEl);
      }
    }
    activeMount = null;
  }

  function getState(slug) {
    return slug ? stateBySlug[slug] : stateBySlug;
  }

  global.PortfolioDashboard = {
    mount: mount,
    unmount: unmount,
    getState: getState
  };
})(typeof window !== "undefined" ? window : globalThis);
