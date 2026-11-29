/* Interactive Case Study Deep-Dive controller for case-study.html. */

(function (global) {
  "use strict";

  function buildDataTableCard(title, columns, rows, highlightFn) {
    const L = global.PortfolioLoader;
    const theadRow = L.createEl("tr");
    columns.forEach(function (col) {
      theadRow.appendChild(
        L.createEl("th", {
          className: col.numeric ? "num-cell" : "",
          text: col.label
        })
      );
    });

    const tbody = L.createEl("tbody");
    rows.forEach(function (row) {
      const tr = L.createEl("tr", {
        className: highlightFn && highlightFn(row) ? "is-highlighted" : ""
      });
      columns.forEach(function (col) {
        const raw = row[col.key];
        const formatted = typeof col.format === "function" ? col.format(raw, row) : String(raw ?? "—");
        tr.appendChild(
          L.createEl("td", {
            className: col.numeric ? "num-cell" : "",
            text: formatted
          })
        );
      });
      tbody.appendChild(tr);
    });

    return L.createEl("article", {
      className: "surface-card table-card",
      children: [
        L.createEl("h3", { text: title }),
        L.createEl("div", {
          className: "table-scroll",
          children: [
            L.createEl("table", {
              className: "data-table",
              children: [
                L.createEl("thead", { children: [theadRow] }),
                tbody
              ]
            })
          ]
        })
      ]
    });
  }

  function createChartCard(canvasId, title, caption, isWide) {
    const L = global.PortfolioLoader;
    return L.createEl("article", {
      className: "surface-card chart-card" + (isWide ? " is-wide" : ""),
      children: [
        L.createEl("div", {
          className: "chart-card-head",
          children: [
            L.createEl("h3", { text: title }),
            L.createEl("p", { className: "chart-card-caption", text: caption })
          ]
        }),
        L.createEl("div", {
          className: "chart-canvas-wrap",
          children: [
            L.createEl("canvas", {
              attrs: {
                id: canvasId,
                role: "img",
                "aria-label": title
              }
            })
          ]
        })
      ]
    });
  }

  function formatCohortCutoff(raw) {
    const match = /^(\d{4})-(\d{2})$/.exec(String(raw || "").trim());
    if (!match) return String(raw || "final");
    const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1));
    return dt.toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  }

  function buildCohortHeatmapCard(heatmap) {
    const L = global.PortfolioLoader;
    const cohorts = Array.isArray(heatmap.cohorts) ? heatmap.cohorts : [];
    const cutoffLabel = cohorts.length ? formatCohortCutoff(cohorts[cohorts.length - 1]) : "final";
    const headRow = L.createEl("tr", {
      children: [L.createEl("th", { text: "Cohort" })]
    });
    (heatmap.months || []).forEach(function (m) {
      headRow.appendChild(L.createEl("th", { className: "num-cell", text: m }));
    });

    const tbody = L.createEl("tbody");
    cohorts.forEach(function (cohort, rIdx) {
      const tr = L.createEl("tr", {
        children: [L.createEl("td", { text: cohort })]
      });
      const rowVals = heatmap.matrix[rIdx] || [];
      rowVals.forEach(function (val) {
        if (val === null || val === undefined || !Number.isFinite(Number(val))) {
          tr.appendChild(L.createEl("td", { className: "heatmap-cell heatmap-cell-empty", text: "—" }));
          return;
        }
        const pct = Number(val);
        const alpha = Math.max(0.06, Math.min(0.62, (pct / 100) * 0.58));
        const td = L.createEl("td", {
          className: "heatmap-cell num-cell",
          text: pct.toFixed(1) + "%"
        });
        td.style.backgroundColor = "rgba(var(--heatmap-rgb), " + alpha.toFixed(3) + ")";
        td.style.fontWeight = pct >= 50 ? "700" : "500";
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });

    return L.createEl("article", {
      className: "surface-card chart-card is-wide",
      children: [
        L.createEl("div", {
          className: "chart-card-head",
          children: [
            L.createEl("h3", { text: "Monthly Cohort Retention Matrix (M0–M11)" }),
            L.createEl("p", {
              className: "chart-card-caption",
              text: "Right-censored diagonal layout: cells marked — fall outside the " + cutoffLabel + " observation cutoff."
            })
          ]
        }),
        L.createEl("div", {
          className: "heatmap-wrap",
          children: [
            L.createEl("table", {
              className: "heatmap-table",
              children: [
                L.createEl("thead", { children: [headRow] }),
                tbody
              ]
            })
          ]
        })
      ]
    });
  }

  function renderStatCards(container, stats) {
    const L = global.PortfolioLoader;
    L.clearEl(container);
    stats.forEach(function (st) {
      container.appendChild(
        L.createEl("div", {
          className: "explorer-stat",
          children: [
            L.createEl("div", { className: "explorer-stat-label", text: st.label }),
            L.createEl("div", { className: "explorer-stat-value", text: st.value }),
            st.note ? L.createEl("div", { className: "explorer-stat-note", text: st.note }) : null
          ]
        })
      );
    });
  }

  /* ------------------------------------------------------------------------ */
  /* Header, Switcher & Core Case Sections                                    */
  /* ------------------------------------------------------------------------ */

  function renderTopBar(data, activeCase) {
    const L = global.PortfolioLoader;
    const switcher = document.getElementById("case-switcher");
    if (switcher) {
      L.clearEl(switcher);
      (data.case_studies || []).forEach(function (cs) {
        const isCurrent = activeCase && cs.slug === activeCase.slug;
        switcher.appendChild(
          L.createEl("a", {
            className: "case-switch-pill" + (isCurrent ? " is-active" : ""),
            text: cs.number,
            attrs: {
              href: "case-study.html?id=" + encodeURIComponent(cs.slug),
              title: cs.title,
              "aria-current": isCurrent ? "page" : null
            }
          })
        );
      });
    }
    const cvLink = document.getElementById("case-cv-link");
    if (cvLink && data.profile && data.profile.cv_url) {
      cvLink.setAttribute("href", data.profile.cv_url);
    }
  }

  function renderNotFoundState(data, unknownSlug) {
    const L = global.PortfolioLoader;
    const main = document.getElementById("case-main-content");
    if (!main) return;
    L.clearEl(main);

    const linksRow = L.createEl("div", {
      className: "hero-cta-row",
      attrs: { style: "justify-content: center; margin-top: 1.25rem;" }
    });
    linksRow.appendChild(
      L.createEl("a", {
        className: "btn btn-primary",
        text: "Back to Portfolio",
        attrs: { href: "index.html#case-studies" }
      })
    );
    (data.case_studies || []).forEach(function (cs) {
      linksRow.appendChild(
        L.createEl("a", {
          className: "btn btn-secondary btn-sm",
          text: cs.number + " · " + cs.domain.split("&")[0].trim(),
          attrs: { href: "case-study.html?id=" + encodeURIComponent(cs.slug) }
        })
      );
    });

    main.appendChild(
      L.createEl("section", {
        className: "container",
        children: [
          L.createEl("div", {
            className: "surface-card empty-state-card",
            children: [
              L.createEl("span", { className: "section-kicker", text: "Case Study Not Found" }),
              L.createEl("h1", { className: "section-title", text: "No case study matches \"" + unknownSlug + "\"" }),
              L.createEl("p", {
                className: "section-subtitle",
                text: "Select one of the four verified quantitative case studies below or return to the portfolio overview."
              }),
              linksRow
            ]
          })
        ]
      })
    );
  }

  function renderCaseHeaderAndNarrative(cs) {
    const L = global.PortfolioLoader;
    document.title = cs.number + " · " + cs.title + " | Fatkhul Barri";

    const prov = L.getProvenanceInfo(cs);
    const provBanner = document.getElementById("case-provenance-banner");
    if (provBanner) {
      L.clearEl(provBanner);
      provBanner.appendChild(
        L.createEl("span", {
          className: "provenance-badge " + prov.toneClass,
          children: [
            L.createSvgIcon("shield"),
            L.createEl("span", { text: prov.badgeText })
          ]
        })
      );
      provBanner.appendChild(
        L.createEl("p", {
          className: "provenance-banner-note",
          text: prov.explanation + " (Mode: " + cs.data_source_mode + ")"
        })
      );
    }

    L.setText(document.getElementById("case-number-domain"), "Case " + cs.number + " · " + cs.domain);
    L.setText(document.getElementById("case-title"), cs.title);
    L.setText(document.getElementById("case-subtitle"), cs.subtitle);

    const tagsEl = document.getElementById("case-tags");
    if (tagsEl) {
      L.clearEl(tagsEl);
      const mathGroup = L.createEl("div", {
        className: "tag-row",
        children: [L.createEl("span", { className: "tag-group-label", text: "Methods:" })]
      });
      (cs.math_methods || []).forEach(function (m) {
        mathGroup.appendChild(L.createEl("span", { className: "method-pill", text: m }));
      });
      const toolGroup = L.createEl("div", {
        className: "tag-row",
        children: [L.createEl("span", { className: "tag-group-label", text: "Stack:" })]
      });
      (cs.tools || []).forEach(function (t) {
        toolGroup.appendChild(L.createEl("span", { className: "method-pill", text: t }));
      });
      tagsEl.appendChild(mathGroup);
      tagsEl.appendChild(toolGroup);
    }

    const kpiGrid = document.getElementById("case-kpis-grid");
    if (kpiGrid) {
      L.clearEl(kpiGrid);
      (cs.kpis || []).forEach(function (k) {
        kpiGrid.appendChild(
          L.createEl("article", {
            className: "surface-card kpi-card",
            children: [
              L.createEl("div", { className: "kpi-label", text: k.label }),
              L.createEl("div", { className: "kpi-value", text: k.value }),
              L.createEl("div", { className: "kpi-delta", text: k.delta }),
              L.createEl("p", { className: "kpi-detail", text: k.detail })
            ]
          })
        );
      });
    }

    L.setText(document.getElementById("case-problem-text"), cs.business_problem);
    L.setText(document.getElementById("case-summary-text"), cs.executive_summary);

    const stepsEl = document.getElementById("case-steps-list");
    if (stepsEl) {
      L.clearEl(stepsEl);
      (cs.methodology_steps || []).forEach(function (step) {
        stepsEl.appendChild(L.createEl("li", { text: step }));
      });
    }

    const mathGrid = document.getElementById("case-math-grid");
    if (mathGrid) {
      L.clearEl(mathGrid);
      const formulas = Array.isArray(cs.math_formulation)
        ? cs.math_formulation
        : [cs.math_formulation && cs.math_formulation.equation].filter(Boolean);
      formulas.forEach(function (tex, idx) {
        mathGrid.appendChild(
          L.createEl("div", {
            className: "math-card",
            children: [
              L.createEl("div", { className: "math-card-label", text: "Equation (" + (idx + 1) + ")" }),
              L.renderMathFormula(tex)
            ]
          })
        );
      });
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Case-Specific Explorers, Charts & Tables                                 */
  /* ------------------------------------------------------------------------ */

  function setupCase1(cs, state) {
    const L = global.PortfolioLoader;
    const C = global.PortfolioCharts;
    const explorer = document.getElementById("explorer-container");
    const chartsGrid = document.getElementById("case-charts-grid");
    const tablesStack = document.getElementById("case-tables-stack");
    const channels = Object.keys(cs.charts.survival_curves.channels || {});
    const econRows = cs.tables.channel_economics || [];
    if (!state.case1Channel) state.case1Channel = "All";

    const rfmRows = cs.tables.rfm_summary || [];
    const topTwoShareRev = rfmRows.slice(0, 2).reduce(function (s, r) { return s + (Number(r.revenue_share_pct) || 0); }, 0);
    const topTwoShareCust = rfmRows.slice(0, 2).reduce(function (s, r) { return s + (Number(r.customer_share_pct) || 0); }, 0);

    L.clearEl(chartsGrid);
    chartsGrid.appendChild(
      createChartCard(
        "case1-survival-canvas",
        "Kaplan-Meier Channel Survival Curves & Greenwood 95% CI",
        "Right-censored retention probability across tenure months M0–M11. Select a channel above to isolate its 95% confidence band.",
        true
      )
    );
    chartsGrid.appendChild(
      createChartCard(
        "case1-rfm-canvas",
        "RFM Behavioral Segment Concentration (Pareto)",
        "Top-2 segments drive " + topTwoShareRev.toFixed(1) + "% of net revenue from " + topTwoShareCust.toFixed(1) + "% of customers.",
        false
      )
    );
    chartsGrid.appendChild(
      createChartCard(
        "case1-revenue-canvas",
        "Monthly Net Revenue & Completed Order Volume",
        "Completed transactions only (status = 'completed') across the " + (cs.charts.monthly_revenue.months || []).length + "-month observation window.",
        false
      )
    );
    chartsGrid.appendChild(buildCohortHeatmapCard(cs.charts.cohort_heatmap));

    function renderExplorer() {
      L.clearEl(explorer);
      const controls = L.createEl("div", { className: "explorer-controls" });
      ["All"].concat(channels).forEach(function (ch) {
        const active = state.case1Channel === ch;
        const btn = L.createEl("button", {
          className: "filter-pill" + (active ? " is-active" : ""),
          text: ch === "All" ? "All Channels" : ch,
          attrs: { type: "button", "aria-pressed": active ? "true" : "false" }
        });
        btn.addEventListener("click", function () {
          state.case1Channel = ch;
          renderExplorer();
          if (C) {
            C.renderCase1Survival("case1-survival-canvas", cs.charts.survival_curves, state.case1Channel);
          }
        });
        controls.appendChild(btn);
      });

      const statsGrid = L.createEl("div", { className: "explorer-stats-grid" });
      if (state.case1Channel === "All") {
        const best = econRows[0] || {};
        const worst = econRows[econRows.length - 1] || {};
        const totalCust = econRows.reduce(function (s, r) { return s + (r.customers || 0); }, 0);
        const channelNote = econRows.length === 1 ? "1 acquisition channel" : econRows.length + " acquisition channels";
        renderStatCards(statsGrid, [
          { label: "Total Customers", value: L.formatNumber(totalCust), note: channelNote },
          { label: "Top M6 Survival", value: L.formatPct(best.m6_survival_pct), note: best.channel + " lead" },
          { label: "Lowest M6 Survival", value: L.formatPct(worst.m6_survival_pct), note: worst.channel + " churn cliff" },
          { label: "Peak 12M LTV:CAC", value: (best.ltv_cac_ratio || 0).toFixed(2) + "x", note: L.formatIdrCompact(best.ltv_12m_idr) + " LTV" }
        ]);
      } else {
        const row = econRows.find(function (r) { return r.channel === state.case1Channel; }) || {};
        renderStatCards(statsGrid, [
          { label: "Selected Channel", value: row.channel || state.case1Channel, note: L.formatNumber(row.customers) + " customers" },
          { label: "Repeat Rate", value: L.formatPct(row.repeat_rate_pct), note: "2+ completed orders" },
          { label: "M6 Survival", value: L.formatPct(row.m6_survival_pct), note: "Kaplan-Meier estimate" },
          { label: "12M Survival LTV", value: L.formatIdrCompact(row.ltv_12m_idr), note: "Discounted at 1.0%/mo" },
          { label: "LTV:CAC Ratio", value: (row.ltv_cac_ratio || 0).toFixed(2) + "x", note: "CAC " + L.formatIdrCompact(row.cac_idr) }
        ]);
      }

      explorer.appendChild(
        L.createEl("div", {
          className: "explorer-header",
          children: [
            L.createEl("div", {
              children: [
                L.createEl("span", { className: "section-kicker", text: "Interactive Channel Explorer" }),
                L.createEl("h3", { className: "skill-card-title", text: "Focus Acquisition Channel & 95% Greenwood Confidence Band" })
              ]
            }),
            controls
          ]
        })
      );
      explorer.appendChild(statsGrid);
    }

    function drawCharts() {
      if (!C) return;
      C.renderCase1Survival("case1-survival-canvas", cs.charts.survival_curves, state.case1Channel);
      C.renderCase1RfmPareto("case1-rfm-canvas", cs.charts.rfm_pareto);
      C.renderCase1MonthlyRevenue("case1-revenue-canvas", cs.charts.monthly_revenue);
    }

    L.clearEl(tablesStack);
    tablesStack.appendChild(
      buildDataTableCard(
        "Channel Retention & Payback Unit Economics",
        [
          { key: "channel", label: "Channel" },
          { key: "customers", label: "Customers", numeric: true, format: function (v) { return L.formatNumber(v); } },
          { key: "repeat_rate_pct", label: "Repeat Rate", numeric: true, format: function (v) { return L.formatPct(v); } },
          { key: "m6_survival_pct", label: "M6 Survival", numeric: true, format: function (v) { return L.formatPct(v); } },
          { key: "ltv_12m_idr", label: "12M Survival LTV", numeric: true, format: function (v) { return L.formatIdrCompact(v); } },
          { key: "cac_idr", label: "Channel CAC", numeric: true, format: function (v) { return L.formatIdrCompact(v); } },
          { key: "ltv_cac_ratio", label: "LTV:CAC", numeric: true, format: function (v) { return Number(v).toFixed(2) + "x"; } }
        ],
        econRows
      )
    );
    tablesStack.appendChild(
      buildDataTableCard(
        "RFM Quartile Segment Summary (NTILE(4))",
        [
          { key: "segment", label: "Segment" },
          { key: "customers", label: "Customers", numeric: true, format: function (v) { return L.formatNumber(v); } },
          { key: "customer_share_pct", label: "Customer Share", numeric: true, format: function (v) { return L.formatPct(v); } },
          { key: "revenue_share_pct", label: "Revenue Share", numeric: true, format: function (v) { return L.formatPct(v); } },
          { key: "avg_recency_days", label: "Avg Recency (Days)", numeric: true, format: function (v) { return Number(v).toFixed(1); } },
          { key: "avg_orders", label: "Avg Orders", numeric: true, format: function (v) { return Number(v).toFixed(2); } }
        ],
        cs.tables.rfm_summary || []
      )
    );

    renderExplorer();
    drawCharts();
    return drawCharts;
  }

  function setupCase2(cs, state) {
    const L = global.PortfolioLoader;
    const C = global.PortfolioCharts;
    const explorer = document.getElementById("explorer-container");
    const chartsGrid = document.getElementById("case-charts-grid");
    const tablesStack = document.getElementById("case-tables-stack");
    const sm = cs.tables.summary_metrics || {};
    const post = cs.charts.bayesian_posterior || {};
    if (!state.case2Mode) state.case2Mode = "frequentist";

    L.clearEl(chartsGrid);
    chartsGrid.appendChild(
      createChartCard(
        "case2-posterior-canvas",
        "Bayesian Beta(1, 1) Posterior Conversion Densities",
        "P(Treatment > Control) = " + (post.prob_b_beats_a * 100).toFixed(2) + "% with expected loss " + Number(post.expected_loss_b_pp).toFixed(4) + " pp.",
        false
      )
    );
    chartsGrid.appendChild(
      createChartCard(
        "case2-power-canvas",
        "Statistical Power Curve: Raw vs CUPED Estimator",
        "Pre-30d spend adjustment reaches 80% statistical power at substantially smaller arm sizes.",
        false
      )
    );
    chartsGrid.appendChild(
      createChartCard(
        "case2-cuped-canvas",
        "CUPED Variance Reduction on Revenue Per Session (IDR)",
        "Covariate adjustment cuts RPU estimator variance by " + Number(cs.charts.cuped_comparison.variance_reduction_pct).toFixed(2) + "%.",
        false
      )
    );
    chartsGrid.appendChild(
      createChartCard(
        "case2-segment-canvas",
        "Device-Stratified Conversion Parity (Simpson's Paradox Check)",
        "Positive conversion and RPU lifts hold independently across both Mobile and Desktop segments.",
        false
      )
    );

    function renderExplorer() {
      L.clearEl(explorer);
      const controls = L.createEl("div", { className: "explorer-controls" });
      [
        { id: "frequentist", label: "Frequentist Z-Test" },
        { id: "cuped", label: "CUPED Variance Reduction" },
        { id: "bayesian", label: "Bayesian Expected Loss" }
      ].forEach(function (mode) {
        const active = state.case2Mode === mode.id;
        const btn = L.createEl("button", {
          className: "filter-pill" + (active ? " is-active" : ""),
          text: mode.label,
          attrs: { type: "button", "aria-pressed": active ? "true" : "false" }
        });
        btn.addEventListener("click", function () {
          state.case2Mode = mode.id;
          renderExplorer();
        });
        controls.appendChild(btn);
      });

      const segRows = cs.tables.segment_table || [];
      const totalSessions = segRows.reduce(function (s, r) {
        return s + (Number(r.n_control) || 0) + (Number(r.n_treatment) || 0);
      }, 0);
      const statsGrid = L.createEl("div", { className: "explorer-stats-grid" });
      if (state.case2Mode === "frequentist") {
        renderStatCards(statsGrid, [
          { label: "Control vs Treatment CR", value: L.formatPct(sm.cr_control_pct) + " vs " + L.formatPct(sm.cr_treatment_pct), note: L.formatNumber(totalSessions) + " sessions" },
          { label: "Absolute / Relative Lift", value: "+" + Number(sm.abs_lift_pp).toFixed(2) + " pp", note: "+" + Number(sm.rel_lift_pct).toFixed(2) + "% relative" },
          { label: "Two-Proportion Z / p", value: "Z = " + Number(sm.z_stat).toFixed(2), note: "p = " + Number(sm.freq_p_value).toExponential(2) },
          { label: "95% Confidence Interval", value: "[+" + Number(sm.ci_95_low_pp).toFixed(2) + ", +" + Number(sm.ci_95_high_pp).toFixed(2) + "] pp", note: "Unpooled Wald CI" },
          { label: "SRM & Latency Guardrail", value: "PASS (p=" + Number(sm.srm_p_value).toFixed(3) + ")", note: "Latency +" + Number(sm.latency_diff_ms).toFixed(2) + " ms (<5 ms)" }
        ]);
      } else if (state.case2Mode === "cuped") {
        renderStatCards(statsGrid, [
          { label: "Raw RPU Diff", value: "+" + L.formatIdrCompact(sm.raw_rpu_diff_idr), note: "SE " + L.formatIdrCompact(sm.raw_se_idr) },
          { label: "CUPED RPU Diff", value: "+" + L.formatIdrCompact(sm.cuped_rpu_diff_idr), note: "SE " + L.formatIdrCompact(sm.cuped_se_idr) },
          { label: "SE² Variance Reduction", value: "-" + Number(sm.cuped_variance_reduction_pct).toFixed(2) + "%", note: "Covariate: pre_spend_30d" },
          { label: "CUPED 95% CI", value: "[" + L.formatIdrCompact(sm.cuped_ci_95_low_idr) + ", " + L.formatIdrCompact(sm.cuped_ci_95_high_idr) + "]", note: "Tighter decision bounds" },
          { label: "CUPED p-value", value: Number(sm.cuped_p_value).toExponential(2), note: "Statistically decisive" }
        ]);
      } else {
        const ci = post.credible_interval_95_pp || [0, 0];
        renderStatCards(statsGrid, [
          { label: "P(Treatment > Control)", value: (Number(post.prob_b_beats_a) * 100).toFixed(2) + "%", note: "Uniform Beta(1, 1) prior" },
          { label: "Expected Loss (Ship B)", value: Number(post.expected_loss_b_pp).toFixed(4) + " pp", note: "Negligible downside risk" },
          { label: "Expected Loss (Keep A)", value: Number(post.expected_loss_a_pp).toFixed(4) + " pp", note: "Opportunity cost of holding" },
          { label: "95% Credible Lift", value: "[+" + Number(ci[0]).toFixed(2) + ", +" + Number(ci[1]).toFixed(2) + "] pp", note: "Monte Carlo posterior" },
          { label: "Release Decision", value: sm.decision || "SHIP", note: "Roll out to 100% traffic" }
        ]);
      }

      explorer.appendChild(
        L.createEl("div", {
          className: "explorer-header",
          children: [
            L.createEl("div", {
              children: [
                L.createEl("span", { className: "section-kicker", text: "Interactive Inference Switcher" }),
                L.createEl("h3", { className: "skill-card-title", text: "Compare Frequentist, CUPED & Bayesian Decision Readouts" })
              ]
            }),
            controls
          ]
        })
      );
      explorer.appendChild(statsGrid);
    }

    function drawCharts() {
      if (!C) return;
      C.renderCase2Posterior("case2-posterior-canvas", cs.charts.bayesian_posterior);
      C.renderCase2PowerCurve("case2-power-canvas", cs.charts.power_curve);
      C.renderCase2CupedComparison("case2-cuped-canvas", cs.charts.cuped_comparison);
      C.renderCase2SegmentBreakdown("case2-segment-canvas", cs.charts.segment_breakdown);
    }

    L.clearEl(tablesStack);
    tablesStack.appendChild(
      buildDataTableCard(
        "Device-Stratified Experiment Parity (Simpson's Paradox Audit)",
        [
          { key: "segment", label: "Device Tier" },
          { key: "n_control", label: "n Control", numeric: true, format: function (v) { return L.formatNumber(v); } },
          { key: "n_treatment", label: "n Treatment", numeric: true, format: function (v) { return L.formatNumber(v); } },
          { key: "cr_control_pct", label: "Control CR", numeric: true, format: function (v) { return L.formatPct(v, 3); } },
          { key: "cr_treatment_pct", label: "Treatment CR", numeric: true, format: function (v) { return L.formatPct(v, 3); } },
          { key: "lift_pp", label: "Lift (pp)", numeric: true, format: function (v) { return "+" + Number(v).toFixed(3) + " pp"; } },
          { key: "cuped_rpu_lift_idr", label: "CUPED RPU Lift", numeric: true, format: function (v) { return "+" + L.formatIdrCompact(v); } }
        ],
        cs.tables.segment_table || []
      )
    );

    const summaryRows = [
      { metric: "SRM Chi-Square / p-value", value: Number(sm.srm_chi2).toFixed(2) + " / p = " + Number(sm.srm_p_value).toFixed(4), note: "50/50 split validity" },
      { metric: "Conversion Lift (Abs / Rel)", value: "+" + Number(sm.abs_lift_pp).toFixed(3) + " pp (+" + Number(sm.rel_lift_pct).toFixed(2) + "%)", note: "Z = " + Number(sm.z_stat).toFixed(3) },
      { metric: "CUPED RPU Lift & Variance Cut", value: "+" + L.formatIdrCompact(sm.cuped_rpu_diff_idr) + " (-" + Number(sm.cuped_variance_reduction_pct).toFixed(2) + "% var)", note: "SE reduced from " + L.formatIdrCompact(sm.raw_se_idr) + " to " + L.formatIdrCompact(sm.cuped_se_idr) },
      { metric: "Bayesian Ship Decision", value: (sm.decision || "SHIP") + " (P(B>A)=" + (Number(sm.bayesian_prob_b_beats_a) * 100).toFixed(2) + "%)", note: "Loss B = " + Number(sm.bayesian_expected_loss_b_pp).toFixed(4) + " pp" }
    ];
    tablesStack.appendChild(
      buildDataTableCard(
        "Consolidated Guardrail & Inference Summary",
        [
          { key: "metric", label: "Statistical Audit" },
          { key: "value", label: "Measured Value", numeric: true },
          { key: "note", label: "Interpretation" }
        ],
        summaryRows
      )
    );

    renderExplorer();
    drawCharts();
    return drawCharts;
  }

  function setupCase3(cs, state) {
    const L = global.PortfolioLoader;
    const C = global.PortfolioCharts;
    const explorer = document.getElementById("explorer-container");
    const chartsGrid = document.getElementById("case-charts-grid");
    const tablesStack = document.getElementById("case-tables-stack");
    const pc = cs.charts.profit_curve;
    const meta = cs.metadata || {};
    const decileLoansSum = (cs.tables.decile_capture || []).reduce(function (s, r) {
      return s + (Number(r.loans) || 0);
    }, 0);
    const holdoutLoans = Number(meta.test_size) || decileLoansSum;
    const trainLoans = Number(meta.train_size) || 0;
    const unitEcon = meta.unit_economics || {};
    const margin = Number(unitEcon.interest_margin) || 0.18;
    const lgd = Number(unitEcon.lgd) || 0.7;
    const breakevenPct = (margin / (margin + lgd)) * 100;
    const optimalIdx = Math.max(
      0,
      pc.cutoffs_pct.findIndex(function (c) { return Math.abs(c - pc.optimal_cutoff_pct) < 0.05; })
    );
    if (typeof state.case3Index !== "number") {
      state.case3Index = optimalIdx;
    }

    L.clearEl(chartsGrid);
    chartsGrid.appendChild(
      createChartCard(
        "case3-profit-canvas",
        "Expected & Realized Holdout Portfolio Profit vs PD Approval Cutoff",
        "Sweep of " + pc.cutoffs_pct.length + " underwriting thresholds on untouched n=" + L.formatNumber(holdoutLoans) + " holdout loans (" + (margin * 100).toFixed(0) + "% interest margin, " + (lgd * 100).toFixed(0) + "% LGD). Slide threshold above to inspect trade-offs.",
        true
      )
    );
    chartsGrid.appendChild(
      createChartCard(
        "case3-roc-canvas",
        "Holdout ROC Curve & KS Separation",
        "Strictly evaluated on frozen train WoE/IV pipeline (AUC " + cs.charts.roc_curve.auc.toFixed(3) + ", KS " + (cs.charts.roc_curve.ks_stat * 100).toFixed(1) + "%).",
        false
      )
    );
    chartsGrid.appendChild(
      createChartCard(
        "case3-iv-canvas",
        "Train-Only Information Value (IV) Ranking",
        "Laplace-smoothed (+0.5) WoE/IV computed solely on n=" + L.formatNumber(trainLoans) + " train records to eliminate data leakage.",
        false
      )
    );

    L.clearEl(explorer);
    const sliderInput = L.createEl("input", {
      className: "slider-range",
      attrs: {
        id: "cutoff-slider",
        type: "range",
        min: "0",
        max: String(pc.cutoffs_pct.length - 1),
        step: "1",
        value: String(state.case3Index),
        "aria-label": "Probability of Default approval cutoff slider"
      }
    });
    const sliderBadge = L.createEl("span", { className: "slider-readout kpi-value" });
    const resetBtn = L.createEl("button", {
      className: "btn btn-secondary btn-sm",
      text: "Reset to Optimal (" + pc.optimal_cutoff_pct.toFixed(2) + "%)",
      attrs: { type: "button" }
    });
    const statsGrid = L.createEl("div", { className: "explorer-stats-grid" });

    explorer.appendChild(
      L.createEl("div", {
        className: "explorer-header",
        children: [
          L.createEl("div", {
            children: [
              L.createEl("span", { className: "section-kicker", text: "Live Underwriting Simulator" }),
              L.createEl("h3", { className: "skill-card-title", text: "Interactive PD Approval Cutoff Explorer (Holdout Portfolio)" })
            ]
          }),
          resetBtn
        ]
      })
    );
    explorer.appendChild(
      L.createEl("div", {
        className: "slider-control",
        children: [
          L.createEl("div", {
            className: "slider-top-row",
            children: [
              L.createEl("label", {
                attrs: { for: "cutoff-slider" },
                text: "Maximum Approved Probability of Default (PD Cutoff):"
              }),
              sliderBadge
            ]
          }),
          sliderInput
        ]
      })
    );
    explorer.appendChild(statsGrid);

    function syncSliderReadout(redrawChart) {
      const idx = Math.max(0, Math.min(pc.cutoffs_pct.length - 1, Number(state.case3Index) || 0));
      state.case3Index = idx;
      sliderInput.value = String(idx);
      const cutoff = pc.cutoffs_pct[idx];
      const approveAllM = pc.approve_all_profit_idr / 1e6;
      const expProfitM = pc.expected_profit_million_idr[idx];
      const realProfitM = pc.realized_profit_million_idr[idx];
      const deltaVsAllM = expProfitM - approveAllM;
      const isOptimal = idx === optimalIdx;

      L.setText(sliderBadge, "PD <= " + cutoff.toFixed(2) + "%" + (isOptimal ? " (Optimal)" : ""));
      renderStatCards(statsGrid, [
        { label: "PD Cutoff Threshold", value: "<= " + cutoff.toFixed(2) + "%", note: isOptimal ? "Profit-maximizing point" : "Break-even PD: " + breakevenPct.toFixed(2) + "%" },
        { label: "Approval Rate", value: pc.approval_rate_pct[idx].toFixed(2) + "%", note: L.formatNumber(Math.round((pc.approval_rate_pct[idx] / 100) * holdoutLoans)) + " / " + L.formatNumber(holdoutLoans) + " loans" },
        { label: "Expected NPL", value: pc.expected_npl_pct[idx].toFixed(2) + "%", note: "Predicted portfolio default" },
        { label: "Realized Holdout NPL", value: pc.realized_npl_pct[idx].toFixed(2) + "%", note: "Actual untouched test defaults" },
        { label: "Expected Profit", value: "Rp " + expProfitM.toFixed(2) + "M", note: (deltaVsAllM >= 0 ? "+" : "") + "Rp " + deltaVsAllM.toFixed(2) + "M vs approve-all" },
        { label: "Realized Profit", value: "Rp " + realProfitM.toFixed(2) + "M", note: "Approve-all: Rp " + approveAllM.toFixed(2) + "M" }
      ]);

      if (redrawChart && C) {
        C.renderCase3ProfitCurve("case3-profit-canvas", pc, idx, { animation: false });
      }
    }

    sliderInput.addEventListener("input", function () {
      state.case3Index = Number(sliderInput.value);
      syncSliderReadout(true);
    });
    resetBtn.addEventListener("click", function () {
      state.case3Index = optimalIdx;
      syncSliderReadout(true);
    });

    function drawCharts() {
      if (!C) return;
      C.renderCase3ProfitCurve("case3-profit-canvas", pc, state.case3Index);
      C.renderCase3RocCurve("case3-roc-canvas", cs.charts.roc_curve);
      C.renderCase3FeatureIv("case3-iv-canvas", cs.charts.feature_iv);
    }

    L.clearEl(tablesStack);
    tablesStack.appendChild(
      buildDataTableCard(
        "Holdout Risk Decile Capture & Lift (n = " + L.formatNumber(holdoutLoans) + " Test Split)",
        [
          { key: "decile", label: "Decile", numeric: true },
          { key: "loans", label: "Loans", numeric: true, format: function (v) { return L.formatNumber(v); } },
          { key: "defaults", label: "Defaults", numeric: true, format: function (v) { return L.formatNumber(v); } },
          { key: "default_rate_pct", label: "Default Rate", numeric: true, format: function (v) { return L.formatPct(v); } },
          { key: "cum_bad_capture_pct", label: "Cum. Bad Capture", numeric: true, format: function (v) { return L.formatPct(v); } },
          { key: "lift", label: "Risk Lift", numeric: true, format: function (v) { return Number(v).toFixed(2) + "x"; } }
        ],
        cs.tables.decile_capture || [],
        function (row) { return row.decile <= 2; }
      )
    );
    tablesStack.appendChild(
      buildDataTableCard(
        "Train-Only Laplace Weight of Evidence & Information Value",
        [
          { key: "feature", label: "Predictor" },
          { key: "iv", label: "Information Value (IV)", numeric: true, format: function (v) { return Number(v).toFixed(4); } },
          { key: "predictive_power", label: "Predictive Tier" }
        ],
        cs.tables.woe_iv_summary || []
      )
    );

    syncSliderReadout(false);
    drawCharts();
    return drawCharts;
  }

  function setupCase4(cs, state) {
    const L = global.PortfolioLoader;
    const C = global.PortfolioCharts;
    const explorer = document.getElementById("explorer-container");
    const chartsGrid = document.getElementById("case-charts-grid");
    const tablesStack = document.getElementById("case-tables-stack");
    const compRows = cs.tables.portfolio_comparison || [];
    const weights = cs.charts.portfolio_weights || {};
    const meta = cs.metadata || {};
    const capitalIdr = Number(meta.reference_capital_idr) || 100000000;
    const rfPct = Number(meta.risk_free_rate_pct) || 6.0;
    const tradingDays = Number(meta.trading_days) || 0;
    const mcSims = Number(meta.mc_simulations) || 10000;
    const mcDays = Number(meta.mc_horizon_days) || 21;
    const ewmaLambda = Number(meta.ewma_lambda) || 0.94;
    const strategies = [
      { id: "min_variance", label: "Min-Variance", tableName: "Min-Variance", weightKey: "min_variance_pct" },
      { id: "max_sharpe", label: "Max-Sharpe", tableName: "Max-Sharpe", weightKey: "max_sharpe_pct" },
      { id: "equal_weight", label: "Equal-Weight", tableName: "Equal-Weight", weightKey: "equal_weight_pct" }
    ];
    if (!state.case4Strategy) state.case4Strategy = "min_variance";

    L.clearEl(chartsGrid);
    chartsGrid.appendChild(
      createChartCard(
        "case4-frontier-canvas",
        "Long-Only Markowitz Efficient Frontier & IDX Constituents",
        cs.charts.efficient_frontier.frontier_vol_pct.length + "-point mean-variance frontier across " + L.formatNumber(tradingDays) + " aligned trading days (rf = " + rfPct.toFixed(1) + "% BI-Rate proxy).",
        false
      )
    );
    chartsGrid.appendChild(
      createChartCard(
        "case4-weights-canvas",
        "Portfolio Allocation Weights by Strategy",
        "Selected strategy bars are highlighted across the " + (weights.tickers || []).length + " liquid IDX blue-chip tickers.",
        false
      )
    );
    chartsGrid.appendChild(
      createChartCard(
        "case4-ewma-canvas",
        "RiskMetrics EWMA Annualized Volatility (lambda = " + ewmaLambda.toFixed(2) + ")",
        "Time-varying volatility regime tracking across Min-Variance, Max-Sharpe, and Equal-Weight.",
        false
      )
    );
    chartsGrid.appendChild(
      createChartCard(
        "case4-drawdown-canvas",
        "Historical Underwater Drawdown Trajectory",
        "Cumulative peak-to-trough drawdown across the 3-year aligned IDX window.",
        false
      )
    );

    function drawCharts() {
      if (!C) return;
      C.renderCase4EfficientFrontier("case4-frontier-canvas", cs.charts.efficient_frontier, state.case4Strategy);
      C.renderCase4PortfolioWeights("case4-weights-canvas", cs.charts.portfolio_weights, state.case4Strategy);
      C.renderCase4EwmaVolatility("case4-ewma-canvas", cs.charts.ewma_volatility, state.case4Strategy);
      C.renderCase4DrawdownCurve("case4-drawdown-canvas", cs.charts.drawdown_curve, state.case4Strategy);
    }

    function renderExplorer() {
      L.clearEl(explorer);
      const activeMeta = strategies.find(function (s) { return s.id === state.case4Strategy; }) || strategies[0];
      const row = compRows.find(function (r) { return r.strategy === activeMeta.tableName; }) || compRows[0] || {};
      const controls = L.createEl("div", { className: "explorer-controls" });
      strategies.forEach(function (st) {
        const active = state.case4Strategy === st.id;
        const btn = L.createEl("button", {
          className: "filter-pill" + (active ? " is-active" : ""),
          text: st.label,
          attrs: { type: "button", "aria-pressed": active ? "true" : "false" }
        });
        btn.addEventListener("click", function () {
          state.case4Strategy = st.id;
          renderExplorer();
          drawCharts();
        });
        controls.appendChild(btn);
      });

      const statsGrid = L.createEl("div", { className: "explorer-stats-grid" });
      renderStatCards(statsGrid, [
        { label: "Annualized Return", value: (row.ann_return_pct >= 0 ? "+" : "") + Number(row.ann_return_pct).toFixed(2) + "%", note: activeMeta.label + " strategy" },
        { label: "Annualized Volatility", value: Number(row.ann_vol_pct).toFixed(2) + "%", note: "252 trading-day scaling" },
        { label: "Sharpe Ratio (rf=" + rfPct.toFixed(1) + "%)", value: (row.sharpe_ratio >= 0 ? "+" : "") + Number(row.sharpe_ratio).toFixed(3), note: "vs " + rfPct.toFixed(1) + "% BI-Rate hurdle" },
        { label: "1M 95% VaR", value: Number(row.var_95_1m_pct).toFixed(2) + "%", note: L.formatIdrCompact(row.var_95_1m_idr) + " on " + L.formatIdrCompact(capitalIdr) },
        { label: "1M 95% CVaR", value: Number(row.cvar_95_1m_pct).toFixed(2) + "%", note: L.formatIdrCompact(row.cvar_95_1m_idr) + " Expected Shortfall" },
        { label: "1M 99% CVaR / Max DD", value: Number(row.cvar_99_1m_pct).toFixed(2) + "% / " + Number(row.max_drawdown_pct).toFixed(2) + "%", note: L.formatIdrCompact(row.cvar_99_1m_idr) + " tail stress" }
      ]);

      const weightRows = (weights.tickers || []).map(function (ticker, idx) {
        const pct = Number((weights[activeMeta.weightKey] || [])[idx] || 0);
        return {
          ticker: ticker,
          weight_pct: pct,
          capital_idr: (pct / 100) * capitalIdr
        };
      });
      const weightMiniTable = buildDataTableCard(
        activeMeta.label + " Capital Allocation Breakdown (" + L.formatIdrCompact(capitalIdr) + " Reference Mandate)",
        [
          { key: "ticker", label: "IDX Ticker" },
          { key: "weight_pct", label: "Target Weight", numeric: true, format: function (v) { return Number(v).toFixed(2) + "%"; } },
          { key: "capital_idr", label: "Allocated Capital", numeric: true, format: function (v) { return L.formatIdrCompact(v); } }
        ],
        weightRows,
        function (r) { return r.weight_pct >= 15; }
      );
      weightMiniTable.style.marginTop = "1rem";

      explorer.appendChild(
        L.createEl("div", {
          className: "explorer-header",
          children: [
            L.createEl("div", {
              children: [
                L.createEl("span", { className: "section-kicker", text: "Interactive Portfolio Strategy Switcher" }),
                L.createEl("h3", { className: "skill-card-title", text: "Inspect Risk-Return, 1M Monte Carlo VaR/CVaR & Ticker Weights" })
              ]
            }),
            controls
          ]
        })
      );
      explorer.appendChild(statsGrid);
      explorer.appendChild(weightMiniTable);
    }

    L.clearEl(tablesStack);
    tablesStack.appendChild(
      buildDataTableCard(
        "Portfolio Strategy Comparison (" + L.formatNumber(mcSims) + "-Path " + mcDays + "-Day Monte Carlo)",
        [
          { key: "strategy", label: "Strategy" },
          { key: "ann_return_pct", label: "Ann. Return", numeric: true, format: function (v) { return Number(v).toFixed(2) + "%"; } },
          { key: "ann_vol_pct", label: "Ann. Vol", numeric: true, format: function (v) { return Number(v).toFixed(2) + "%"; } },
          { key: "sharpe_ratio", label: "Sharpe", numeric: true, format: function (v) { return Number(v).toFixed(3); } },
          { key: "var_95_1m_idr", label: "1M 95% VaR", numeric: true, format: function (v) { return L.formatIdrCompact(v); } },
          { key: "cvar_95_1m_idr", label: "1M 95% CVaR", numeric: true, format: function (v) { return L.formatIdrCompact(v); } },
          { key: "cvar_99_1m_idr", label: "1M 99% CVaR", numeric: true, format: function (v) { return L.formatIdrCompact(v); } },
          { key: "max_drawdown_pct", label: "Max Drawdown", numeric: true, format: function (v) { return Number(v).toFixed(2) + "%"; } }
        ],
        compRows
      )
    );
    tablesStack.appendChild(
      buildDataTableCard(
        "IDX Blue-Chip Constituent Risk & Optimized Weights",
        [
          { key: "ticker", label: "Ticker" },
          { key: "ann_return_pct", label: "Ann. Return", numeric: true, format: function (v) { return Number(v).toFixed(2) + "%"; } },
          { key: "ann_vol_pct", label: "Ann. Vol", numeric: true, format: function (v) { return Number(v).toFixed(2) + "%"; } },
          { key: "sharpe", label: "Sharpe", numeric: true, format: function (v) { return Number(v).toFixed(3); } },
          { key: "max_dd_pct", label: "Max DD", numeric: true, format: function (v) { return Number(v).toFixed(2) + "%"; } },
          { key: "w_min_var_pct", label: "Min-Var Wt", numeric: true, format: function (v) { return Number(v).toFixed(2) + "%"; } },
          { key: "w_max_sharpe_pct", label: "Max-Sharpe Wt", numeric: true, format: function (v) { return Number(v).toFixed(2) + "%"; } }
        ],
        cs.tables.asset_stats || []
      )
    );

    renderExplorer();
    drawCharts();
    return drawCharts;
  }

  /* ------------------------------------------------------------------------ */
  /* SQL Snippet Viewer, Recommendations & Prev/Next Footer                   */
  /* ------------------------------------------------------------------------ */

  function copyViaTextareaFallback(text) {
    return new Promise(function (resolve, reject) {
      let ta = null;
      try {
        if (typeof document === "undefined" || !document.body) {
          reject(new Error("Clipboard copy requires a document body."));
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
        if (ok === false) {
          reject(new Error("Fallback copy command failed."));
          return;
        }
        resolve();
      } catch (err) {
        reject(err);
      } finally {
        if (ta && ta.parentNode) {
          ta.parentNode.removeChild(ta);
        }
      }
    });
  }

  function copyTextSafely(text) {
    const clip = global.navigator && global.navigator.clipboard;
    if (clip && typeof clip.writeText === "function") {
      try {
        return Promise.resolve(clip.writeText(text)).catch(function () {
          return copyViaTextareaFallback(text);
        });
      } catch (_err) {
        return copyViaTextareaFallback(text);
      }
    }
    return copyViaTextareaFallback(text);
  }

  function renderSqlViewer(cs) {
    const L = global.PortfolioLoader;
    const container = document.getElementById("case-sql-viewer");
    if (!container) return;
    L.clearEl(container);

    const snippets = Array.isArray(cs.sql_snippets) ? cs.sql_snippets : [];
    if (!snippets.length) return;

    let activeTab = 0;
    let copyResetTimer = null;
    const tabList = L.createEl("div", { className: "sql-tab-list", attrs: { role: "tablist" } });
    const copyBtn = L.createEl("button", {
      className: "btn btn-secondary btn-sm",
      attrs: { type: "button" },
      children: [L.createSvgIcon("copy"), L.createEl("span", { text: "Copy SQL" })]
    });
    const codeEl = L.createEl("code");
    const preEl = L.createEl("pre", { className: "sql-code-pre", children: [codeEl] });

    function setCopyButtonState(iconName, labelText) {
      L.clearEl(copyBtn);
      copyBtn.appendChild(L.createSvgIcon(iconName));
      copyBtn.appendChild(L.createEl("span", { text: labelText }));
      if (copyResetTimer !== null) {
        clearTimeout(copyResetTimer);
        copyResetTimer = null;
      }
      if (iconName !== "copy") {
        copyResetTimer = setTimeout(function () {
          copyResetTimer = null;
          setCopyButtonState("copy", "Copy SQL");
        }, 1800);
      }
    }

    function updateActiveSnippet() {
      const current = snippets[activeTab] || snippets[0];
      const sqlText = current.sql || current.query || "";
      L.setText(codeEl, sqlText);
      Array.from(tabList.children).forEach(function (btn, idx) {
        const isSel = idx === activeTab;
        btn.className = "sql-tab-btn" + (isSel ? " is-active" : "");
        btn.setAttribute("aria-selected", isSel ? "true" : "false");
      });
    }

    snippets.forEach(function (snip, idx) {
      const btn = L.createEl("button", {
        className: "sql-tab-btn",
        text: snip.title || "Query " + (idx + 1),
        attrs: { type: "button", role: "tab" }
      });
      btn.addEventListener("click", function () {
        activeTab = idx;
        updateActiveSnippet();
      });
      tabList.appendChild(btn);
    });

    copyBtn.addEventListener("click", function () {
      const current = snippets[activeTab] || snippets[0];
      const sqlText = current.sql || current.query || "";
      copyTextSafely(sqlText)
        .then(function () {
          setCopyButtonState("check", "Copied!");
        })
        .catch(function () {
          setCopyButtonState("close", "Copy unavailable");
        });
    });

    container.appendChild(
      L.createEl("div", {
        className: "sql-tabs",
        children: [tabList, copyBtn]
      })
    );
    container.appendChild(preEl);
    updateActiveSnippet();
  }

  function renderRecommendationsAndFooter(data, activeCase) {
    const L = global.PortfolioLoader;
    const recList = document.getElementById("case-recommendations-list");
    if (recList) {
      L.clearEl(recList);
      (activeCase.business_recommendations || []).forEach(function (rec) {
        recList.appendChild(L.createEl("li", { className: "recommendation-item", text: rec }));
      });
    }

    const navFooter = document.getElementById("case-nav-footer");
    if (navFooter) {
      L.clearEl(navFooter);
      const cases = data.case_studies || [];
      const idx = cases.findIndex(function (c) { return c.slug === activeCase.slug; });
      const prev = idx > 0 ? cases[idx - 1] : null;
      const next = idx >= 0 && idx < cases.length - 1 ? cases[idx + 1] : null;

      if (prev) {
        navFooter.appendChild(
          L.createEl("a", {
            className: "surface-card case-nav-link",
            attrs: { href: "case-study.html?id=" + encodeURIComponent(prev.slug) },
            children: [
              L.createEl("span", { className: "case-nav-dir", text: "← Previous Case Study" }),
              L.createEl("span", { className: "case-nav-title", text: prev.number + " · " + prev.title })
            ]
          })
        );
      }
      navFooter.appendChild(
        L.createEl("a", {
          className: "surface-card case-nav-link",
          attrs: { href: "index.html#case-studies" },
          children: [
            L.createEl("span", { className: "case-nav-dir", text: "Portfolio Overview" }),
            L.createEl("span", { className: "case-nav-title", text: "All Quantitative Case Studies" })
          ]
        })
      );
      if (next) {
        navFooter.appendChild(
          L.createEl("a", {
            className: "surface-card case-nav-link",
            attrs: { href: "case-study.html?id=" + encodeURIComponent(next.slug) },
            children: [
              L.createEl("span", { className: "case-nav-dir", text: "Next Case Study →" }),
              L.createEl("span", { className: "case-nav-title", text: next.number + " · " + next.title })
            ]
          })
        );
      }
    }

    const creativeLink = document.getElementById("footer-creative-link");
    if (creativeLink && data.profile && data.profile.creative_portfolio_url) {
      creativeLink.setAttribute("href", data.profile.creative_portfolio_url);
    }
    const genEl = document.getElementById("footer-generated-at");
    if (genEl && activeCase.generated_at) {
      L.setText(genEl, "Case Pipeline Generated: " + activeCase.generated_at);
    }
  }

  function bootstrap() {
    const L = global.PortfolioLoader;
    const C = global.PortfolioCharts;
    if (!L) return;

    const explorerState = {};
    let redrawActiveCharts = null;

    L.initThemeToggle(document.getElementById("theme-toggle"), function () {
      if (typeof redrawActiveCharts === "function") {
        if (C) C.destroyAllCharts();
        redrawActiveCharts();
      }
    });

    L.loadPortfolioData()
      .then(function (data) {
        const cases = Array.isArray(data.case_studies) ? data.case_studies : [];
        const params = new URLSearchParams(global.location ? global.location.search : "");
        const requestedSlug = params.get("id") || params.get("case");
        const activeCase = requestedSlug
          ? cases.find(function (c) { return c.slug === requestedSlug; })
          : cases[0];

        renderTopBar(data, activeCase);
        if (!activeCase) {
          renderNotFoundState(data, requestedSlug || "");
          return;
        }

        renderCaseHeaderAndNarrative(activeCase);
        renderSqlViewer(activeCase);
        renderRecommendationsAndFooter(data, activeCase);

        if (activeCase.slug === "ecommerce-cohort-survival") {
          redrawActiveCharts = setupCase1(activeCase, explorerState);
        } else if (activeCase.slug === "ab-testing-bayesian-cuped") {
          redrawActiveCharts = setupCase2(activeCase, explorerState);
        } else if (activeCase.slug === "fintech-credit-risk-cutoff") {
          redrawActiveCharts = setupCase3(activeCase, explorerState);
        } else if (activeCase.slug === "idx-markowitz-portfolio-risk") {
          redrawActiveCharts = setupCase4(activeCase, explorerState);
        }
      })
      .catch(function (err) {
        renderNotFoundState({ case_studies: [] }, err && err.message ? err.message : "Load error");
      });
  }

  global.PortfolioCaseViewer = {
    copyTextSafely: copyTextSafely
  };

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bootstrap);
    } else {
      bootstrap();
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
