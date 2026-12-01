/* Visual Infographic Summary renderer for case-study.html (zero CDN, offline-safe, 100% live data). */

(function (global) {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  let lastMountEl = null;

  /* ------------------------------------------------------------------------ */
  /* Formatting & Safe DOM Helpers                                            */
  /* ------------------------------------------------------------------------ */

  function resolveLang(lang) {
    if (lang === "id" || lang === "en") return lang;
    if (global.PortfolioI18n && typeof global.PortfolioI18n.getActiveLang === "function") {
      return global.PortfolioI18n.getActiveLang();
    }
    return "en";
  }

  function fmtNum(val, decimals, lang) {
    const num = Number(val);
    if (!Number.isFinite(num)) return "\u2014";
    if (global.PortfolioI18n && typeof global.PortfolioI18n.formatNumber === "function") {
      return global.PortfolioI18n.formatNumber(num, decimals, lang);
    }
    const d = typeof decimals === "number" ? decimals : 0;
    return num.toFixed(d);
  }

  function fmtIdr(val, lang) {
    const num = Number(val);
    if (!Number.isFinite(num)) return "\u2014";
    if (global.PortfolioI18n && typeof global.PortfolioI18n.formatIdrCompact === "function") {
      return global.PortfolioI18n.formatIdrCompact(num, lang);
    }
    return "Rp " + fmtNum(Math.round(num), 0, lang);
  }

  function fmtPct(val, decimals, lang) {
    const num = Number(val);
    if (!Number.isFinite(num)) return "\u2014";
    if (global.PortfolioI18n && typeof global.PortfolioI18n.formatPct === "function") {
      return global.PortfolioI18n.formatPct(num, decimals, lang);
    }
    const d = typeof decimals === "number" ? decimals : 2;
    return num.toFixed(d) + "%";
  }

  function fmtSignedPp(val, decimals, lang) {
    const num = Number(val);
    if (!Number.isFinite(num)) return "\u2014";
    const sign = num > 0 ? "+" : "";
    return sign + fmtNum(num, decimals, lang) + " pp";
  }

  function fmtSignedNum(val, decimals, lang) {
    const num = Number(val);
    if (!Number.isFinite(num)) return "\u2014";
    const sign = num > 0 ? "+" : "";
    return sign + fmtNum(num, decimals, lang);
  }

  function fmtSignedIdr(val, lang) {
    const num = Number(val);
    if (!Number.isFinite(num)) return "\u2014";
    const sign = num > 0 ? "+" : "";
    return sign + fmtIdr(num, lang);
  }

  function fillTemplate(template, vars) {
    if (typeof template !== "string") return "";
    if (!vars || typeof vars !== "object") return template;
    return template.replace(/\{(\w+)\}/g, function (whole, key) {
      return Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : whole;
    });
  }

  function tUi(key, lang, fallback) {
    if (global.PortfolioI18n && typeof global.PortfolioI18n.t === "function") {
      const val = global.PortfolioI18n.t(key, lang);
      if (val && val !== key) return val;
    }
    return fallback;
  }

  function localizeText(text, lang) {
    if (global.PortfolioI18n && typeof global.PortfolioI18n.localizeMetricText === "function") {
      return global.PortfolioI18n.localizeMetricText(String(text || ""), lang);
    }
    return String(text || "");
  }

  function sumBy(arr, key) {
    return (Array.isArray(arr) ? arr : []).reduce(function (acc, item) {
      const v = Number(item && item[key]);
      return acc + (Number.isFinite(v) ? v : 0);
    }, 0);
  }

  function svgEl(tag, attrs, children) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (attrs[k] !== undefined && attrs[k] !== null) {
          node.setAttribute(k, String(attrs[k]));
        }
      });
    }
    if (Array.isArray(children)) {
      children.forEach(function (ch) {
        if (ch) node.appendChild(ch);
      });
    }
    return node;
  }

  /* ------------------------------------------------------------------------ */
  /* Minimalist Inline SVG Concept Mini-Diagrams (Zero Emojis, Theme-Aware)   */
  /* ------------------------------------------------------------------------ */

  function createConceptDiagram(diagramId) {
    const strokeMain = "var(--ig-diagram-stroke)";
    const strokeMuted = "var(--ig-diagram-muted)";
    const strokeAlert = "var(--ig-waffle-alert)";
    const softFill = "var(--accent-soft)";

    const baseAttrs = {
      viewBox: "0 0 180 56",
      width: "180",
      height: "56",
      fill: "none",
      "aria-hidden": "true"
    };

    if (diagramId === "c1-cohort") {
      const rects = [];
      const rowLens = [5, 4, 3];
      const opacities = [
        [0.95, 0.72, 0.52, 0.36, 0.22],
        [0.95, 0.68, 0.48, 0.30],
        [0.95, 0.62, 0.40]
      ];
      rowLens.forEach(function (len, r) {
        for (let c = 0; c < len; c += 1) {
          rects.push(
            svgEl("rect", {
              x: 24 + c * 27,
              y: 8 + r * 14,
              width: 22,
              height: 10,
              rx: 2,
              fill: strokeMain,
              "fill-opacity": opacities[r][c]
            })
          );
        }
      });
      return svgEl("svg", baseAttrs, rects);
    }

    if (diagramId === "c1-survival") {
      return svgEl("svg", baseAttrs, [
        svgEl("path", { d: "M16 48H166M16 8V48", stroke: strokeMuted, "stroke-width": "1.4", "stroke-linecap": "round" }),
        svgEl("path", {
          d: "M16 12H46V16H78V20H112V24H142V26H160",
          stroke: strokeMain,
          "stroke-width": "2.2",
          "stroke-linecap": "round",
          "stroke-linejoin": "round"
        }),
        svgEl("path", {
          d: "M16 12H42V26H74V36H108V41H140V44H160",
          stroke: strokeMuted,
          "stroke-width": "1.8",
          "stroke-dasharray": "4 3",
          "stroke-linecap": "round",
          "stroke-linejoin": "round"
        }),
        svgEl("path", { d: "M112 20V28M142 22V30", stroke: strokeMain, "stroke-width": "1.6", "stroke-linecap": "round" })
      ]);
    }

    if (diagramId === "c1-ltvcac") {
      return svgEl("svg", baseAttrs, [
        svgEl("line", { x1: "20", y1: "46", x2: "160", y2: "46", stroke: strokeMuted, "stroke-width": "1.4", "stroke-linecap": "round" }),
        svgEl("rect", { x: "38", y: "32", width: "32", height: "14", rx: "2", fill: strokeMuted, "fill-opacity": "0.35", stroke: strokeMuted, "stroke-width": "1.4" }),
        svgEl("rect", { x: "94", y: "10", width: "32", height: "36", rx: "2", fill: strokeMain, "fill-opacity": "0.22", stroke: strokeMain, "stroke-width": "1.8" }),
        svgEl("path", { d: "M76 28H88M84 24L88 28L84 32", stroke: strokeMain, "stroke-width": "1.6", "stroke-linecap": "round", "stroke-linejoin": "round" })
      ]);
    }

    if (diagramId === "c2-ab") {
      return svgEl("svg", baseAttrs, [
        svgEl("circle", { cx: "24", cy: "28", r: "6", fill: softFill, stroke: strokeMain, "stroke-width": "1.8" }),
        svgEl("path", { d: "M31 28H56L72 16H96M56 28L72 40H96", stroke: strokeMuted, "stroke-width": "1.6", "stroke-linecap": "round", "stroke-linejoin": "round" }),
        svgEl("rect", { x: "100", y: "10", width: "44", height: "12", rx: "3", fill: strokeMuted, "fill-opacity": "0.25", stroke: strokeMuted, "stroke-width": "1.4" }),
        svgEl("rect", { x: "100", y: "34", width: "60", height: "12", rx: "3", fill: strokeMain, "fill-opacity": "0.25", stroke: strokeMain, "stroke-width": "1.8" })
      ]);
    }

    if (diagramId === "c2-cuped") {
      return svgEl("svg", baseAttrs, [
        svgEl("line", { x1: "16", y1: "46", x2: "164", y2: "46", stroke: strokeMuted, "stroke-width": "1.4", "stroke-linecap": "round" }),
        svgEl("path", {
          d: "M22 46C42 46 58 24 90 24C122 24 138 46 158 46",
          stroke: strokeMuted,
          "stroke-width": "1.7",
          "stroke-dasharray": "4 3",
          "stroke-linecap": "round"
        }),
        svgEl("path", {
          d: "M52 46C68 46 76 10 90 10C104 10 112 46 128 46",
          fill: softFill,
          stroke: strokeMain,
          "stroke-width": "2.1",
          "stroke-linecap": "round"
        }),
        svgEl("line", { x1: "90", y1: "8", x2: "90", y2: "46", stroke: strokeMain, "stroke-width": "1.2", "stroke-dasharray": "2 2" })
      ]);
    }

    if (diagramId === "c2-bayes") {
      return svgEl("svg", baseAttrs, [
        svgEl("line", { x1: "16", y1: "46", x2: "164", y2: "46", stroke: strokeMuted, "stroke-width": "1.4", "stroke-linecap": "round" }),
        svgEl("path", {
          d: "M24 46C40 46 48 16 66 16C84 16 92 46 108 46",
          fill: strokeMuted,
          "fill-opacity": "0.14",
          stroke: strokeMuted,
          "stroke-width": "1.8",
          "stroke-linecap": "round"
        }),
        svgEl("path", {
          d: "M74 46C90 46 98 10 116 10C134 10 142 46 158 46",
          fill: strokeMain,
          "fill-opacity": "0.20",
          stroke: strokeMain,
          "stroke-width": "2.1",
          "stroke-linecap": "round"
        }),
        svgEl("circle", { cx: "116", cy: "10", r: "2.8", fill: strokeMain })
      ]);
    }

    if (diagramId === "c3-pd") {
      return svgEl("svg", baseAttrs, [
        svgEl("path", { d: "M18 46H162M18 10V46", stroke: strokeMuted, "stroke-width": "1.4", "stroke-linecap": "round" }),
        svgEl("path", {
          d: "M22 44C62 44 74 36 90 28C106 20 118 12 156 12",
          stroke: strokeMain,
          "stroke-width": "2.2",
          "stroke-linecap": "round"
        }),
        svgEl("circle", { cx: "54", cy: "41", r: "3", fill: strokeMain }),
        svgEl("circle", { cx: "90", cy: "28", r: "3", fill: strokeMain }),
        svgEl("circle", { cx: "130", cy: "14", r: "3", fill: strokeAlert })
      ]);
    }

    if (diagramId === "c3-woe") {
      return svgEl("svg", baseAttrs, [
        svgEl("line", { x1: "90", y1: "6", x2: "90", y2: "50", stroke: strokeMuted, "stroke-width": "1.5", "stroke-linecap": "round" }),
        svgEl("rect", { x: "90", y: "10", width: "48", height: "8", rx: "2", fill: strokeMain, "fill-opacity": "0.85" }),
        svgEl("rect", { x: "90", y: "22", width: "26", height: "8", rx: "2", fill: strokeMain, "fill-opacity": "0.45" }),
        svgEl("rect", { x: "56", y: "34", width: "34", height: "8", rx: "2", fill: strokeAlert, "fill-opacity": "0.55" }),
        svgEl("rect", { x: "32", y: "44", width: "58", height: "6", rx: "2", fill: strokeAlert, "fill-opacity": "0.85" })
      ]);
    }

    if (diagramId === "c3-cutoff") {
      return svgEl("svg", baseAttrs, [
        svgEl("path", { d: "M18 46H162M18 10V46", stroke: strokeMuted, "stroke-width": "1.4", "stroke-linecap": "round" }),
        svgEl("path", {
          d: "M22 44C46 22 72 12 102 12C126 12 144 26 158 40",
          stroke: strokeMain,
          "stroke-width": "2.2",
          "stroke-linecap": "round"
        }),
        svgEl("line", { x1: "102", y1: "8", x2: "102", y2: "46", stroke: strokeAlert, "stroke-width": "1.6", "stroke-dasharray": "3 3" }),
        svgEl("circle", { cx: "102", cy: "12", r: "3.4", fill: strokeMain })
      ]);
    }

    if (diagramId === "c4-diversify") {
      return svgEl("svg", baseAttrs, [
        svgEl("path", {
          d: "M16 28Q36 6 56 28T96 28T136 28T164 28",
          stroke: strokeMuted,
          "stroke-width": "1.5",
          "stroke-dasharray": "4 3",
          "stroke-linecap": "round"
        }),
        svgEl("path", {
          d: "M16 28Q36 50 56 28T96 28T136 28T164 28",
          stroke: strokeMuted,
          "stroke-width": "1.5",
          "stroke-linecap": "round"
        }),
        svgEl("path", {
          d: "M16 28Q36 22 56 28T96 28T136 28T164 28",
          stroke: strokeMain,
          "stroke-width": "2.4",
          "stroke-linecap": "round"
        })
      ]);
    }

    if (diagramId === "c4-var") {
      return svgEl("svg", baseAttrs, [
        svgEl("line", { x1: "16", y1: "46", x2: "164", y2: "46", stroke: strokeMuted, "stroke-width": "1.4", "stroke-linecap": "round" }),
        svgEl("path", {
          d: "M24 46C36 46 46 39 54 32V46Z",
          fill: strokeAlert,
          "fill-opacity": "0.35"
        }),
        svgEl("path", {
          d: "M24 46C46 46 66 10 96 10C126 10 142 46 160 46",
          stroke: strokeMain,
          "stroke-width": "2",
          "stroke-linecap": "round"
        }),
        svgEl("line", { x1: "54", y1: "14", x2: "54", y2: "46", stroke: strokeAlert, "stroke-width": "1.8", "stroke-dasharray": "3 2" }),
        svgEl("circle", { cx: "40", cy: "42", r: "2.6", fill: strokeAlert })
      ]);
    }

    // c4-sharpe (default fallback too)
    return svgEl("svg", baseAttrs, [
      svgEl("path", { d: "M20 46H162M20 8V46", stroke: strokeMuted, "stroke-width": "1.4", "stroke-linecap": "round" }),
      svgEl("path", {
        d: "M58 42C52 30 76 16 146 12",
        stroke: strokeMuted,
        "stroke-width": "1.8",
        "stroke-linecap": "round"
      }),
      svgEl("line", { x1: "20", y1: "36", x2: "138", y2: "10", stroke: strokeMain, "stroke-width": "2", "stroke-linecap": "round" }),
      svgEl("circle", { cx: "20", cy: "36", r: "2.5", fill: strokeMuted }),
      svgEl("circle", { cx: "98", cy: "19", r: "3.6", fill: strokeMain })
    ]);
  }

  /* ------------------------------------------------------------------------ */
  /* Live Data Extraction per Case Study (Zero Hardcoded Analytical Numbers)  */
  /* ------------------------------------------------------------------------ */

  function buildCase1Model(cs, copy, lang) {
    const db = cs.dashboard || {};
    const econ = (cs.tables && Array.isArray(cs.tables.channel_economics)) ? cs.tables.channel_economics : [];
    const rfm = (cs.tables && Array.isArray(cs.tables.rfm_summary)) ? cs.tables.rfm_summary : [];
    const funnel = Array.isArray(db.funnel_by_channel) ? db.funnel_by_channel : [];

    // 1. Hero stats
    let completedRev = sumBy(db.monthly_by_channel, "net_revenue_idr");
    if (!completedRev) completedRev = sumBy(db.fact_channel_quarter_cat, "net_revenue_idr");
    if (!completedRev && cs.charts && cs.charts.monthly_revenue && Array.isArray(cs.charts.monthly_revenue.net_revenue_idr)) {
      completedRev = cs.charts.monthly_revenue.net_revenue_idr.reduce(function (a, v) { return a + (Number(v) || 0); }, 0);
    }

    const refRow = econ.find(function (r) { return r.channel === "Referral"; }) || econ[0] || {};
    const psRow = econ.find(function (r) { return r.channel === "Paid Social"; }) || econ[econ.length - 1] || {};
    const refM6 = Number(refRow.m6_survival_pct) || 0;
    const psM6 = Number(psRow.m6_survival_pct) || 0;
    const m6Gap = refM6 - psM6;

    const rfmSorted = rfm.slice().sort(function (a, b) {
      return (Number(b.revenue_share_pct) || 0) - (Number(a.revenue_share_pct) || 0);
    });
    const top2RfmShare = rfmSorted.slice(0, 2).reduce(function (s, r) {
      return s + (Number(r.revenue_share_pct) || 0);
    }, 0);

    const heroValues = [
      { icon: "wallet", value: fmtIdr(completedRev, lang) },
      { icon: "trending-up", value: fmtSignedPp(m6Gap, 1, lang) },
      { icon: "pie", value: fmtPct(top2RfmShare, 1, lang) }
    ];

    // 2. Flow (4 steps from funnel_by_channel)
    const fCustomers = sumBy(funnel, "customers");
    const f1Plus = sumBy(funnel, "buyers_1plus");
    const f2Plus = sumBy(funnel, "buyers_2plus");
    const f3Plus = sumBy(funnel, "buyers_3plus");
    const baseCust = fCustomers > 0 ? fCustomers : 1;

    const flowValues = [
      { value: fmtNum(fCustomers, 0, lang), pct: 100 },
      { value: fmtNum(f1Plus, 0, lang) + " (" + fmtPct((f1Plus / baseCust) * 100, 0, lang) + ")", pct: (f1Plus / baseCust) * 100 },
      { value: fmtNum(f2Plus, 0, lang) + " (" + fmtPct((f2Plus / baseCust) * 100, 1, lang) + ")", pct: (f2Plus / baseCust) * 100 },
      { value: fmtNum(f3Plus, 0, lang) + " (" + fmtPct((f3Plus / baseCust) * 100, 1, lang) + ")", pct: (f3Plus / baseCust) * 100 }
    ];

    // 3. Waffle (2 x 10x10 = 100 cells)
    const refPctStr = fmtPct(refM6, 1, lang);
    const psPctStr = fmtPct(psM6, 1, lang);
    const waffleGroups = [
      {
        label: (copy.waffle_groups && copy.waffle_groups[0] && copy.waffle_groups[0].label) || refRow.channel || "Referral",
        stat: refPctStr,
        total: 100,
        filled: Math.round(refM6),
        cellClass: "is-on",
        is20: false,
        legend: fmtNum(Math.round(refM6), 0, lang) + " " + (copy.waffle_unit || "") + " (" + refPctStr + ")"
      },
      {
        label: (copy.waffle_groups && copy.waffle_groups[1] && copy.waffle_groups[1].label) || psRow.channel || "Paid Social",
        stat: psPctStr,
        total: 100,
        filled: Math.round(psM6),
        cellClass: "is-on",
        is20: false,
        legend: fmtNum(Math.round(psM6), 0, lang) + " " + (copy.waffle_unit || "") + " (" + psPctStr + ")"
      }
    ];

    // 4. Compare (channel LTV:CAC)
    const econSorted = econ.slice().sort(function (a, b) {
      return (Number(b.ltv_cac_ratio) || 0) - (Number(a.ltv_cac_ratio) || 0);
    });
    const maxRatio = econSorted.reduce(function (m, r) {
      return Math.max(m, Number(r.ltv_cac_ratio) || 0);
    }, 0) || 1;
    const bestChan = econSorted[0] || {};
    const compareRows = econSorted.map(function (row, idx) {
      const ratio = Number(row.ltv_cac_ratio) || 0;
      return {
        label: row.channel,
        valueText: fmtNum(ratio, 2, lang) + "x",
        pct: Math.max(4, (ratio / maxRatio) * 100),
        isBest: idx === 0
      };
    });

    return {
      heroValues: heroValues,
      flowValues: flowValues,
      waffleCaption: fillTemplate(copy.waffle_caption, { a: refPctStr, b: psPctStr }),
      waffleGroups: waffleGroups,
      compareCaption: fillTemplate(copy.compare_caption, {
        a: bestChan.channel || "",
        b: fmtNum(bestChan.ltv_cac_ratio || 0, 2, lang) + "x"
      }),
      compareRows: compareRows,
      conceptDiagrams: ["c1-cohort", "c1-survival", "c1-ltvcac"]
    };
  }

  function buildCase2Model(cs, copy, lang) {
    const db = cs.dashboard || {};
    const facts = Array.isArray(db.fact_device_tier_variant) ? db.fact_device_tier_variant : [];
    const guard = db.guardrails || {};
    const sm = (cs.tables && cs.tables.summary_metrics) || {};
    const cupedChart = (cs.charts && cs.charts.cuped_comparison) || {};

    let nCtrl = 0;
    let convCtrl = 0;
    let nTreat = 0;
    let convTreat = 0;
    facts.forEach(function (row) {
      const v = String(row.variant || "").toLowerCase();
      if (v === "control") {
        nCtrl += Number(row.n) || 0;
        convCtrl += Number(row.conversions) || 0;
      } else if (v === "treatment") {
        nTreat += Number(row.n) || 0;
        convTreat += Number(row.conversions) || 0;
      }
    });
    const totalSessions = nCtrl + nTreat;
    const crCtrl = nCtrl > 0 ? (convCtrl / nCtrl) * 100 : (Number(sm.cr_control_pct) || 0);
    const crTreat = nTreat > 0 ? (convTreat / nTreat) * 100 : (Number(sm.cr_treatment_pct) || 0);
    const liftPp = crTreat - crCtrl;

    const probB = Number(guard.prob_b_beats_a_pct);
    const varRed = Number(guard.cuped_variance_reduction_pct);

    const heroValues = [
      { icon: "shield-check", value: fmtPct(Number.isFinite(probB) ? probB : (Number(sm.bayesian_prob_b_beats_a) || 0) * 100, 2, lang) },
      { icon: "trending-up", value: fmtSignedPp(liftPp, 2, lang) },
      { icon: "gauge", value: "-" + fmtPct(Number.isFinite(varRed) ? varRed : (Number(sm.cuped_variance_reduction_pct) || 0), 1, lang) }
    ];

    const decisionRaw = sm.decision || (probB >= 95 && guard.srm_pass && guard.latency_pass ? "SHIP" : "HOLD");
    const decisionLoc = localizeText(decisionRaw, lang);
    const totalConv = convCtrl + convTreat;

    const flowValues = [
      { value: fmtNum(totalSessions, 0, lang), pct: 100 },
      {
        value: fmtNum(nCtrl, 0, lang) + " | " + fmtNum(nTreat, 0, lang),
        pct: totalSessions > 0 ? (Math.max(nCtrl, nTreat) / totalSessions) * 100 : 50
      },
      {
        value: fmtNum(convCtrl, 0, lang) + " | " + fmtNum(convTreat, 0, lang),
        pct: totalSessions > 0 ? Math.max(12, (totalConv / totalSessions) * 100) : 15
      },
      {
        value: decisionLoc,
        pct: Number.isFinite(probB) ? Math.max(20, Math.min(100, probB)) : 100
      }
    ];

    const crCtrlStr = fmtPct(crCtrl, 2, lang);
    const crTreatStr = fmtPct(crTreat, 2, lang);
    const waffleGroups = [
      {
        label: (copy.waffle_groups && copy.waffle_groups[0] && copy.waffle_groups[0].label) || "Control",
        stat: crCtrlStr,
        total: 100,
        filled: Math.round(crCtrl),
        cellClass: "is-on",
        is20: false,
        legend: fmtNum(Math.round(crCtrl), 0, lang) + " " + (copy.waffle_unit || "") + " (" + crCtrlStr + ")"
      },
      {
        label: (copy.waffle_groups && copy.waffle_groups[1] && copy.waffle_groups[1].label) || "Treatment",
        stat: crTreatStr,
        total: 100,
        filled: Math.round(crTreat),
        cellClass: "is-on",
        is20: false,
        legend: fmtNum(Math.round(crTreat), 0, lang) + " " + (copy.waffle_unit || "") + " (" + crTreatStr + ")"
      }
    ];

    const seArr = Array.isArray(cupedChart.se_idr) ? cupedChart.se_idr : [];
    const rawSe = Number.isFinite(Number(seArr[0])) ? Number(seArr[0]) : (Number(sm.raw_se_idr) || 0);
    const cupedSe = Number.isFinite(Number(seArr[1])) ? Number(seArr[1]) : (Number(sm.cuped_se_idr) || 0);
    const maxSe = Math.max(rawSe, cupedSe, 1);

    const compareRows = [
      {
        label: (copy.compare_items && copy.compare_items[0] && copy.compare_items[0].label) || "Without CUPED",
        valueText: fmtIdr(rawSe, lang),
        pct: Math.max(8, (rawSe / maxSe) * 100),
        isBest: rawSe < cupedSe
      },
      {
        label: (copy.compare_items && copy.compare_items[1] && copy.compare_items[1].label) || "With CUPED",
        valueText: fmtIdr(cupedSe, lang),
        pct: Math.max(8, (cupedSe / maxSe) * 100),
        isBest: cupedSe <= rawSe
      }
    ];

    return {
      heroValues: heroValues,
      flowValues: flowValues,
      waffleCaption: fillTemplate(copy.waffle_caption, { a: crCtrlStr, b: crTreatStr }),
      waffleGroups: waffleGroups,
      compareCaption: fillTemplate(copy.compare_caption, {
        a: fmtIdr(rawSe, lang),
        b: fmtIdr(cupedSe, lang)
      }),
      compareRows: compareRows,
      conceptDiagrams: ["c2-ab", "c2-cuped", "c2-bayes"]
    };
  }

  function buildCase3Model(cs, copy, lang) {
    const db = cs.dashboard || {};
    const ue = db.unit_economics || {};
    const cells = Array.isArray(db.holdout_cells) ? db.holdout_cells : [];
    const optCutoff = Number(ue.optimal_cutoff_pct);
    const approvedCells = cells.filter(function (c) {
      return Number(c.pd_max_pct) <= optCutoff;
    });

    // ROC-AUC from metadata, roc_curve, or first KPI numeric token
    let rocAuc = Number(cs.metadata && cs.metadata.roc_auc);
    if (!Number.isFinite(rocAuc) && cs.charts && cs.charts.roc_curve) {
      rocAuc = Number(cs.charts.roc_curve.auc);
    }
    if (!Number.isFinite(rocAuc) && Array.isArray(cs.kpis) && cs.kpis[0]) {
      const m = String(cs.kpis[0].value || "").match(/\d+(?:\.\d+)?/);
      if (m) rocAuc = Number(m[0]);
    }

    const totalApps = sumBy(cells, "loans");
    const allDefaults = sumBy(cells, "defaults");
    const approvedLoans = sumBy(approvedCells, "loans");
    const optDefaults = sumBy(approvedCells, "defaults");
    const repaidLoans = Math.max(0, approvedLoans - optDefaults);

    const approveAllExp = Number.isFinite(Number(ue.approve_all_expected_profit_idr))
      ? Number(ue.approve_all_expected_profit_idr)
      : sumBy(cells, "expected_profit_idr");
    const optExp = sumBy(approvedCells, "expected_profit_idr");
    const profitLift = optExp - approveAllExp;

    const heroValues = [
      { icon: "target", value: fmtNum(rocAuc, 3, lang) },
      { icon: "sliders", value: "\u2264 " + fmtPct(optCutoff, 1, lang) },
      { icon: "coins", value: fmtSignedIdr(profitLift, lang) }
    ];

    const baseApps = totalApps > 0 ? totalApps : 1;
    const flowValues = [
      { value: fmtNum(totalApps, 0, lang), pct: 100 },
      { value: fmtNum(approvedLoans, 0, lang) + " (" + fmtPct((approvedLoans / baseApps) * 100, 1, lang) + ")", pct: (approvedLoans / baseApps) * 100 },
      { value: fmtNum(repaidLoans, 0, lang) + " (" + fmtPct((repaidLoans / baseApps) * 100, 1, lang) + ")", pct: (repaidLoans / baseApps) * 100 },
      { value: fmtNum(optDefaults, 0, lang) + " (" + fmtPct((optDefaults / baseApps) * 100, 1, lang) + ")", pct: Math.max(8, (optDefaults / baseApps) * 100) }
    ];

    const allDrPct = totalApps > 0 ? (allDefaults / totalApps) * 100 : 0;
    const optDrPct = approvedLoans > 0 ? (optDefaults / approvedLoans) * 100 : 0;
    const allDrStr = fmtPct(allDrPct, 2, lang);
    const optDrStr = fmtPct(optDrPct, 2, lang);

    const waffleGroups = [
      {
        label: (copy.waffle_groups && copy.waffle_groups[0] && copy.waffle_groups[0].label) || "Approve all",
        stat: allDrStr,
        total: 100,
        filled: Math.round(allDrPct),
        cellClass: "is-alert",
        is20: false,
        legend: fmtNum(Math.round(allDrPct), 0, lang) + " " + (copy.waffle_unit || "") + " (" + allDrStr + ")"
      },
      {
        label: (copy.waffle_groups && copy.waffle_groups[1] && copy.waffle_groups[1].label) || "Optimal cutoff",
        stat: optDrStr,
        total: 100,
        filled: Math.round(optDrPct),
        cellClass: "is-alert",
        is20: false,
        legend: fmtNum(Math.round(optDrPct), 0, lang) + " " + (copy.waffle_unit || "") + " (" + optDrStr + ")"
      }
    ];

    const maxProfit = Math.max(approveAllExp, optExp, 1);
    const compareRows = [
      {
        label: (copy.compare_items && copy.compare_items[0] && copy.compare_items[0].label) || "Approve all",
        valueText: fmtIdr(approveAllExp, lang),
        pct: Math.max(8, (approveAllExp / maxProfit) * 100),
        isBest: approveAllExp > optExp
      },
      {
        label: (copy.compare_items && copy.compare_items[1] && copy.compare_items[1].label) || "Optimal cutoff",
        valueText: fmtIdr(optExp, lang),
        pct: Math.max(8, (optExp / maxProfit) * 100),
        isBest: optExp >= approveAllExp
      }
    ];

    return {
      heroValues: heroValues,
      flowValues: flowValues,
      waffleCaption: fillTemplate(copy.waffle_caption, { a: allDrStr, b: optDrStr }),
      waffleGroups: waffleGroups,
      compareCaption: fillTemplate(copy.compare_caption, {
        a: fmtIdr(approveAllExp, lang),
        b: fmtIdr(optExp, lang)
      }),
      compareRows: compareRows,
      conceptDiagrams: ["c3-pd", "c3-woe", "c3-cutoff"]
    };
  }

  function buildCase4Model(cs, copy, lang) {
    const db = cs.dashboard || {};
    const allYr = (db.yearly_strategy_metrics && db.yearly_strategy_metrics.all) || {};
    const minVar = allYr.min_variance || {};
    const maxSharpe = allYr.max_sharpe || {};
    const eqWt = allYr.equal_weight || {};
    const corr = db.correlation_matrix || {};
    const matrix = Array.isArray(corr.matrix) ? corr.matrix : [];
    const totals = db.total_records || {};

    // Mean of off-diagonal entries in correlation_matrix.matrix
    let offSum = 0;
    let offCount = 0;
    for (let i = 0; i < matrix.length; i += 1) {
      const row = Array.isArray(matrix[i]) ? matrix[i] : [];
      for (let j = 0; j < row.length; j += 1) {
        if (i !== j && Number.isFinite(Number(row[j]))) {
          offSum += Number(row[j]);
          offCount += 1;
        }
      }
    }
    const meanCorr = offCount > 0 ? offSum / offCount : 0;

    const heroValues = [
      { icon: "trending-up", value: fmtSignedNum(maxSharpe.sharpe_ratio, 3, lang) },
      { icon: "activity", value: fmtPct(minVar.ann_vol_pct, 2, lang) },
      { icon: "grid", value: fmtNum(meanCorr, 3, lang) }
    ];

    // Reference mandate for Case 4 infographic flow & 1-in-20 VaR illustration: Rp 1B
    const capitalPresets = Array.isArray(db.capital_presets_idr) ? db.capital_presets_idr : [];
    const targetCapital = capitalPresets.find(function (v) { return Number(v) === 1000000000; }) || 1000000000;
    const baseCapital = Number(cs.metadata && cs.metadata.reference_capital_idr) || 100000000;
    const tickerCount = Number(totals.tickers) || (Array.isArray(corr.tickers) ? corr.tickers.length : 0);
    const tradingDays = Number(totals.trading_days) || Number(cs.metadata && cs.metadata.trading_days) || 0;
    const mcPaths = Number(totals.mc_paths) || Number(cs.metadata && cs.metadata.mc_simulations) || 0;

    const flowValues = [
      { value: fmtIdr(targetCapital, lang), pct: 35 },
      { value: fmtNum(tickerCount, 0, lang), pct: 55 },
      { value: fmtNum(tradingDays, 0, lang), pct: 78 },
      { value: fmtNum(mcPaths, 0, lang), pct: 100 }
    ];

    // 1-in-20 months (5x4 = 20 cells) illustrating 1-month 95% VaR on Rp 1B from tables.portfolio_comparison
    const compTable = (cs.tables && Array.isArray(cs.tables.portfolio_comparison)) ? cs.tables.portfolio_comparison : [];
    const minVarComp = compTable.find(function (r) { return r.strategy === "Min-Variance"; }) || compTable[0] || {};
    const var95Pct = Number(minVarComp.var_95_1m_pct) || 0;
    const var95Idr = Number.isFinite(Number(minVarComp.var_95_1m_idr))
      ? Number(minVarComp.var_95_1m_idr) * (targetCapital / baseCapital)
      : targetCapital * (var95Pct / 100);
    const var95IdrStr = fmtIdr(var95Idr, lang);
    const var95PctStr = fmtPct(var95Pct, 2, lang);

    const waffleGroups = [
      {
        label: (copy.waffle_groups && copy.waffle_groups[0] && copy.waffle_groups[0].label) || "1 in 20 months",
        stat: var95IdrStr + " (" + var95PctStr + ")",
        total: 20,
        filled: 1,
        cellClass: "is-alert",
        is20: true,
        legend: (copy.waffle_unit || "") + " (" + var95IdrStr + " \u00b7 " + var95PctStr + ")"
      }
    ];

    // Compare (3 strategies: Min-Variance, Max-Sharpe, Equal-Weight Sharpe ratio)
    const stratList = [
      {
        label: (copy.compare_items && copy.compare_items[0] && copy.compare_items[0].label) || "Min-Variance",
        val: Number(minVar.sharpe_ratio)
      },
      {
        label: (copy.compare_items && copy.compare_items[1] && copy.compare_items[1].label) || "Max-Sharpe",
        val: Number(maxSharpe.sharpe_ratio)
      },
      {
        label: (copy.compare_items && copy.compare_items[2] && copy.compare_items[2].label) || "Equal-Weight",
        val: Number(eqWt.sharpe_ratio)
      }
    ];
    const numericVals = stratList.map(function (s) { return Number.isFinite(s.val) ? s.val : 0; });
    const minS = Math.min.apply(null, numericVals);
    const maxS = Math.max.apply(null, numericVals);
    const spanS = (maxS - minS) || 1;

    let bestStrat = stratList[0];
    stratList.forEach(function (s) {
      if ((Number.isFinite(s.val) ? s.val : -Infinity) > (Number.isFinite(bestStrat.val) ? bestStrat.val : -Infinity)) {
        bestStrat = s;
      }
    });

    const compareRows = stratList.map(function (s) {
      const v = Number.isFinite(s.val) ? s.val : 0;
      const barPct = minS < 0 ? 16 + ((v - minS) / spanS) * 84 : Math.max(8, (v / (maxS || 1)) * 100);
      return {
        label: s.label,
        valueText: fmtSignedNum(v, 3, lang),
        pct: barPct,
        isBest: s === bestStrat
      };
    });

    return {
      heroValues: heroValues,
      flowValues: flowValues,
      waffleCaption: fillTemplate(copy.waffle_caption, { a: var95IdrStr, b: var95PctStr }),
      waffleGroups: waffleGroups,
      compareCaption: fillTemplate(copy.compare_caption, { a: bestStrat.label }),
      compareRows: compareRows,
      conceptDiagrams: ["c4-diversify", "c4-var", "c4-sharpe"]
    };
  }

  /* ------------------------------------------------------------------------ */
  /* DOM Block Builders (Using Exact .ig-* Classes)                           */
  /* ------------------------------------------------------------------------ */

  function buildBlockHeader(title, subtitle) {
    const L = global.PortfolioLoader;
    return L.createEl("div", {
      className: "ig-block-head",
      children: [
        title ? L.createEl("h3", { text: title }) : null,
        subtitle ? L.createEl("p", { text: subtitle }) : null
      ]
    });
  }

  function buildHeroBlock(copy, heroValues) {
    const L = global.PortfolioLoader;
    const heroCopy = Array.isArray(copy.hero) ? copy.hero : [];
    const grid = L.createEl("div", {
      className: "ig-hero-grid",
      attrs: { role: "list", "aria-label": copy.title || "Key metrics" }
    });

    heroValues.forEach(function (hv, idx) {
      const hc = heroCopy[idx] || {};
      grid.appendChild(
        L.createEl("article", {
          className: "ig-hero-stat",
          attrs: { role: "listitem" },
          children: [
            L.createEl("div", {
              className: "ig-icon",
              attrs: { "aria-hidden": "true" },
              children: [L.createSvgIcon(hv.icon || "chart")]
            }),
            L.createEl("div", { className: "ig-hero-value", text: hv.value }),
            L.createEl("div", { className: "ig-hero-label", text: hc.label || "" }),
            hc.meaning ? L.createEl("p", { className: "ig-hero-meaning", text: hc.meaning }) : null
          ]
        })
      );
    });

    return L.createEl("div", {
      className: "ig-block",
      attrs: { role: "region", "aria-label": copy.title || "Headline numbers" },
      children: [
        buildBlockHeader(copy.title, copy.subtitle),
        grid
      ]
    });
  }

  function buildFlowBlock(copy, flowValues) {
    const L = global.PortfolioLoader;
    const stepCopy = Array.isArray(copy.flow_steps) ? copy.flow_steps : [];
    const flowEl = L.createEl("div", {
      className: "ig-flow",
      attrs: { role: "list", "aria-label": copy.flow_title || "Data flow" }
    });

    flowValues.forEach(function (fv, idx) {
      const sc = stepCopy[idx] || {};
      const widthPct = Math.max(8, Math.min(100, Number(fv.pct) || 0));
      const bar = L.createEl("div", {
        className: "ig-flow-bar",
        attrs: { "aria-hidden": "true" }
      });
      bar.style.width = widthPct.toFixed(1) + "%";

      flowEl.appendChild(
        L.createEl("div", {
          className: "ig-flow-step",
          attrs: { role: "listitem" },
          children: [
            bar,
            L.createEl("div", { className: "ig-flow-value", text: fv.value }),
            L.createEl("div", { className: "ig-flow-label", text: sc.label || "" }),
            sc.note ? L.createEl("p", { className: "ig-flow-note", text: sc.note }) : null
          ]
        })
      );

      if (idx < flowValues.length - 1) {
        flowEl.appendChild(
          L.createEl("div", {
            className: "ig-flow-arrow",
            attrs: { "aria-hidden": "true" },
            children: [L.createSvgIcon("arrow-right")]
          })
        );
      }
    });

    return L.createEl("div", {
      className: "ig-block",
      attrs: { role: "region", "aria-label": copy.flow_title || "Process flow" },
      children: [
        buildBlockHeader(copy.flow_title, ""),
        flowEl
      ]
    });
  }

  function buildWaffleBlock(copy, waffleCaption, waffleGroups) {
    const L = global.PortfolioLoader;
    const wrap = L.createEl("div", { className: "ig-waffle-wrap" });

    waffleGroups.forEach(function (grp) {
      const total = Math.max(1, Number(grp.total) || 100);
      const filled = Math.max(0, Math.min(total, Number(grp.filled) || 0));
      const activeCls = grp.cellClass || "is-on";

      const grid = L.createEl("div", {
        className: "ig-waffle" + (grp.is20 ? " is-20" : ""),
        attrs: {
          role: "img",
          "aria-label": grp.label + ": " + grp.stat + " (" + grp.legend + ")"
        }
      });

      for (let i = 0; i < total; i += 1) {
        const isLit = i < filled;
        grid.appendChild(
          L.createEl("span", {
            className: "ig-waffle-cell" + (isLit ? " " + activeCls : ""),
            attrs: { "aria-hidden": "true" }
          })
        );
      }

      const legend = L.createEl("div", {
        className: "ig-waffle-legend",
        children: [
          L.createEl("span", {
            children: [
              L.createEl("span", {
                className: "ig-waffle-swatch " + activeCls,
                attrs: { "aria-hidden": "true" }
              }),
              document.createTextNode(grp.legend)
            ]
          })
        ]
      });

      wrap.appendChild(
        L.createEl("div", {
          className: "ig-waffle-group",
          children: [
            L.createEl("div", {
              className: "ig-waffle-group-head",
              children: [
                L.createEl("span", { className: "ig-waffle-group-label", text: grp.label }),
                L.createEl("span", { className: "ig-waffle-group-stat", text: grp.stat })
              ]
            }),
            grid,
            legend
          ]
        })
      );
    });

    return L.createEl("div", {
      className: "ig-block",
      attrs: { role: "region", "aria-label": copy.waffle_title || "Proportion comparison" },
      children: [
        buildBlockHeader(copy.waffle_title, waffleCaption),
        wrap
      ]
    });
  }

  function buildCompareBlock(copy, compareCaption, compareRows) {
    const L = global.PortfolioLoader;
    const list = L.createEl("div", {
      className: "ig-compare",
      attrs: { role: "list", "aria-label": copy.compare_title || "Comparison bars" }
    });

    compareRows.forEach(function (row) {
      const widthPct = Math.max(4, Math.min(100, Number(row.pct) || 0));
      const bar = L.createEl("div", {
        className: "ig-compare-bar" + (row.isBest ? " is-best" : ""),
        attrs: { "aria-hidden": "true" }
      });
      bar.style.width = widthPct.toFixed(1) + "%";

      list.appendChild(
        L.createEl("div", {
          className: "ig-compare-row",
          attrs: { role: "listitem", "aria-label": row.label + ": " + row.valueText },
          children: [
            L.createEl("span", { className: "ig-compare-label", text: row.label }),
            L.createEl("div", { className: "ig-compare-track", children: [bar] }),
            L.createEl("span", { className: "ig-compare-val", text: row.valueText })
          ]
        })
      );
    });

    return L.createEl("div", {
      className: "ig-block",
      attrs: { role: "region", "aria-label": copy.compare_title || "Comparison" },
      children: [
        buildBlockHeader(copy.compare_title, compareCaption),
        list
      ]
    });
  }

  function buildConceptsBlock(copy, conceptDiagrams, lang) {
    const L = global.PortfolioLoader;
    const concepts = Array.isArray(copy.concepts) ? copy.concepts : [];
    const heading = lang === "id" ? "Konsep Inti dalam Bahasa Sehari-hari" : "Core Concepts in Plain Language";
    const grid = L.createEl("div", {
      className: "ig-concepts-grid",
      attrs: { role: "list", "aria-label": heading }
    });

    concepts.forEach(function (item, idx) {
      const diagramId = conceptDiagrams[idx] || "c1-cohort";
      grid.appendChild(
        L.createEl("article", {
          className: "ig-concept-card",
          attrs: { role: "listitem" },
          children: [
            L.createEl("div", {
              className: "ig-concept-diagram",
              attrs: { role: "img", "aria-label": item.term || "" },
              children: [createConceptDiagram(diagramId)]
            }),
            L.createEl("h4", { className: "ig-concept-term", text: item.term || "" }),
            item.analogy ? L.createEl("p", { className: "ig-concept-analogy", text: item.analogy }) : null,
            item.one_liner ? L.createEl("p", { className: "ig-concept-line", text: item.one_liner }) : null
          ]
        })
      );
    });

    return L.createEl("div", {
      className: "ig-block",
      attrs: { role: "region", "aria-label": heading },
      children: [
        buildBlockHeader(heading, ""),
        grid
      ]
    });
  }

  function buildTakeawayBar(copy, lang) {
    const L = global.PortfolioLoader;
    const ctaText = tUi(
      "case.ig_explore_cta",
      lang,
      tUi("case.jump_dashboard_cta", lang, lang === "id" ? "Eksplorasi Dashboard BI" : "Explore BI Dashboard")
    );
    const label = lang === "id" ? "Ringkasan Utama" : "Key Takeaway";

    return L.createEl("div", {
      className: "ig-takeaway",
      attrs: { role: "region", "aria-label": label },
      children: [
        L.createEl("p", { text: copy.takeaway || "" }),
        L.createEl("a", {
          className: "btn btn-primary btn-sm",
          attrs: { href: "#sec-dashboard" },
          children: [
            L.createEl("span", { text: ctaText }),
            L.createSvgIcon("arrow-right")
          ]
        })
      ]
    });
  }

  /* ------------------------------------------------------------------------ */
  /* Public API                                                               */
  /* ------------------------------------------------------------------------ */

  function destroy() {
    const L = global.PortfolioLoader;
    if (lastMountEl && L && typeof L.clearEl === "function") {
      L.clearEl(lastMountEl);
    } else if (lastMountEl) {
      while (lastMountEl.firstChild) {
        lastMountEl.removeChild(lastMountEl.firstChild);
      }
    }
    lastMountEl = null;
  }

  /**
   * Render the visual infographic summary for the active case study.
   * @param {HTMLElement|null} mountEl
   * @param {Object} cs
   * @param {Object} loc
   * @param {"en"|"id"} [lang]
   */
  function render(mountEl, cs, loc, lang) {
    const L = global.PortfolioLoader;
    if (!mountEl || !L || !cs) return;
    const copy = loc && loc.infographic_copy;
    L.clearEl(mountEl);
    lastMountEl = mountEl;
    if (!copy || typeof copy !== "object") return;

    const activeLang = resolveLang(lang);
    let model = null;
    if (cs.slug === "ecommerce-cohort-survival") {
      model = buildCase1Model(cs, copy, activeLang);
    } else if (cs.slug === "ab-testing-bayesian-cuped") {
      model = buildCase2Model(cs, copy, activeLang);
    } else if (cs.slug === "fintech-credit-risk-cutoff") {
      model = buildCase3Model(cs, copy, activeLang);
    } else if (cs.slug === "idx-markowitz-portfolio-risk") {
      model = buildCase4Model(cs, copy, activeLang);
    }
    if (!model) return;

    mountEl.appendChild(buildHeroBlock(copy, model.heroValues));
    mountEl.appendChild(buildFlowBlock(copy, model.flowValues));
    mountEl.appendChild(buildWaffleBlock(copy, model.waffleCaption, model.waffleGroups));
    mountEl.appendChild(buildCompareBlock(copy, model.compareCaption, model.compareRows));
    mountEl.appendChild(buildConceptsBlock(copy, model.conceptDiagrams, activeLang));
    mountEl.appendChild(buildTakeawayBar(copy, activeLang));
  }

  global.PortfolioInfographic = {
    render: render,
    destroy: destroy
  };
})(typeof window !== "undefined" ? window : globalThis);
