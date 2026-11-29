/* Theme-aware Chart.js registry and visualizations for index.html and case-study.html. */

(function (global) {
  "use strict";

  const chartInstances = new Map();

  function getCssVar(name, fallback) {
    if (typeof document === "undefined" || typeof getComputedStyle !== "function") {
      return fallback;
    }
    const val = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return val || fallback;
  }

  function withAlpha(color, alpha) {
    if (!color) return "rgba(15, 82, 87, " + alpha + ")";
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
   * Read active design-token palette from CSS custom properties for Chart.js theming.
   * @returns {Object}
   */
  function getChartPalette() {
    return {
      inkPrimary: getCssVar("--ink-primary", "#0F172A"),
      inkSecondary: getCssVar("--ink-secondary", "#334155"),
      inkMuted: getCssVar("--ink-muted", "#64748B"),
      bgSurface: getCssVar("--bg-surface", "#FFFFFF"),
      bgCanvas: getCssVar("--bg-canvas", "#F8FAFC"),
      borderStrong: getCssVar("--border-strong", "#CBD5E1"),
      grid: getCssVar("--chart-grid", "rgba(15, 23, 42, 0.08)"),
      chart1: getCssVar("--chart-1", "#0F5257"),
      chart2: getCssVar("--chart-2", "#0284C7"),
      chart3: getCssVar("--chart-3", "#D97706"),
      chart4: getCssVar("--chart-4", "#DC2626"),
      fontSans: getCssVar("--font-sans", "Segoe UI, system-ui, sans-serif"),
      fontMono: getCssVar("--font-mono", "Consolas, monospace")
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
   * Destroy every tracked Chart.js instance (used before theme re-renders).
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
          scales: baseScales(palette, "", "Survival %", {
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
          labels: bp.p_pct.map(function (v) { return v.toFixed(1) + "%"; }),
          datasets: [
            {
              label: "Control",
              data: bp.control_pdf,
              borderColor: palette.chart2,
              backgroundColor: withAlpha(palette.chart2, 0.22),
              fill: true,
              borderWidth: 2,
              pointRadius: 0,
              tension: 0.35
            },
            {
              label: "Treatment",
              data: bp.treatment_pdf,
              borderColor: palette.chart1,
              backgroundColor: withAlpha(palette.chart1, 0.24),
              fill: true,
              borderWidth: 2,
              pointRadius: 0,
              tension: 0.35
            }
          ]
        },
        options: baseOptions(palette, {
          plugins: {
            legend: { position: "bottom", labels: { boxWidth: 10, padding: 8, font: { size: 10 } } }
          },
          scales: baseScales(palette, "", "Posterior PDF", {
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
          labels: pc.cutoffs_pct.map(function (v) { return v.toFixed(1) + "%"; }),
          datasets: [
            {
              label: "Expected Profit (Rp M)",
              data: pc.expected_profit_million_idr.map(function (v) { return +v.toFixed(1); }),
              borderColor: palette.chart1,
              backgroundColor: withAlpha(palette.chart1, 0.12),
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
          scales: baseScales(palette, "", "Profit (Rp M)", {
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
              label: "Frontier",
              data: frontierPts,
              showLine: true,
              borderColor: palette.chart1,
              backgroundColor: "transparent",
              borderWidth: 2,
              pointRadius: 0,
              tension: 0.2
            },
            {
              label: "IDX Tickers",
              data: assetPts,
              backgroundColor: palette.inkMuted,
              pointRadius: 3.5
            },
            {
              label: "Min-Var",
              data: [{ x: ef.portfolios.min_variance.vol_pct, y: ef.portfolios.min_variance.ret_pct }],
              backgroundColor: palette.chart2,
              pointRadius: 6
            },
            {
              label: "Max-Sharpe",
              data: [{ x: ef.portfolios.max_sharpe.vol_pct, y: ef.portfolios.max_sharpe.ret_pct }],
              backgroundColor: palette.chart3,
              pointRadius: 6
            }
          ]
        },
        options: baseOptions(palette, {
          interaction: { mode: "nearest", intersect: true },
          plugins: {
            legend: { position: "bottom", labels: { boxWidth: 8, padding: 6, font: { size: 9.5 } } }
          },
          scales: baseScales(palette, "Volatility %", "Return %", {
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
        label: activeFocus + " 95% CI Upper",
        data: survival.ci_high[activeFocus].map(function (v) { return +(v * 100).toFixed(2); }),
        borderColor: withAlpha(color, 0.35),
        borderDash: [4, 4],
        borderWidth: 1,
        pointRadius: 0,
        fill: false,
        tension: 0.25
      });
      datasets.push({
        label: activeFocus + " 95% CI Lower",
        data: survival.ci_low[activeFocus].map(function (v) { return +(v * 100).toFixed(2); }),
        borderColor: withAlpha(color, 0.35),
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
        backgroundColor: "transparent",
        borderWidth: isFocused ? 3 : 1.6,
        pointRadius: isFocused ? 3.5 : 1.5,
        tension: 0.25
      });
    });

    return createChart(canvasId, {
      type: "line",
      data: { labels: survival.months, datasets: datasets },
      options: baseOptions(palette, {
        scales: baseScales(palette, "Tenure Month", "Survival Probability (%)", {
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
            label: "Customer Share (%)",
            data: rfm.customer_share_pct,
            backgroundColor: withAlpha(palette.chart2, 0.8),
            borderRadius: 4
          },
          {
            label: "Revenue Share (%)",
            data: rfm.revenue_share_pct,
            backgroundColor: withAlpha(palette.chart1, 0.88),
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
                const ltvM = (rfm.avg_ltv_idr[idx] / 1e6).toFixed(2);
                return "Avg Historical Spend: Rp " + ltvM + "M";
              }
            }
          }
        },
        scales: baseScales(palette, "RFM Behavioral Segment", "Share (%)", {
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
            label: "Net Revenue (Rp M)",
            data: monthly.revenue_idr.map(function (v) { return +(v / 1e6).toFixed(2); }),
            backgroundColor: withAlpha(palette.chart1, 0.82),
            borderRadius: 4,
            yAxisID: "y"
          },
          {
            type: "line",
            label: "Completed Orders",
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
        scales: baseScales(palette, "Order Month", "Net Revenue (Rp M)", {
          extraAxes: {
            y1: {
              type: "linear",
              position: "right",
              grid: { drawOnChartArea: false },
              ticks: { color: palette.inkMuted, font: { family: palette.fontMono, size: 10 } },
              title: {
                display: true,
                text: "Orders",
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
        labels: posterior.p_pct.map(function (v) { return v.toFixed(2) + "%"; }),
        datasets: [
          {
            label: "Control Posterior Beta",
            data: posterior.control_pdf,
            borderColor: palette.chart2,
            backgroundColor: withAlpha(palette.chart2, 0.24),
            fill: true,
            borderWidth: 2.4,
            pointRadius: 0,
            tension: 0.35
          },
          {
            label: "Treatment Posterior Beta",
            data: posterior.treatment_pdf,
            borderColor: palette.chart1,
            backgroundColor: withAlpha(palette.chart1, 0.24),
            fill: true,
            borderWidth: 2.4,
            pointRadius: 0,
            tension: 0.35
          }
        ]
      },
      options: baseOptions(palette, {
        scales: baseScales(palette, "Conversion Rate (%)", "Posterior Density", {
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
        labels: power.sample_size_per_arm.map(function (n) { return n.toLocaleString("en-US"); }),
        datasets: [
          {
            label: "Raw Statistical Power (%)",
            data: power.power_raw.map(function (v) { return +(v * 100).toFixed(1); }),
            borderColor: palette.chart2,
            borderWidth: 2.2,
            pointRadius: 3.5,
            tension: 0.25
          },
          {
            label: "CUPED Statistical Power (%)",
            data: power.power_cuped.map(function (v) { return +(v * 100).toFixed(1); }),
            borderColor: palette.chart1,
            borderWidth: 2.6,
            pointRadius: 3.5,
            tension: 0.25
          },
          {
            label: "80% Target Power",
            data: power.sample_size_per_arm.map(function () { return 80; }),
            borderColor: palette.chart3,
            borderDash: [6, 5],
            borderWidth: 1.6,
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
                  "MDE80 Raw: " + power.mde_raw_pp[i].toFixed(2) + " pp | " +
                  "CUPED: " + power.mde_cuped_pp[i].toFixed(2) + " pp"
                );
              }
            }
          }
        },
        scales: baseScales(palette, "Sample Size per Arm (n)", "Power (%)", {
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
            label: "RPU Lift (IDR)",
            data: cuped.lift_idr,
            backgroundColor: withAlpha(palette.chart1, 0.85),
            borderRadius: 4
          },
          {
            label: "Standard Error (IDR)",
            data: cuped.se_idr,
            backgroundColor: withAlpha(palette.chart3, 0.85),
            borderRadius: 4
          },
          {
            label: "95% CI Half-Width (IDR)",
            data: cuped.ci_half_idr,
            backgroundColor: withAlpha(palette.chart2, 0.78),
            borderRadius: 4
          }
        ]
      },
      options: baseOptions(palette, {
        scales: baseScales(palette, "Estimator", "IDR per Session", {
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
            label: "Control CR (%)",
            data: segment.control_cr_pct,
            backgroundColor: withAlpha(palette.chart2, 0.82),
            borderRadius: 4
          },
          {
            label: "Treatment CR (%)",
            data: segment.treatment_cr_pct,
            backgroundColor: withAlpha(palette.chart1, 0.88),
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
                return "Absolute Lift: +" + segment.lift_pp[i].toFixed(2) + " pp";
              }
            }
          }
        },
        scales: baseScales(palette, "Device Tier", "Conversion Rate (%)", {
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

        const text = "PD <= " + profit.cutoffs_pct[safeIdx].toFixed(2) + "%";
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

    const scales = baseScales(palette, "Approval PD Cutoff (%)", "Holdout Profit (Rp Million)", {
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
                "Approval Rate: " + profit.approval_rate_pct[i].toFixed(2) + "%\n" +
                "Expected NPL: " + profit.expected_npl_pct[i].toFixed(2) + "% | " +
                "Realized NPL: " + profit.realized_npl_pct[i].toFixed(2) + "%"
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
        labels: profit.cutoffs_pct.map(function (c) { return c.toFixed(2) + "%"; }),
        datasets: [
          {
            label: "Expected Profit (Rp M)",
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
            label: "Realized Profit (Rp M)",
            data: profit.realized_profit_million_idr.map(function (v) { return +v.toFixed(2); }),
            borderColor: palette.chart2,
            borderWidth: 2,
            pointRadius: profit.cutoffs_pct.map(function (_v, idx) { return idx === safeIdx ? 6 : 1.5; }),
            tension: 0.22
          },
          {
            label: "Approve-All Baseline (Rp " + approveAllM.toFixed(0) + "M)",
            data: profit.cutoffs_pct.map(function () { return approveAllM; }),
            borderColor: palette.chart4,
            borderDash: [6, 5],
            borderWidth: 1.6,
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
            label: "Scorecard ROC (AUC=" + roc.auc.toFixed(3) + ", KS=" + (roc.ks_stat * 100).toFixed(1) + "%)",
            data: rocPts,
            showLine: true,
            borderColor: palette.chart1,
            backgroundColor: withAlpha(palette.chart1, 0.14),
            fill: true,
            borderWidth: 2.5,
            pointRadius: 2.2,
            tension: 0.15
          },
          {
            label: "Random Classifier (AUC=0.500)",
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
        scales: baseScales(palette, "False Positive Rate (FPR)", "True Positive Rate (TPR)", {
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
            label: "Information Value (IV)",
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
        scales: baseScales(palette, "Information Value (Train-Only)", "Scorecard Predictor", {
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
            label: "Efficient Frontier (" + frontierPts.length + " pts)",
            data: frontierPts,
            showLine: true,
            borderColor: palette.chart1,
            backgroundColor: "transparent",
            borderWidth: 2.5,
            pointRadius: 0,
            tension: 0.25
          },
          {
            label: "IDX Constituents",
            data: assetPts,
            backgroundColor: palette.inkMuted,
            pointRadius: 5
          },
          {
            label: "Min-Variance",
            data: [{ x: ef.portfolios.min_variance.vol_pct, y: ef.portfolios.min_variance.ret_pct }],
            backgroundColor: palette.chart2,
            borderColor: palette.inkPrimary,
            borderWidth: active === "min_variance" ? 2.5 : 1,
            pointRadius: active === "min_variance" ? 10 : 6
          },
          {
            label: "Max-Sharpe",
            data: [{ x: ef.portfolios.max_sharpe.vol_pct, y: ef.portfolios.max_sharpe.ret_pct }],
            backgroundColor: palette.chart3,
            borderColor: palette.inkPrimary,
            borderWidth: active === "max_sharpe" ? 2.5 : 1,
            pointRadius: active === "max_sharpe" ? 10 : 6
          },
          {
            label: "Equal-Weight",
            data: [{ x: ef.portfolios.equal_weight.vol_pct, y: ef.portfolios.equal_weight.ret_pct }],
            backgroundColor: palette.chart4,
            borderColor: palette.inkPrimary,
            borderWidth: active === "equal_weight" ? 2.5 : 1,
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
                return prefix + ": Vol " + Number(raw.x).toFixed(2) + "%, Ret " + Number(raw.y).toFixed(2) + "%";
              }
            }
          }
        },
        scales: baseScales(palette, "Annualized Volatility (%)", "Annualized Expected Return (%)")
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
            label: "Min-Variance (%)",
            data: weights.min_variance_pct,
            backgroundColor: withAlpha(palette.chart2, active === "min_variance" ? 0.92 : 0.3),
            borderRadius: 4
          },
          {
            label: "Max-Sharpe (%)",
            data: weights.max_sharpe_pct,
            backgroundColor: withAlpha(palette.chart3, active === "max_sharpe" ? 0.92 : 0.3),
            borderRadius: 4
          },
          {
            label: "Equal-Weight (%)",
            data: weights.equal_weight_pct,
            backgroundColor: withAlpha(palette.chart4, active === "equal_weight" ? 0.92 : 0.3),
            borderRadius: 4
          }
        ]
      },
      options: baseOptions(palette, {
        scales: baseScales(palette, "IDX Ticker", "Portfolio Weight (%)", {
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
            label: "Min-Variance EWMA Vol (%)",
            data: ewma.min_variance_vol_pct,
            borderColor: active === "min_variance" ? palette.chart2 : withAlpha(palette.chart2, 0.4),
            borderWidth: active === "min_variance" ? 3 : 1.6,
            pointRadius: 0,
            tension: 0.25
          },
          {
            label: "Max-Sharpe EWMA Vol (%)",
            data: ewma.max_sharpe_vol_pct,
            borderColor: active === "max_sharpe" ? palette.chart3 : withAlpha(palette.chart3, 0.4),
            borderWidth: active === "max_sharpe" ? 3 : 1.6,
            pointRadius: 0,
            tension: 0.25
          },
          {
            label: "Equal-Weight EWMA Vol (%)",
            data: ewma.equal_weight_vol_pct,
            borderColor: active === "equal_weight" ? palette.chart4 : withAlpha(palette.chart4, 0.4),
            borderWidth: active === "equal_weight" ? 3 : 1.6,
            pointRadius: 0,
            tension: 0.25
          }
        ]
      },
      options: baseOptions(palette, {
        scales: baseScales(palette, "Trading Date", "Annualized EWMA Volatility (%)", {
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
            label: "Min-Variance Drawdown (%)",
            data: dd.min_variance_dd_pct,
            borderColor: active === "min_variance" ? palette.chart2 : withAlpha(palette.chart2, 0.4),
            backgroundColor: active === "min_variance" ? withAlpha(palette.chart2, 0.16) : "transparent",
            fill: active === "min_variance",
            borderWidth: active === "min_variance" ? 2.8 : 1.6,
            pointRadius: 0,
            tension: 0.2
          },
          {
            label: "Max-Sharpe Drawdown (%)",
            data: dd.max_sharpe_dd_pct,
            borderColor: active === "max_sharpe" ? palette.chart3 : withAlpha(palette.chart3, 0.4),
            backgroundColor: active === "max_sharpe" ? withAlpha(palette.chart3, 0.16) : "transparent",
            fill: active === "max_sharpe",
            borderWidth: active === "max_sharpe" ? 2.8 : 1.6,
            pointRadius: 0,
            tension: 0.2
          },
          {
            label: "Equal-Weight Drawdown (%)",
            data: dd.equal_weight_dd_pct,
            borderColor: active === "equal_weight" ? palette.chart4 : withAlpha(palette.chart4, 0.4),
            backgroundColor: active === "equal_weight" ? withAlpha(palette.chart4, 0.16) : "transparent",
            fill: active === "equal_weight",
            borderWidth: active === "equal_weight" ? 2.8 : 1.6,
            pointRadius: 0,
            tension: 0.2
          }
        ]
      },
      options: baseOptions(palette, {
        scales: baseScales(palette, "Trading Date", "Underwater Drawdown (%)", {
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
