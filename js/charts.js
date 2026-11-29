/* Theme-aware, bilingual, accessible Chart.js registry and visualizations for index.html and case-study.html. */

(function (global) {
  "use strict";

  const chartInstances = new Map();

  const CHART_STRINGS = {
    en: {
      "chart.survival_pct": "Survival %",
      "chart.survival_prob_pct": "Survival Probability (%)",
      "chart.months_since_acq": "Months Since Acquisition",
      "chart.ci_upper": "95% CI Upper",
      "chart.ci_lower": "95% CI Lower",
      "chart.customer_share_pct": "Customer Share (%)",
      "chart.revenue_share_pct": "Revenue Share (%)",
      "chart.rfm_segment": "RFM Behavioral Segment",
      "chart.share_pct": "Share (%)",
      "chart.avg_hist_spend": "Avg Historical Spend: ",
      "chart.net_revenue_m": "Net Revenue (Rp M)",
      "chart.completed_orders": "Completed Orders",
      "chart.order_month": "Order Month",
      "chart.orders": "Orders",
      "chart.control": "Control",
      "chart.treatment": "Treatment",
      "chart.posterior_pdf": "Posterior PDF",
      "chart.control_posterior": "Control Posterior Beta",
      "chart.treatment_posterior": "Treatment Posterior Beta",
      "chart.conversion_rate_pct": "Conversion Rate (%)",
      "chart.posterior_density": "Posterior Density",
      "chart.power_raw": "Raw Statistical Power (%)",
      "chart.power_cuped": "CUPED Statistical Power (%)",
      "chart.target_power_80": "80% Target Power",
      "chart.sample_size_arm": "Sample Size per Arm (n)",
      "chart.power_pct": "Power (%)",
      "chart.mde80_raw": "MDE80 Raw: ",
      "chart.rpu_lift_idr": "RPU Lift (IDR)",
      "chart.std_error_idr": "Standard Error (IDR)",
      "chart.ci_half_idr": "95% CI Half-Width (IDR)",
      "chart.estimator": "Estimator",
      "chart.idr_per_session": "IDR per Session",
      "chart.control_cr_pct": "Control CR (%)",
      "chart.treatment_cr_pct": "Treatment CR (%)",
      "chart.abs_lift": "Absolute Lift: +",
      "chart.device_tier": "Device Tier",
      "chart.expected_profit_m": "Expected Profit (Rp M)",
      "chart.realized_profit_m": "Realized Profit (Rp M)",
      "chart.profit_m": "Profit (Rp M)",
      "chart.approve_all_base": "Approve-All Baseline",
      "chart.pd_cutoff_axis": "Approval PD Cutoff (%)",
      "chart.holdout_profit_axis": "Holdout Profit (Rp Million)",
      "chart.approval_rate": "Approval Rate",
      "chart.expected_npl": "Expected NPL",
      "chart.realized_npl": "Realized NPL",
      "chart.scorecard_roc": "Scorecard ROC",
      "chart.random_classifier": "Random Classifier (AUC=0.500)",
      "chart.fpr_axis": "False Positive Rate (FPR)",
      "chart.tpr_axis": "True Positive Rate (TPR)",
      "chart.iv_label": "Information Value (IV)",
      "chart.iv_axis": "Information Value (Train-Only)",
      "chart.predictor_axis": "Scorecard Predictor",
      "chart.frontier": "Frontier",
      "chart.efficient_frontier": "Efficient Frontier",
      "chart.pts": "pts",
      "chart.idx_tickers": "IDX Tickers",
      "chart.idx_constituents": "IDX Constituents",
      "chart.min_var": "Min-Var",
      "chart.min_variance": "Min-Variance",
      "chart.max_sharpe": "Max-Sharpe",
      "chart.equal_weight": "Equal-Weight",
      "chart.vol_pct_short": "Volatility %",
      "chart.ret_pct_short": "Return %",
      "chart.ann_vol_axis": "Annualized Volatility (%)",
      "chart.ann_ret_axis": "Annualized Expected Return (%)",
      "chart.idx_ticker_axis": "IDX Ticker",
      "chart.weight_axis": "Portfolio Weight (%)",
      "chart.ewma_vol_suffix": "EWMA Vol (%)",
      "chart.trading_date": "Trading Date",
      "chart.ewma_axis": "Annualized EWMA Volatility (%)",
      "chart.drawdown_suffix": "Drawdown (%)",
      "chart.drawdown_axis": "Underwater Drawdown (%)",
      "chart.vol_short": "Vol",
      "chart.ret_short": "Ret"
    },
    id: {
      "chart.survival_pct": "Survival %",
      "chart.survival_prob_pct": "Probabilitas Survival (%)",
      "chart.months_since_acq": "Bulan Sejak Akuisisi",
      "chart.ci_upper": "Batas Atas CI 95%",
      "chart.ci_lower": "Batas Bawah CI 95%",
      "chart.customer_share_pct": "Porsi Pelanggan (%)",
      "chart.revenue_share_pct": "Porsi Pendapatan (%)",
      "chart.rfm_segment": "Segmen Perilaku RFM",
      "chart.share_pct": "Proporsi (%)",
      "chart.avg_hist_spend": "Rata-Rata Belanja Historis: ",
      "chart.net_revenue_m": "Pendapatan Bersih (Rp Jt)",
      "chart.completed_orders": "Pesanan Selesai",
      "chart.order_month": "Bulan Transaksi",
      "chart.orders": "Jumlah Pesanan",
      "chart.control": "Kontrol",
      "chart.treatment": "Perlakuan",
      "chart.posterior_pdf": "PDF Posterior",
      "chart.control_posterior": "Posterior Beta Kontrol",
      "chart.treatment_posterior": "Posterior Beta Perlakuan",
      "chart.conversion_rate_pct": "Conversion Rate (%)",
      "chart.posterior_density": "Kepadatan Posterior",
      "chart.power_raw": "Power Statistik Mentah (%)",
      "chart.power_cuped": "Power Statistik CUPED (%)",
      "chart.target_power_80": "Target Power 80%",
      "chart.sample_size_arm": "Ukuran Sampel per Varian (n)",
      "chart.power_pct": "Power Statistik (%)",
      "chart.mde80_raw": "MDE80 Mentah: ",
      "chart.rpu_lift_idr": "Lift RPU (IDR)",
      "chart.std_error_idr": "Standard Error (IDR)",
      "chart.ci_half_idr": "Setengah Lebar CI 95% (IDR)",
      "chart.estimator": "Estimator",
      "chart.idr_per_session": "IDR per Sesi",
      "chart.control_cr_pct": "CR Kontrol (%)",
      "chart.treatment_cr_pct": "CR Perlakuan (%)",
      "chart.abs_lift": "Lift Absolut: +",
      "chart.device_tier": "Kategori Perangkat",
      "chart.expected_profit_m": "Estimasi Profit (Rp Jt)",
      "chart.realized_profit_m": "Profit Aktual (Rp Jt)",
      "chart.profit_m": "Profit (Rp Jt)",
      "chart.approve_all_base": "Baseline Setujui Semua",
      "chart.pd_cutoff_axis": "Batas Cutoff PD Persetujuan (%)",
      "chart.holdout_profit_axis": "Profit Holdout (Rp Juta)",
      "chart.approval_rate": "Tingkat Persetujuan",
      "chart.expected_npl": "Estimasi NPL",
      "chart.realized_npl": "NPL Aktual",
      "chart.scorecard_roc": "Kurva ROC Scorecard",
      "chart.random_classifier": "Klasifikasi Acak (AUC=0,500)",
      "chart.fpr_axis": "False Positive Rate (FPR)",
      "chart.tpr_axis": "True Positive Rate (TPR)",
      "chart.iv_label": "Information Value (IV)",
      "chart.iv_axis": "Information Value (Khusus Data Latih)",
      "chart.predictor_axis": "Prediktor Scorecard",
      "chart.frontier": "Frontier",
      "chart.efficient_frontier": "Efficient Frontier",
      "chart.pts": "titik",
      "chart.idx_tickers": "Saham IDX",
      "chart.idx_constituents": "Konstituen IDX",
      "chart.min_var": "Min-Var",
      "chart.min_variance": "Min-Variance",
      "chart.max_sharpe": "Max-Sharpe",
      "chart.equal_weight": "Bobot Merata",
      "chart.vol_pct_short": "Volatilitas %",
      "chart.ret_pct_short": "Imbal Hasil %",
      "chart.ann_vol_axis": "Volatilitas Tahunan (%)",
      "chart.ann_ret_axis": "Ekspektasi Imbal Hasil Tahunan (%)",
      "chart.idx_ticker_axis": "Emiten IDX",
      "chart.weight_axis": "Bobot Portofolio (%)",
      "chart.ewma_vol_suffix": "Vol EWMA (%)",
      "chart.trading_date": "Tanggal Bursa",
      "chart.ewma_axis": "Volatilitas EWMA Tahunan (%)",
      "chart.drawdown_suffix": "Drawdown (%)",
      "chart.drawdown_axis": "Drawdown Historis (%)",
      "chart.vol_short": "Vol",
      "chart.ret_short": "Ret"
    }
  };

  if (global.PortfolioI18n && typeof global.PortfolioI18n.registerStrings === "function") {
    global.PortfolioI18n.registerStrings(CHART_STRINGS);
  }

  function getLang() {
    if (global.PortfolioI18n && typeof global.PortfolioI18n.getActiveLang === "function") {
      return global.PortfolioI18n.getActiveLang();
    }
    return "en";
  }

  function tChart(key, fallback) {
    const lang = getLang();
    if (global.PortfolioI18n && typeof global.PortfolioI18n.t === "function") {
      const res = global.PortfolioI18n.t(key, lang);
      if (res && res !== key) return res;
    }
    if (CHART_STRINGS[lang] && CHART_STRINGS[lang][key]) {
      return CHART_STRINGS[lang][key];
    }
    return (CHART_STRINGS.en && CHART_STRINGS.en[key]) || fallback || key;
  }

  function fmtNum(val, decimals) {
    if (global.PortfolioI18n && typeof global.PortfolioI18n.formatNumber === "function") {
      return global.PortfolioI18n.formatNumber(val, decimals, getLang());
    }
    return Number(val).toFixed(decimals);
  }

  function fmtIdrM(millionVal, decimals) {
    const d = typeof decimals === "number" ? decimals : 2;
    const isId = getLang() === "id";
    return "Rp " + fmtNum(millionVal, d) + (isId ? " Jt" : "M");
  }

  function getCssVar(name, fallback) {
    if (typeof document === "undefined" || typeof getComputedStyle !== "function") {
      return fallback;
    }
    const val = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return val || fallback;
  }

  function withAlpha(color, alpha) {
    if (!color) return "rgba(1, 95, 204, " + alpha + ")";
    if (color.startsWith("#")) {
      const hex = color.slice(1);
      const full = hex.length === 3
        ? hex.split("").map(function (c) { return c + c; }).join("")
        : hex;
      const r = parseInt(full.slice(0, 2), 16);
      const g = parseInt(full.slice(2, 4), 16);
      const b = parseInt(full.slice(4, 6), 16);
      if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
        return "rgba(" + r + ", " + g + ", " + b + ", " + alpha + ")";
      }
    }
    if (color.startsWith("rgb(")) {
      return color.replace("rgb(", "rgba(").replace(")", ", " + alpha + ")");
    }
    return color;
  }

  /**
   * Read active Cobalt Editorial design-token palette from CSS custom properties for Chart.js theming.
   * @returns {Object}
   */
  function getChartPalette() {
    return {
      inkPrimary: getCssVar("--ink-primary", "#031F64"),
      inkSecondary: getCssVar("--ink-secondary", "#243B6B"),
      inkMuted: getCssVar("--ink-muted", "#52678F"),
      bgSurface: getCssVar("--bg-surface", "#FFFFFF"),
      bgCanvas: getCssVar("--bg-canvas", "#F5F8FF"),
      borderStrong: getCssVar("--border-strong", "#B4C9EC"),
      grid: getCssVar("--chart-grid", "rgba(3, 31, 100, 0.08)"),
      chart1: getCssVar("--chart-1", "#015FCC"),
      chart2: getCssVar("--chart-2", "#0EA5E9"),
      chart3: getCssVar("--chart-3", "#D97706"),
      chart4: getCssVar("--chart-4", "#E11D48"),
      fontSans: getCssVar("--font-sans", "'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif"),
      fontMono: getCssVar("--font-mono", "'JetBrains Mono', Consolas, monospace")
    };
  }

  function isPlainObject(value) {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
  }

  function deepMerge(base, override) {
    const merged = {};
    if (isPlainObject(base)) {
      Object.keys(base).forEach(function (key) {
        const val = base[key];
        merged[key] = isPlainObject(val) ? deepMerge(val, null) : val;
      });
    }
    if (isPlainObject(override)) {
      Object.keys(override).forEach(function (key) {
        const val = override[key];
        if (isPlainObject(val) && isPlainObject(merged[key])) {
          merged[key] = deepMerge(merged[key], val);
        } else {
          merged[key] = isPlainObject(val) ? deepMerge(val, null) : val;
        }
      });
    }
    return merged;
  }

  function baseOptions(palette, overrides) {
    const defaults = {
      responsive: true,
      maintainAspectRatio: false,
      transitions: {
        resize: {
          animation: {
            duration: 0
          }
        }
      },
      interaction: {
        mode: "index",
        intersect: false
      },
      plugins: {
        legend: {
          labels: {
            color: palette.inkSecondary,
            boxWidth: 12,
            padding: 12,
            font: {
              family: palette.fontSans,
              size: 11,
              weight: "600"
            }
          }
        },
        tooltip: {
          backgroundColor: palette.inkPrimary,
          titleColor: palette.bgSurface,
          bodyColor: palette.bgSurface,
          padding: 10,
          cornerRadius: 6,
          titleFont: { family: palette.fontSans, size: 12, weight: "700" },
          bodyFont: { family: palette.fontMono, size: 11 }
        }
      }
    };
    return deepMerge(defaults, overrides);
  }

  function buildAxis(palette, titleText, extraAxis) {
    const axisDefaults = {
      grid: { color: palette.grid, drawBorder: false },
      ticks: {
        color: palette.inkMuted,
        font: { family: palette.fontMono, size: 10 }
      },
      title: titleText
        ? {
            display: true,
            text: titleText,
            color: palette.inkSecondary,
            font: { family: palette.fontSans, size: 11, weight: "600" }
          }
        : { display: false }
    };
    return deepMerge(axisDefaults, extraAxis);
  }

  function baseScales(palette, xTitle, yTitle, extra) {
    const ext = extra || {};
    return deepMerge(
      {
        x: buildAxis(palette, xTitle, ext.x),
        y: buildAxis(palette, yTitle, ext.y)
      },
      ext.extraAxes
    );
  }

  /**
   * Destroy any active Chart.js instance registered for a canvas ID.
   * @param {string} canvasId
   */
  function destroyChart(canvasId) {
    const existing = chartInstances.get(canvasId);
    if (existing) {
      existing.destroy();
      chartInstances.delete(canvasId);
    }
    if (typeof document !== "undefined" && global.Chart && typeof global.Chart.getChart === "function") {
      const canvas = document.getElementById(canvasId);
      const bound = canvas ? global.Chart.getChart(canvas) : null;
      if (bound) {
        bound.destroy();
      }
    }
  }

  /**
   * Destroy every tracked Chart.js instance (used before theme or language re-renders).
   */
  function destroyAllCharts() {
    Array.from(chartInstances.keys()).forEach(function (id) {
      destroyChart(id);
    });
  }

  function createChart(canvasId, config) {
    if (typeof document === "undefined" || !global.Chart) return null;
    const canvas = document.getElementById(canvasId);
    if (!canvas) return null;
    destroyChart(canvasId);
    const ctx = canvas.getContext("2d");
    const instance = new global.Chart(ctx, config);
    chartInstances.set(canvasId, instance);
    return instance;
  }

  /* ------------------------------------------------------------------------ */
  /* Index Page Mini Preview Charts                                           */
  /* ------------------------------------------------------------------------ */

  const SERIES_DASHES = [[], [6, 4], [2, 3], [8, 3, 2, 3]];

  function renderMiniCaseChart(canvasId, caseStudy) {
    if (!caseStudy || !caseStudy.charts) return null;
    const palette = getChartPalette();
    const seriesPalette = [palette.chart1, palette.chart2, palette.chart3, palette.chart4];

    if (caseStudy.slug === "ecommerce-cohort-survival") {
      const sc = caseStudy.charts.survival_curves;
      const names = Object.keys(sc.channels);
      return createChart(canvasId, {
        type: "line",
        data: {
          labels: sc.months,
          datasets: names.map(function (name, idx) {
            return {
              label: name,
              data: sc.channels[name].map(function (v) { return +(v * 100).toFixed(1); }),
              borderColor: seriesPalette[idx % seriesPalette.length],
              borderDash: SERIES_DASHES[idx % SERIES_DASHES.length],
              backgroundColor: "transparent",
              borderWidth: 2,
              pointRadius: 1.5,
              tension: 0.25
            };
          })
        },
        options: baseOptions(palette, {
          plugins: {
            legend: { position: "bottom", labels: { boxWidth: 10, padding: 8, font: { size: 10 } } }
          },
          scales: baseScales(palette, "", tChart("chart.survival_pct"), {
            x: { ticks: { maxTicksLimit: 6, font: { size: 9 } } },
            y: { min: 0, max: 100, ticks: { stepSize: 25, font: { size: 9 } } }
          })
        })
      });
    }

    if (caseStudy.slug === "ab-testing-bayesian-cuped") {
      const bp = caseStudy.charts.bayesian_posterior;
      return createChart(canvasId, {
        type: "line",
        data: {
          labels: bp.p_pct.map(function (v) { return fmtNum(v, 1) + "%"; }),
          datasets: [
            {
              label: tChart("chart.control"),
              data: bp.control_pdf,
              borderColor: palette.chart2,
              borderDash: [5, 3],
              backgroundColor: withAlpha(palette.chart2, 0.20),
              fill: true,
              borderWidth: 2,
              pointRadius: 0,
              tension: 0.35
            },
            {
              label: tChart("chart.treatment"),
              data: bp.treatment_pdf,
              borderColor: palette.chart1,
              backgroundColor: withAlpha(palette.chart1, 0.24),
              fill: true,
              borderWidth: 2.2,
              pointRadius: 0,
              tension: 0.35
            }
          ]
        },
        options: baseOptions(palette, {
          plugins: {
            legend: { position: "bottom", labels: { boxWidth: 10, padding: 8, font: { size: 10 } } }
          },
          scales: baseScales(palette, "", tChart("chart.posterior_pdf"), {
            x: { ticks: { maxTicksLimit: 6, font: { size: 9 } } },
            y: { ticks: { maxTicksLimit: 4, font: { size: 9 } } }
          })
        })
      });
    }

    if (caseStudy.slug === "fintech-credit-risk-cutoff") {
      const pc = caseStudy.charts.profit_curve;
      const optIdx = pc.cutoffs_pct.findIndex(function (c) {
        return Math.abs(c - pc.optimal_cutoff_pct) < 0.05;
      });
      return createChart(canvasId, {
        type: "line",
        data: {
          labels: pc.cutoffs_pct.map(function (v) { return fmtNum(v, 1) + "%"; }),
          datasets: [
            {
              label: tChart("chart.expected_profit_m"),
              data: pc.expected_profit_million_idr.map(function (v) { return +v.toFixed(1); }),
              borderColor: palette.chart1,
              backgroundColor: withAlpha(palette.chart1, 0.14),
              fill: true,
              borderWidth: 2.2,
              pointRadius: pc.cutoffs_pct.map(function (_v, idx) { return idx === optIdx ? 5 : 0; }),
              pointBackgroundColor: palette.chart3,
              tension: 0.25
            }
          ]
        },
        options: baseOptions(palette, {
          plugins: {
            legend: { position: "bottom", labels: { boxWidth: 10, padding: 8, font: { size: 10 } } }
          },
          scales: baseScales(palette, "", tChart("chart.profit_m"), {
            x: { ticks: { maxTicksLimit: 6, font: { size: 9 } } },
            y: { ticks: { maxTicksLimit: 4, font: { size: 9 } } }
          })
        })
      });
    }

    if (caseStudy.slug === "idx-markowitz-portfolio-risk") {
      const ef = caseStudy.charts.efficient_frontier;
      const frontierPts = ef.frontier_vol_pct.map(function (v, idx) {
        return { x: v, y: ef.frontier_ret_pct[idx] };
      });
      const assetPts = ef.assets.map(function (a) {
        return { x: a.vol_pct, y: a.ret_pct, label: a.ticker };
      });
      return createChart(canvasId, {
        type: "scatter",
        data: {
          datasets: [
            {
              label: tChart("chart.frontier"),
              data: frontierPts,
              showLine: true,
              borderColor: palette.chart1,
              backgroundColor: "transparent",
              borderWidth: 2,
              pointRadius: 0,
              tension: 0.2
            },
            {
              label: tChart("chart.idx_tickers"),
              data: assetPts,
              backgroundColor: palette.inkMuted,
              pointStyle: "circle",
              pointRadius: 3.5
            },
            {
              label: tChart("chart.min_var"),
              data: [{ x: ef.portfolios.min_variance.vol_pct, y: ef.portfolios.min_variance.ret_pct }],
              backgroundColor: palette.chart2,
              pointStyle: "rectRot",
              pointRadius: 6
            },
            {
              label: tChart("chart.max_sharpe"),
              data: [{ x: ef.portfolios.max_sharpe.vol_pct, y: ef.portfolios.max_sharpe.ret_pct }],
              backgroundColor: palette.chart3,
              pointStyle: "triangle",
              pointRadius: 6
            }
          ]
        },
        options: baseOptions(palette, {
          interaction: { mode: "nearest", intersect: true },
          plugins: {
            legend: { position: "bottom", labels: { boxWidth: 8, padding: 6, font: { size: 9.5 } } }
          },
          scales: baseScales(palette, tChart("chart.vol_pct_short"), tChart("chart.ret_pct_short"), {
            x: { ticks: { maxTicksLimit: 5, font: { size: 9 } } },
            y: { ticks: { maxTicksLimit: 5, font: { size: 9 } } }
          })
        })
      });
    }
    return null;
  }

  /* ------------------------------------------------------------------------ */
  /* Case 1 Full Charts                                                       */
  /* ------------------------------------------------------------------------ */

  function renderCase1Survival(canvasId, survival, focusedChannel) {
    const palette = getChartPalette();
    const seriesPalette = [palette.chart1, palette.chart2, palette.chart3, palette.chart4];
    const channelNames = Object.keys(survival.channels);
    const activeFocus = focusedChannel && survival.channels[focusedChannel] ? focusedChannel : "All";
    const datasets = [];

    if (activeFocus !== "All" && survival.ci_low && survival.ci_high) {
      const idx = channelNames.indexOf(activeFocus);
      const color = seriesPalette[(idx >= 0 ? idx : 0) % seriesPalette.length];
      datasets.push({
        label: activeFocus + " " + tChart("chart.ci_upper"),
        data: survival.ci_high[activeFocus].map(function (v) { return +(v * 100).toFixed(2); }),
        borderColor: withAlpha(color, 0.4),
        borderDash: [4, 4],
        borderWidth: 1,
        pointRadius: 0,
        fill: false,
        tension: 0.25
      });
      datasets.push({
        label: activeFocus + " " + tChart("chart.ci_lower"),
        data: survival.ci_low[activeFocus].map(function (v) { return +(v * 100).toFixed(2); }),
        borderColor: withAlpha(color, 0.4),
        borderDash: [4, 4],
        backgroundColor: withAlpha(color, 0.14),
        borderWidth: 1,
        pointRadius: 0,
        fill: "-1",
        tension: 0.25
      });
    }

    channelNames.forEach(function (ch, idx) {
      const baseColor = seriesPalette[idx % seriesPalette.length];
      const isFocused = activeFocus === "All" || activeFocus === ch;
      datasets.push({
        label: ch,
        data: survival.channels[ch].map(function (v) { return +(v * 100).toFixed(2); }),
        borderColor: isFocused ? baseColor : withAlpha(baseColor, 0.28),
        borderDash: activeFocus === "All" ? SERIES_DASHES[idx % SERIES_DASHES.length] : (isFocused ? [] : [4, 4]),
        backgroundColor: "transparent",
        borderWidth: isFocused ? 2.8 : 1.5,
        pointRadius: isFocused ? 3.5 : 1.5,
        tension: 0.25
      });
    });

    return createChart(canvasId, {
      type: "line",
      data: { labels: survival.months, datasets: datasets },
      options: baseOptions(palette, {
        scales: baseScales(palette, tChart("chart.months_since_acq"), tChart("chart.survival_prob_pct"), {
          y: { min: 0, max: 100 }
        })
      })
    });
  }

  function renderCase1RfmPareto(canvasId, rfm) {
    const palette = getChartPalette();
    return createChart(canvasId, {
      type: "bar",
      data: {
        labels: rfm.segments,
        datasets: [
          {
            label: tChart("chart.customer_share_pct"),
            data: rfm.customer_share_pct,
            backgroundColor: withAlpha(palette.chart2, 0.8),
            borderRadius: 4
          },
          {
            label: tChart("chart.revenue_share_pct"),
            data: rfm.revenue_share_pct,
            backgroundColor: withAlpha(palette.chart1, 0.9),
            borderRadius: 4
          }
        ]
      },
      options: baseOptions(palette, {
        plugins: {
          tooltip: {
            callbacks: {
              afterBody: function (items) {
                if (!items.length || !rfm.avg_ltv_idr) return "";
                const idx = items[0].dataIndex;
                return tChart("chart.avg_hist_spend") + fmtIdrM(rfm.avg_ltv_idr[idx] / 1e6, 2);
              }
            }
          }
        },
        scales: baseScales(palette, tChart("chart.rfm_segment"), tChart("chart.share_pct"), {
          y: { beginAtZero: true }
        })
      })
    });
  }

  function renderCase1MonthlyRevenue(canvasId, monthly) {
    const palette = getChartPalette();
    return createChart(canvasId, {
      type: "bar",
      data: {
        labels: monthly.months,
        datasets: [
          {
            type: "bar",
            label: tChart("chart.net_revenue_m"),
            data: monthly.revenue_idr.map(function (v) { return +(v / 1e6).toFixed(2); }),
            backgroundColor: withAlpha(palette.chart1, 0.84),
            borderRadius: 4,
            yAxisID: "y"
          },
          {
            type: "line",
            label: tChart("chart.completed_orders"),
            data: monthly.orders,
            borderColor: palette.chart3,
            backgroundColor: palette.chart3,
            borderWidth: 2.5,
            pointRadius: 3,
            tension: 0.25,
            yAxisID: "y1"
          }
        ]
      },
      options: baseOptions(palette, {
        scales: baseScales(palette, tChart("chart.order_month"), tChart("chart.net_revenue_m"), {
          extraAxes: {
            y1: {
              type: "linear",
              position: "right",
              grid: { drawOnChartArea: false },
              ticks: { color: palette.inkMuted, font: { family: palette.fontMono, size: 10 } },
              title: {
                display: true,
                text: tChart("chart.orders"),
                color: palette.inkSecondary,
                font: { family: palette.fontSans, size: 11, weight: "600" }
              }
            }
          }
        })
      })
    });
  }

  /* ------------------------------------------------------------------------ */
  /* Case 2 Full Charts                                                       */
  /* ------------------------------------------------------------------------ */

  function renderCase2Posterior(canvasId, posterior) {
    const palette = getChartPalette();
    return createChart(canvasId, {
      type: "line",
      data: {
        labels: posterior.p_pct.map(function (v) { return fmtNum(v, 2) + "%"; }),
        datasets: [
          {
            label: tChart("chart.control_posterior"),
            data: posterior.control_pdf,
            borderColor: palette.chart2,
            borderDash: [5, 3],
            backgroundColor: withAlpha(palette.chart2, 0.22),
            fill: true,
            borderWidth: 2.4,
            pointRadius: 0,
            tension: 0.35
          },
          {
            label: tChart("chart.treatment_posterior"),
            data: posterior.treatment_pdf,
            borderColor: palette.chart1,
            backgroundColor: withAlpha(palette.chart1, 0.24),
            fill: true,
            borderWidth: 2.6,
            pointRadius: 0,
            tension: 0.35
          }
        ]
      },
      options: baseOptions(palette, {
        scales: baseScales(palette, tChart("chart.conversion_rate_pct"), tChart("chart.posterior_density"), {
          x: { ticks: { maxTicksLimit: 8 } }
        })
      })
    });
  }

  function renderCase2PowerCurve(canvasId, power) {
    const palette = getChartPalette();
    return createChart(canvasId, {
      type: "line",
      data: {
        labels: power.sample_size_per_arm.map(function (n) { return fmtNum(n, 0); }),
        datasets: [
          {
            label: tChart("chart.power_raw"),
            data: power.power_raw.map(function (v) { return +(v * 100).toFixed(1); }),
            borderColor: palette.chart2,
            borderDash: [6, 4],
            borderWidth: 2.2,
            pointStyle: "rect",
            pointRadius: 3.5,
            tension: 0.25
          },
          {
            label: tChart("chart.power_cuped"),
            data: power.power_cuped.map(function (v) { return +(v * 100).toFixed(1); }),
            borderColor: palette.chart1,
            borderWidth: 2.8,
            pointStyle: "circle",
            pointRadius: 3.5,
            tension: 0.25
          },
          {
            label: tChart("chart.target_power_80"),
            data: power.sample_size_per_arm.map(function () { return 80; }),
            borderColor: palette.chart3,
            borderDash: [2, 3],
            borderWidth: 1.8,
            pointRadius: 0
          }
        ]
      },
      options: baseOptions(palette, {
        plugins: {
          tooltip: {
            callbacks: {
              afterBody: function (items) {
                if (!items.length) return "";
                const i = items[0].dataIndex;
                return (
                  tChart("chart.mde80_raw") + fmtNum(power.mde_raw_pp[i], 2) + " pp | " +
                  "CUPED: " + fmtNum(power.mde_cuped_pp[i], 2) + " pp"
                );
              }
            }
          }
        },
        scales: baseScales(palette, tChart("chart.sample_size_arm"), tChart("chart.power_pct"), {
          y: { min: 0, max: 105 }
        })
      })
    });
  }

  function renderCase2CupedComparison(canvasId, cuped) {
    const palette = getChartPalette();
    return createChart(canvasId, {
      type: "bar",
      data: {
        labels: cuped.metrics,
        datasets: [
          {
            label: tChart("chart.rpu_lift_idr"),
            data: cuped.lift_idr,
            backgroundColor: withAlpha(palette.chart1, 0.88),
            borderRadius: 4
          },
          {
            label: tChart("chart.std_error_idr"),
            data: cuped.se_idr,
            backgroundColor: withAlpha(palette.chart3, 0.86),
            borderRadius: 4
          },
          {
            label: tChart("chart.ci_half_idr"),
            data: cuped.ci_half_idr,
            backgroundColor: withAlpha(palette.chart2, 0.78),
            borderRadius: 4
          }
        ]
      },
      options: baseOptions(palette, {
        scales: baseScales(palette, tChart("chart.estimator"), tChart("chart.idr_per_session"), {
          y: { beginAtZero: true }
        })
      })
    });
  }

  function renderCase2SegmentBreakdown(canvasId, segment) {
    const palette = getChartPalette();
    return createChart(canvasId, {
      type: "bar",
      data: {
        labels: segment.segments,
        datasets: [
          {
            label: tChart("chart.control_cr_pct"),
            data: segment.control_cr_pct,
            backgroundColor: withAlpha(palette.chart2, 0.82),
            borderRadius: 4
          },
          {
            label: tChart("chart.treatment_cr_pct"),
            data: segment.treatment_cr_pct,
            backgroundColor: withAlpha(palette.chart1, 0.9),
            borderRadius: 4
          }
        ]
      },
      options: baseOptions(palette, {
        plugins: {
          tooltip: {
            callbacks: {
              afterBody: function (items) {
                if (!items.length || !segment.lift_pp) return "";
                const i = items[0].dataIndex;
                return tChart("chart.abs_lift") + fmtNum(segment.lift_pp[i], 2) + " pp";
              }
            }
          }
        },
        scales: baseScales(palette, tChart("chart.device_tier"), tChart("chart.conversion_rate_pct"), {
          y: { beginAtZero: true }
        })
      })
    });
  }

  /* ------------------------------------------------------------------------ */
  /* Case 3 Full Charts                                                       */
  /* ------------------------------------------------------------------------ */

  function renderCase3ProfitCurve(canvasId, profit, activeIndex, renderOpts) {
    const palette = getChartPalette();
    const optsObj = renderOpts || {};
    const safeIdx = Math.max(0, Math.min(profit.cutoffs_pct.length - 1, Number(activeIndex) || 0));
    const approveAllM = +(profit.approve_all_profit_idr / 1e6).toFixed(2);
    const activeCutoffPlugin = {
      id: "activeCutoffLine",
      afterDatasetsDraw: function (chart) {
        const meta = chart.getDatasetMeta(0);
        if (!meta || !meta.data || !meta.data[safeIdx]) return;
        const pt = meta.data[safeIdx];
        const ctx = chart.ctx;
        const area = chart.chartArea;
        if (!area) return;

        const text = "PD <= " + fmtNum(profit.cutoffs_pct[safeIdx], 2) + "%";
        const pillH = 18;
        const pillY = area.top + 4;
        const lineTopY = area.top + 22;
        const padX = 7;

        ctx.save();
        ctx.font = "600 11px " + palette.fontMono;
        const textW = ctx.measureText(text).width;
        const pillW = Math.ceil(textW + padX * 2);
        const minX = area.left + 4;
        const maxX = Math.max(minX, area.right - pillW - 4);
        const pillX = Math.max(minX, Math.min(maxX, Math.round(pt.x - pillW / 2)));

        ctx.beginPath();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = palette.chart3;
        ctx.lineWidth = 1.8;
        ctx.moveTo(pt.x, lineTopY);
        ctx.lineTo(pt.x, area.bottom);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = withAlpha(palette.bgSurface, 0.94);
        ctx.strokeStyle = palette.chart3;
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (typeof ctx.roundRect === "function") {
          ctx.roundRect(pillX, pillY, pillW, pillH, 4);
        } else {
          ctx.rect(pillX, pillY, pillW, pillH);
        }
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = palette.chart3;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, pillX + pillW / 2, pillY + pillH / 2 + 0.5);
        ctx.restore();
      }
    };

    const scales = baseScales(palette, tChart("chart.pd_cutoff_axis"), tChart("chart.holdout_profit_axis"), {
      y: { grace: "16%" }
    });
    const chartOverrides = {
      plugins: {
        tooltip: {
          callbacks: {
            afterBody: function (items) {
              if (!items.length) return "";
              const i = items[0].dataIndex;
              return (
                tChart("chart.approval_rate") + ": " + fmtNum(profit.approval_rate_pct[i], 2) + "%\n" +
                tChart("chart.expected_npl") + ": " + fmtNum(profit.expected_npl_pct[i], 2) + "% | " +
                tChart("chart.realized_npl") + ": " + fmtNum(profit.realized_npl_pct[i], 2) + "%"
              );
            }
          }
        }
      },
      scales: scales
    };
    if (optsObj.animation === false) {
      chartOverrides.animation = false;
    }

    return createChart(canvasId, {
      type: "line",
      data: {
        labels: profit.cutoffs_pct.map(function (c) { return fmtNum(c, 2) + "%"; }),
        datasets: [
          {
            label: tChart("chart.expected_profit_m"),
            data: profit.expected_profit_million_idr.map(function (v) { return +v.toFixed(2); }),
            borderColor: palette.chart1,
            backgroundColor: withAlpha(palette.chart1, 0.14),
            fill: true,
            borderWidth: 2.6,
            pointRadius: profit.cutoffs_pct.map(function (_v, idx) { return idx === safeIdx ? 7 : 2; }),
            pointBackgroundColor: profit.cutoffs_pct.map(function (_v, idx) {
              return idx === safeIdx ? palette.chart3 : palette.chart1;
            }),
            tension: 0.22
          },
          {
            label: tChart("chart.realized_profit_m"),
            data: profit.realized_profit_million_idr.map(function (v) { return +v.toFixed(2); }),
            borderColor: palette.chart2,
            borderDash: [6, 4],
            borderWidth: 2,
            pointRadius: profit.cutoffs_pct.map(function (_v, idx) { return idx === safeIdx ? 6 : 1.5; }),
            tension: 0.22
          },
          {
            label: tChart("chart.approve_all_base") + " (" + fmtIdrM(approveAllM, 0) + ")",
            data: profit.cutoffs_pct.map(function () { return approveAllM; }),
            borderColor: palette.chart4,
            borderDash: [2, 3],
            borderWidth: 1.7,
            pointRadius: 0
          }
        ]
      },
      options: baseOptions(palette, chartOverrides),
      plugins: [activeCutoffPlugin]
    });
  }

  function renderCase3RocCurve(canvasId, roc) {
    const palette = getChartPalette();
    const rocPts = roc.fpr.map(function (x, i) { return { x: x, y: roc.tpr[i] }; });
    return createChart(canvasId, {
      type: "scatter",
      data: {
        datasets: [
          {
            label: tChart("chart.scorecard_roc") + " (AUC=" + fmtNum(roc.auc, 3) + ", KS=" + fmtNum(roc.ks_stat * 100, 1) + "%)",
            data: rocPts,
            showLine: true,
            borderColor: palette.chart1,
            backgroundColor: withAlpha(palette.chart1, 0.14),
            fill: true,
            borderWidth: 2.6,
            pointRadius: 2.2,
            tension: 0.15
          },
          {
            label: tChart("chart.random_classifier"),
            data: [{ x: 0, y: 0 }, { x: 1, y: 1 }],
            showLine: true,
            borderColor: palette.inkMuted,
            borderDash: [5, 5],
            borderWidth: 1.6,
            pointRadius: 0
          }
        ]
      },
      options: baseOptions(palette, {
        interaction: { mode: "nearest", intersect: false },
        scales: baseScales(palette, tChart("chart.fpr_axis"), tChart("chart.tpr_axis"), {
          x: { min: 0, max: 1 },
          y: { min: 0, max: 1 }
        })
      })
    });
  }

  function renderCase3FeatureIv(canvasId, ivData) {
    const palette = getChartPalette();
    return createChart(canvasId, {
      type: "bar",
      data: {
        labels: ivData.features,
        datasets: [
          {
            label: tChart("chart.iv_label"),
            data: ivData.iv,
            backgroundColor: ivData.iv.map(function (v) {
              if (v >= 0.5) return palette.chart1;
              if (v >= 0.3) return palette.chart2;
              return palette.chart3;
            }),
            borderRadius: 4
          }
        ]
      },
      options: baseOptions(palette, {
        indexAxis: "y",
        scales: baseScales(palette, tChart("chart.iv_axis"), tChart("chart.predictor_axis"), {
          x: { beginAtZero: true }
        })
      })
    });
  }

  /* ------------------------------------------------------------------------ */
  /* Case 4 Full Charts                                                       */
  /* ------------------------------------------------------------------------ */

  function renderCase4EfficientFrontier(canvasId, ef, activeStrategy) {
    const palette = getChartPalette();
    const frontierPts = ef.frontier_vol_pct.map(function (v, idx) {
      return { x: v, y: ef.frontier_ret_pct[idx] };
    });
    const assetPts = ef.assets.map(function (a) {
      return { x: a.vol_pct, y: a.ret_pct, ticker: a.ticker };
    });
    const active = activeStrategy || "min_variance";
    return createChart(canvasId, {
      type: "scatter",
      data: {
        datasets: [
          {
            label: tChart("chart.efficient_frontier") + " (" + frontierPts.length + " " + tChart("chart.pts") + ")",
            data: frontierPts,
            showLine: true,
            borderColor: palette.chart1,
            backgroundColor: "transparent",
            borderWidth: 2.5,
            pointRadius: 0,
            tension: 0.25
          },
          {
            label: tChart("chart.idx_constituents"),
            data: assetPts,
            backgroundColor: palette.inkMuted,
            pointStyle: "circle",
            pointRadius: 5
          },
          {
            label: tChart("chart.min_variance"),
            data: [{ x: ef.portfolios.min_variance.vol_pct, y: ef.portfolios.min_variance.ret_pct }],
            backgroundColor: palette.chart2,
            borderColor: palette.inkPrimary,
            borderWidth: active === "min_variance" ? 2.5 : 1,
            pointStyle: "rectRot",
            pointRadius: active === "min_variance" ? 10 : 6
          },
          {
            label: tChart("chart.max_sharpe"),
            data: [{ x: ef.portfolios.max_sharpe.vol_pct, y: ef.portfolios.max_sharpe.ret_pct }],
            backgroundColor: palette.chart3,
            borderColor: palette.inkPrimary,
            borderWidth: active === "max_sharpe" ? 2.5 : 1,
            pointStyle: "triangle",
            pointRadius: active === "max_sharpe" ? 10 : 6
          },
          {
            label: tChart("chart.equal_weight"),
            data: [{ x: ef.portfolios.equal_weight.vol_pct, y: ef.portfolios.equal_weight.ret_pct }],
            backgroundColor: palette.chart4,
            borderColor: palette.inkPrimary,
            borderWidth: active === "equal_weight" ? 2.5 : 1,
            pointStyle: "rect",
            pointRadius: active === "equal_weight" ? 10 : 6
          }
        ]
      },
      options: baseOptions(palette, {
        interaction: { mode: "nearest", intersect: true },
        plugins: {
          tooltip: {
            callbacks: {
              label: function (ctx) {
                const raw = ctx.raw || {};
                const prefix = raw.ticker ? raw.ticker : ctx.dataset.label;
                return prefix + ": " + tChart("chart.vol_short") + " " + fmtNum(raw.x, 2) + "%, " + tChart("chart.ret_short") + " " + fmtNum(raw.y, 2) + "%";
              }
            }
          }
        },
        scales: baseScales(palette, tChart("chart.ann_vol_axis"), tChart("chart.ann_ret_axis"))
      })
    });
  }

  function renderCase4PortfolioWeights(canvasId, weights, activeStrategy) {
    const palette = getChartPalette();
    const active = activeStrategy || "min_variance";
    return createChart(canvasId, {
      type: "bar",
      data: {
        labels: weights.tickers,
        datasets: [
          {
            label: tChart("chart.min_variance") + " (%)",
            data: weights.min_variance_pct,
            backgroundColor: withAlpha(palette.chart2, active === "min_variance" ? 0.92 : 0.3),
            borderRadius: 4
          },
          {
            label: tChart("chart.max_sharpe") + " (%)",
            data: weights.max_sharpe_pct,
            backgroundColor: withAlpha(palette.chart3, active === "max_sharpe" ? 0.92 : 0.3),
            borderRadius: 4
          },
          {
            label: tChart("chart.equal_weight") + " (%)",
            data: weights.equal_weight_pct,
            backgroundColor: withAlpha(palette.chart4, active === "equal_weight" ? 0.92 : 0.3),
            borderRadius: 4
          }
        ]
      },
      options: baseOptions(palette, {
        scales: baseScales(palette, tChart("chart.idx_ticker_axis"), tChart("chart.weight_axis"), {
          y: { min: 0, max: 100 }
        })
      })
    });
  }

  function renderCase4EwmaVolatility(canvasId, ewma, activeStrategy) {
    const palette = getChartPalette();
    const active = activeStrategy || "min_variance";
    return createChart(canvasId, {
      type: "line",
      data: {
        labels: ewma.dates,
        datasets: [
          {
            label: tChart("chart.min_variance") + " " + tChart("chart.ewma_vol_suffix"),
            data: ewma.min_variance_vol_pct,
            borderColor: active === "min_variance" ? palette.chart2 : withAlpha(palette.chart2, 0.4),
            borderWidth: active === "min_variance" ? 3 : 1.6,
            pointRadius: 0,
            tension: 0.25
          },
          {
            label: tChart("chart.max_sharpe") + " " + tChart("chart.ewma_vol_suffix"),
            data: ewma.max_sharpe_vol_pct,
            borderColor: active === "max_sharpe" ? palette.chart3 : withAlpha(palette.chart3, 0.4),
            borderDash: [4, 3],
            borderWidth: active === "max_sharpe" ? 3 : 1.6,
            pointRadius: 0,
            tension: 0.25
          },
          {
            label: tChart("chart.equal_weight") + " " + tChart("chart.ewma_vol_suffix"),
            data: ewma.equal_weight_vol_pct,
            borderColor: active === "equal_weight" ? palette.chart4 : withAlpha(palette.chart4, 0.4),
            borderDash: [7, 4],
            borderWidth: active === "equal_weight" ? 3 : 1.6,
            pointRadius: 0,
            tension: 0.25
          }
        ]
      },
      options: baseOptions(palette, {
        scales: baseScales(palette, tChart("chart.trading_date"), tChart("chart.ewma_axis"), {
          x: { ticks: { maxTicksLimit: 8 } }
        })
      })
    });
  }

  function renderCase4DrawdownCurve(canvasId, dd, activeStrategy) {
    const palette = getChartPalette();
    const active = activeStrategy || "min_variance";
    return createChart(canvasId, {
      type: "line",
      data: {
        labels: dd.dates,
        datasets: [
          {
            label: tChart("chart.min_variance") + " " + tChart("chart.drawdown_suffix"),
            data: dd.min_variance_dd_pct,
            borderColor: active === "min_variance" ? palette.chart2 : withAlpha(palette.chart2, 0.4),
            backgroundColor: active === "min_variance" ? withAlpha(palette.chart2, 0.16) : "transparent",
            fill: active === "min_variance",
            borderWidth: active === "min_variance" ? 2.8 : 1.6,
            pointRadius: 0,
            tension: 0.2
          },
          {
            label: tChart("chart.max_sharpe") + " " + tChart("chart.drawdown_suffix"),
            data: dd.max_sharpe_dd_pct,
            borderColor: active === "max_sharpe" ? palette.chart3 : withAlpha(palette.chart3, 0.4),
            backgroundColor: active === "max_sharpe" ? withAlpha(palette.chart3, 0.16) : "transparent",
            fill: active === "max_sharpe",
            borderDash: [4, 3],
            borderWidth: active === "max_sharpe" ? 2.8 : 1.6,
            pointRadius: 0,
            tension: 0.2
          },
          {
            label: tChart("chart.equal_weight") + " " + tChart("chart.drawdown_suffix"),
            data: dd.equal_weight_dd_pct,
            borderColor: active === "equal_weight" ? palette.chart4 : withAlpha(palette.chart4, 0.4),
            backgroundColor: active === "equal_weight" ? withAlpha(palette.chart4, 0.16) : "transparent",
            fill: active === "equal_weight",
            borderDash: [7, 4],
            borderWidth: active === "equal_weight" ? 2.8 : 1.6,
            pointRadius: 0,
            tension: 0.2
          }
        ]
      },
      options: baseOptions(palette, {
        scales: baseScales(palette, tChart("chart.trading_date"), tChart("chart.drawdown_axis"), {
          x: { ticks: { maxTicksLimit: 8 } },
          y: { max: 0 }
        })
      })
    });
  }

  global.PortfolioCharts = {
    getChartPalette: getChartPalette,
    baseOptions: baseOptions,
    baseScales: baseScales,
    destroyChart: destroyChart,
    destroyAllCharts: destroyAllCharts,
    renderMiniCaseChart: renderMiniCaseChart,
    renderCase1Survival: renderCase1Survival,
    renderCase1RfmPareto: renderCase1RfmPareto,
    renderCase1MonthlyRevenue: renderCase1MonthlyRevenue,
    renderCase2Posterior: renderCase2Posterior,
    renderCase2PowerCurve: renderCase2PowerCurve,
    renderCase2CupedComparison: renderCase2CupedComparison,
    renderCase2SegmentBreakdown: renderCase2SegmentBreakdown,
    renderCase3ProfitCurve: renderCase3ProfitCurve,
    renderCase3RocCurve: renderCase3RocCurve,
    renderCase3FeatureIv: renderCase3FeatureIv,
    renderCase4EfficientFrontier: renderCase4EfficientFrontier,
    renderCase4PortfolioWeights: renderCase4PortfolioWeights,
    renderCase4EwmaVolatility: renderCase4EwmaVolatility,
    renderCase4DrawdownCurve: renderCase4DrawdownCurve
  };
})(typeof window !== "undefined" ? window : globalThis);
