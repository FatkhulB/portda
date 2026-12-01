/* Interactive Case Study Deep-Dive controller for case-study.html (Cobalt/White + EN/ID i18n). */

(function (global) {
  "use strict";

  const CASE_STRINGS = {
    en: {
      "case.skip_to_content": "Skip to case study content",
      "case.all_cases": "All Projects",
      "case.case_prefix": "Project ",
      "case.mode_label": "Source: ",
      "case.methods_label": "Methods:",
      "case.stack_label": "Tools:",
      "case.tldr_title": "Quick Summary",
      "case.tldr_problem": "1. The Question",
      "case.tldr_finding": "2. What We Found",
      "case.tldr_action": "3. Suggested Action",
      "case.context_title": "Dataset Overview & Data Preparation",
      "case.problem_heading": "The Problem",
      "case.summary_heading": "Key Findings",
      "case.methodology_heading": "Step-by-Step Method",
      "case.dataset_heading": "Dataset Overview & Key Columns",
      "case.dataset_col_var": "Column",
      "case.dataset_col_type": "Type",
      "case.dataset_col_unit": "Unit",
      "case.dataset_col_meaning": "What It Means",
      "case.dataset_source_tile": "Data Source",
      "case.explorer_title": "Interactive Simulator",
      "case.charts_title": "Charts & Findings",
      "case.how_to_read": "How to read this chart",
      "case.key_takeaway": "Main takeaway",
      "case.tables_title": "Result Tables",
      "case.math_title": "Math Behind the Analysis",
      "case.equation_label": "Formula",
      "case.glossary_toggle": "Plain-language glossary ({n} terms — click to open)",
      "case.sql_title": "SQL Queries",
      "sql.purpose_label": "What this query does:",
      "case.recs_title": "Recommendations & Limitations",
      "case.limitations_heading": "Assumptions, Limitations & Next Steps",
      "case.nav_prev": "← Previous Project",
      "case.nav_overview_dir": "Portfolio",
      "case.nav_overview_title": "Back to All Projects",
      "case.nav_next": "Next Project →",
      "case.footer_brand": "Fatkhul Barri · Data Analyst Portfolio",
      "case.footer_generated": "Updated: ",
      "case.footer_creative": "Creative Portfolio (Persona 3 Style) →",
      "case.not_found_kicker": "Not Found",
      "case.not_found_title": "No project matches \"{slug}\"",
      "case.not_found_desc": "Pick one of the four projects below or head back to the main portfolio.",
      "case.back_portfolio": "Back to Portfolio",
      "case.heatmap_title": "Monthly Cohort Retention Matrix (M0–M11)",
      "case.heatmap_caption": "Diagonal layout: cells marked — fall outside the {cutoff} observation cutoff.",
      "case.heatmap_col": "Cohort",

      /* Case 1 Explorer & Tables */
      "exp1.kicker": "Interactive Channel Explorer",
      "exp1.title": "Focus Acquisition Channel & 95% Greenwood Confidence Band",
      "exp1.all_channels": "All Channels",
      "exp1.total_cust": "Total Customers",
      "exp1.channels_note": "{n} acquisition channels",
      "exp1.top_m6": "Top M6 Survival",
      "exp1.lead_note": "{ch} lead",
      "exp1.low_m6": "Lowest M6 Survival",
      "exp1.cliff_note": "{ch} churn cliff",
      "exp1.peak_ltv": "Peak 12M LTV:CAC",
      "exp1.selected_ch": "Selected Channel",
      "exp1.cust_note": "{n} customers",
      "exp1.repeat_rate": "Repeat Rate",
      "exp1.repeat_note": "2+ completed orders",
      "exp1.m6_surv": "M6 Survival",
      "exp1.km_note": "Kaplan-Meier estimate",
      "exp1.ltv_12m": "12M Survival LTV",
      "exp1.disc_note": "Discounted at 1.0%/mo",
      "exp1.ltv_cac": "LTV:CAC Ratio",
      "tbl1.econ_title": "Channel Retention & Payback Unit Economics",
      "tbl1.col_channel": "Channel",
      "tbl1.col_cust": "Customers",
      "tbl1.col_repeat": "Repeat Rate",
      "tbl1.col_m6": "M6 Survival",
      "tbl1.col_ltv": "12M Survival LTV",
      "tbl1.col_cac": "Channel CAC",
      "tbl1.col_ratio": "LTV:CAC",
      "tbl1.rfm_title": "RFM Quartile Segment Summary (NTILE(4))",
      "tbl1.col_segment": "Segment",
      "tbl1.col_cshare": "Customer Share",
      "tbl1.col_rshare": "Revenue Share",
      "tbl1.col_recency": "Avg Recency (Days)",
      "tbl1.col_orders": "Avg Orders",

      /* Case 2 Explorer & Tables */
      "exp2.kicker": "Interactive Inference Switcher",
      "exp2.title": "Compare Frequentist, CUPED & Bayesian Decision Readouts",
      "exp2.mode_freq": "Frequentist Z-Test",
      "exp2.mode_cuped": "CUPED Variance Reduction",
      "exp2.mode_bayes": "Bayesian Expected Loss",
      "exp2.cr_compare": "Control vs Treatment CR",
      "exp2.sessions_note": "{n} sessions",
      "exp2.lift_label": "Absolute / Relative Lift",
      "exp2.rel_note": "+{v}% relative",
      "exp2.z_label": "Two-Proportion Z / p",
      "exp2.ci_label": "95% Confidence Interval",
      "exp2.wald_note": "Unpooled Wald CI",
      "exp2.srm_label": "SRM & Latency Guardrail",
      "exp2.latency_note": "Latency +{v} ms (<5 ms)",
      "exp2.raw_rpu": "Raw RPU Diff",
      "exp2.cuped_rpu": "CUPED RPU Diff",
      "exp2.var_red": "SE² Variance Reduction",
      "exp2.cov_note": "Covariate: pre_spend_30d",
      "exp2.cuped_ci": "CUPED 95% CI",
      "exp2.tight_note": "Tighter decision bounds",
      "exp2.cuped_p": "CUPED p-value",
      "exp2.decisive_note": "Statistically decisive",
      "exp2.prob_b": "P(Treatment > Control)",
      "exp2.prior_note": "Uniform Beta(1, 1) prior",
      "exp2.loss_b": "Expected Loss (Ship B)",
      "exp2.downside_note": "Negligible downside risk",
      "exp2.loss_a": "Expected Loss (Keep A)",
      "exp2.opp_note": "Opportunity cost of holding",
      "exp2.cred_ci": "95% Credible Lift",
      "exp2.mc_note": "Monte Carlo posterior",
      "exp2.decision": "Release Decision",
      "exp2.rollout_note": "Roll out to 100% traffic",
      "tbl2.seg_title": "Device-Stratified Experiment Parity (Simpson's Paradox Audit)",
      "tbl2.col_tier": "Device Tier",
      "tbl2.col_nc": "n Control",
      "tbl2.col_nt": "n Treatment",
      "tbl2.col_crc": "Control CR",
      "tbl2.col_crt": "Treatment CR",
      "tbl2.col_lift": "Lift (pp)",
      "tbl2.col_cuped": "CUPED RPU Lift",
      "tbl2.sum_title": "Consolidated Guardrail & Inference Summary",
      "tbl2.col_audit": "Statistical Audit",
      "tbl2.col_val": "Measured Value",
      "tbl2.col_interp": "Interpretation",
      "tbl2.row_srm": "SRM Chi-Square / p-value",
      "tbl2.note_srm": "50/50 split validity",
      "tbl2.row_cr": "Conversion Lift (Abs / Rel)",
      "tbl2.row_cuped": "CUPED RPU Lift & Variance Cut",
      "tbl2.row_bayes": "Bayesian Ship Decision",

      /* Case 3 Explorer & Tables */
      "exp3.kicker": "Live Underwriting Simulator",
      "exp3.title": "Interactive PD Approval Cutoff Explorer (Holdout Portfolio)",
      "exp3.reset_btn": "Reset to Optimal ({v}%)",
      "exp3.slider_label": "Maximum Approved Probability of Default (PD Cutoff):",
      "exp3.optimal_tag": " (Optimal)",
      "exp3.cutoff_lbl": "PD Cutoff Threshold",
      "exp3.opt_note": "Profit-maximizing point",
      "exp3.be_note": "Break-even PD: {v}%",
      "exp3.approval_lbl": "Approval Rate",
      "exp3.loans_note": "{a} / {b} loans",
      "exp3.exp_npl": "Expected NPL",
      "exp3.exp_npl_note": "Predicted portfolio default",
      "exp3.real_npl": "Realized Holdout NPL",
      "exp3.real_npl_note": "Actual untouched test defaults",
      "exp3.exp_profit": "Expected Profit",
      "exp3.vs_all_note": "{v} vs approve-all",
      "exp3.real_profit": "Realized Profit",
      "exp3.all_base_note": "Approve-all: {v}",
      "tbl3.decile_title": "Holdout Risk Decile Capture & Lift (n = {n} Test Split)",
      "tbl3.col_decile": "Decile",
      "tbl3.col_loans": "Loans",
      "tbl3.col_def": "Defaults",
      "tbl3.col_dr": "Default Rate",
      "tbl3.col_cum": "Cum. Bad Capture",
      "tbl3.col_lift": "Risk Lift",
      "tbl3.woe_title": "Train-Only Laplace Weight of Evidence & Information Value",
      "tbl3.col_pred": "Predictor",
      "tbl3.col_iv": "Information Value (IV)",
      "tbl3.col_tier": "Predictive Tier",

      /* Case 4 Explorer & Tables */
      "exp4.kicker": "Interactive Portfolio Strategy Switcher",
      "exp4.title": "Inspect Risk-Return, 1M Monte Carlo VaR/CVaR & Ticker Weights",
      "exp4.min_var": "Min-Variance",
      "exp4.max_sharpe": "Max-Sharpe",
      "exp4.eq_wt": "Equal-Weight",
      "exp4.ann_ret": "Annualized Return",
      "exp4.strat_note": "{s} strategy",
      "exp4.ann_vol": "Annualized Volatility",
      "exp4.days_note": "252 trading-day scaling",
      "exp4.sharpe": "Sharpe Ratio (rf={rf}%)",
      "exp4.hurdle_note": "vs {rf}% BI-Rate hurdle",
      "exp4.var95": "1M 95% VaR",
      "exp4.on_cap": "{v} on {cap}",
      "exp4.cvar95": "1M 95% CVaR",
      "exp4.es_note": "{v} Expected Shortfall",
      "exp4.cvar99": "1M 99% CVaR / Max DD",
      "exp4.tail_note": "{v} tail stress",
      "exp4.alloc_title": "{s} Capital Allocation Breakdown ({cap} Reference Mandate)",
      "tbl4.col_ticker": "IDX Ticker",
      "tbl4.col_wt": "Target Weight",
      "tbl4.col_cap": "Allocated Capital",
      "tbl4.comp_title": "Portfolio Strategy Comparison ({sims}-Path {days}-Day Monte Carlo)",
      "tbl4.col_strat": "Strategy",
      "tbl4.col_ret": "Ann. Return",
      "tbl4.col_vol": "Ann. Vol",
      "tbl4.col_sharpe": "Sharpe",
      "tbl4.col_var95": "1M 95% VaR",
      "tbl4.col_cvar95": "1M 95% CVaR",
      "tbl4.col_cvar99": "1M 99% CVaR",
      "tbl4.col_dd": "Max Drawdown",
      "tbl4.assets_title": "IDX Blue-Chip Constituent Risk & Optimized Weights",
      "tbl4.col_minw": "Min-Var Wt",
      "tbl4.col_maxw": "Max-Sharpe Wt"
    },
    id: {
      "case.skip_to_content": "Lewati ke isi studi kasus",
      "case.all_cases": "Semua Proyek",
      "case.case_prefix": "Proyek ",
      "case.mode_label": "Sumber: ",
      "case.methods_label": "Metode:",
      "case.stack_label": "Alat:",
      "case.tldr_title": "Ringkasan Cepat",
      "case.tldr_problem": "1. Masalahnya",
      "case.tldr_finding": "2. Temuan Data",
      "case.tldr_action": "3. Saran Aksi",
      "case.context_title": "Gambaran Dataset & Persiapan Data",
      "case.problem_heading": "Masalah yang Dihadapi",
      "case.summary_heading": "Ringkasan Hasil",
      "case.methodology_heading": "Langkah Analisis",
      "case.dataset_heading": "Profil Dataset & Arti Tiap Kolom",
      "case.dataset_col_var": "Kolom",
      "case.dataset_col_type": "Tipe",
      "case.dataset_col_unit": "Satuan",
      "case.dataset_col_meaning": "Keterangan",
      "case.dataset_source_tile": "Sumber Data",
      "case.explorer_title": "Simulasi Interaktif",
      "case.charts_title": "Grafik & Temuan",
      "case.how_to_read": "Cara membaca grafik",
      "case.key_takeaway": "Poin utama",
      "case.tables_title": "Tabel Hasil",
      "case.math_title": "Rumus yang Digunakan",
      "case.equation_label": "Rumus",
      "case.glossary_toggle": "Glosarium istilah ({n} istilah — klik untuk membuka)",
      "case.sql_title": "Kode SQL",
      "sql.purpose_label": "Fungsi kueri ini:",
      "case.recs_title": "Rekomendasi & Batasan",
      "case.limitations_heading": "Asumsi, Batasan & Langkah Lanjutan",
      "case.nav_prev": "← Proyek Sebelumnya",
      "case.nav_overview_dir": "Portofolio",
      "case.nav_overview_title": "Kembali ke Semua Proyek",
      "case.nav_next": "Proyek Berikutnya →",
      "case.footer_brand": "Fatkhul Barri · Portofolio Data Analyst",
      "case.footer_generated": "Diperbarui: ",
      "case.footer_creative": "Portofolio Kreatif (Gaya Persona 3) →",
      "case.not_found_kicker": "Tidak Ditemukan",
      "case.not_found_title": "Tidak ada proyek yang cocok dengan \"{slug}\"",
      "case.not_found_desc": "Pilih salah satu dari empat proyek di bawah ini atau kembali ke halaman utama.",
      "case.back_portfolio": "Kembali ke Portofolio",
      "case.heatmap_title": "Matriks Retensi Kohort Bulanan (M0–M11)",
      "case.heatmap_caption": "Bentuk diagonal: sel bertanda — berada di luar batas pengamatan {cutoff}.",
      "case.heatmap_col": "Kohort",

      /* Case 1 Explorer & Tables */
      "exp1.kicker": "Eksplorer Kanal Akuisisi Interaktif",
      "exp1.title": "Fokus Kanal Akuisisi & Pita Kepercayaan Greenwood 95%",
      "exp1.all_channels": "Semua Kanal",
      "exp1.total_cust": "Total Pelanggan",
      "exp1.channels_note": "{n} kanal akuisisi",
      "exp1.top_m6": "Survival M6 Tertinggi",
      "exp1.lead_note": "Unggul di {ch}",
      "exp1.low_m6": "Survival M6 Terendah",
      "exp1.cliff_note": "Penurunan tajam di {ch}",
      "exp1.peak_ltv": "Puncak LTV:CAC 12 Bulan",
      "exp1.selected_ch": "Kanal Terpilih",
      "exp1.cust_note": "{n} pelanggan",
      "exp1.repeat_rate": "Tingkat Belanja Ulang",
      "exp1.repeat_note": "2+ pesanan selesai",
      "exp1.m6_surv": "Survival Bulan ke-6",
      "exp1.km_note": "Estimasi Kaplan-Meier",
      "exp1.ltv_12m": "Survival LTV 12 Bulan",
      "exp1.disc_note": "Diskonto 1,0%/bulan",
      "exp1.ltv_cac": "Rasio LTV:CAC",
      "tbl1.econ_title": "Ekonomi Unit Retensi & Payback per Kanal",
      "tbl1.col_channel": "Kanal",
      "tbl1.col_cust": "Pelanggan",
      "tbl1.col_repeat": "Belanja Ulang",
      "tbl1.col_m6": "Survival M6",
      "tbl1.col_ltv": "Survival LTV 12B",
      "tbl1.col_cac": "CAC Kanal",
      "tbl1.col_ratio": "LTV:CAC",
      "tbl1.rfm_title": "Ringkasan Segmen Kuartil RFM (NTILE(4))",
      "tbl1.col_segment": "Segmen",
      "tbl1.col_cshare": "Porsi Pelanggan",
      "tbl1.col_rshare": "Porsi Pendapatan",
      "tbl1.col_recency": "Rata-Rata Recency (Hari)",
      "tbl1.col_orders": "Rata-Rata Pesanan",

      /* Case 2 Explorer & Tables */
      "exp2.kicker": "Pengalih Inferensi Interaktif",
      "exp2.title": "Bandingkan Hasil Keputusan Frequentist, CUPED & Bayesian",
      "exp2.mode_freq": "Uji Z Frequentist",
      "exp2.mode_cuped": "Reduksi Varians CUPED",
      "exp2.mode_bayes": "Expected Loss Bayesian",
      "exp2.cr_compare": "CR Kontrol vs Perlakuan",
      "exp2.sessions_note": "{n} sesi",
      "exp2.lift_label": "Lift Absolut / Relatif",
      "exp2.rel_note": "+{v}% relatif",
      "exp2.z_label": "Uji Z Dua Proporsi / p",
      "exp2.ci_label": "Interval Kepercayaan 95%",
      "exp2.wald_note": "Wald CI unpooled",
      "exp2.srm_label": "Guardrail SRM & Latensi",
      "exp2.latency_note": "Latensi +{v} ms (<5 ms)",
      "exp2.raw_rpu": "Selisih RPU Mentah",
      "exp2.cuped_rpu": "Selisih RPU CUPED",
      "exp2.var_red": "Reduksi Varians SE²",
      "exp2.cov_note": "Kovariat: pre_spend_30d",
      "exp2.cuped_ci": "CI 95% CUPED",
      "exp2.tight_note": "Batas keputusan lebih presisi",
      "exp2.cuped_p": "p-value CUPED",
      "exp2.decisive_note": "Sangat signifikan secara statistik",
      "exp2.prob_b": "P(Perlakuan > Kontrol)",
      "exp2.prior_note": "Prior seragam Beta(1, 1)",
      "exp2.loss_b": "Expected Loss (Rilis B)",
      "exp2.downside_note": "Risiko kerugian nyaris nol",
      "exp2.loss_a": "Expected Loss (Tahan A)",
      "exp2.opp_note": "Biaya peluang jika menahan rilis",
      "exp2.cred_ci": "95% Credible Lift",
      "exp2.mc_note": "Posterior Monte Carlo",
      "exp2.decision": "Keputusan Rilis",
      "exp2.rollout_note": "Terapkan ke 100% traffic",
      "tbl2.seg_title": "Paritas Eksperimen per Perangkat (Audit Simpson's Paradox)",
      "tbl2.col_tier": "Kategori Perangkat",
      "tbl2.col_nc": "n Kontrol",
      "tbl2.col_nt": "n Perlakuan",
      "tbl2.col_crc": "CR Kontrol",
      "tbl2.col_crt": "CR Perlakuan",
      "tbl2.col_lift": "Lift (pp)",
      "tbl2.col_cuped": "Lift RPU CUPED",
      "tbl2.sum_title": "Ringkasan Konsolidasi Guardrail & Inferensi",
      "tbl2.col_audit": "Audit Statistik",
      "tbl2.col_val": "Nilai Terukur",
      "tbl2.col_interp": "Interpretasi",
      "tbl2.row_srm": "SRM Chi-Square / p-value",
      "tbl2.note_srm": "Validitas pembagian 50/50",
      "tbl2.row_cr": "Lift Konversi (Absolut / Relatif)",
      "tbl2.row_cuped": "Lift RPU CUPED & Pemangkasan Varians",
      "tbl2.row_bayes": "Keputusan Rilis Bayesian",

      /* Case 3 Explorer & Tables */
      "exp3.kicker": "Simulator Underwriting Langsung",
      "exp3.title": "Eksplorer Interaktif Batas Cutoff PD Persetujuan (Portofolio Holdout)",
      "exp3.reset_btn": "Reset ke Optimal ({v}%)",
      "exp3.slider_label": "Batas Maksimum Probability of Default yang Disetujui (Cutoff PD):",
      "exp3.optimal_tag": " (Optimal)",
      "exp3.cutoff_lbl": "Ambang Cutoff PD",
      "exp3.opt_note": "Titik pemaksimal profit",
      "exp3.be_note": "PD impas (break-even): {v}%",
      "exp3.approval_lbl": "Tingkat Persetujuan",
      "exp3.loans_note": "{a} / {b} pinjaman",
      "exp3.exp_npl": "Estimasi NPL",
      "exp3.exp_npl_note": "Prediksi gagal bayar portofolio",
      "exp3.real_npl": "NPL Aktual Holdout",
      "exp3.real_npl_note": "Gagal bayar aktual pada data uji",
      "exp3.exp_profit": "Estimasi Profit",
      "exp3.vs_all_note": "{v} vs setujui semua",
      "exp3.real_profit": "Profit Aktual",
      "exp3.all_base_note": "Baseline setujui semua: {v}",
      "tbl3.decile_title": "Tangkapan Risiko & Lift per Desil Holdout (n = {n} Data Uji)",
      "tbl3.col_decile": "Desil",
      "tbl3.col_loans": "Pinjaman",
      "tbl3.col_def": "Gagal Bayar",
      "tbl3.col_dr": "Tingkat Default",
      "tbl3.col_cum": "Tangkapan Bad Kumulatif",
      "tbl3.col_lift": "Risk Lift",
      "tbl3.woe_title": "Weight of Evidence (Laplace) & Information Value Khusus Data Latih",
      "tbl3.col_pred": "Prediktor",
      "tbl3.col_iv": "Information Value (IV)",
      "tbl3.col_tier": "Kekuatan Prediktif",

      /* Case 4 Explorer & Tables */
      "exp4.kicker": "Pengalih Strategi Portofolio Interaktif",
      "exp4.title": "Tinjau Risiko-Imbal Hasil, Monte Carlo VaR/CVaR 1 Bulan & Bobot Saham",
      "exp4.min_var": "Min-Variance",
      "exp4.max_sharpe": "Max-Sharpe",
      "exp4.eq_wt": "Bobot Merata",
      "exp4.ann_ret": "Imbal Hasil Tahunan",
      "exp4.strat_note": "Strategi {s}",
      "exp4.ann_vol": "Volatilitas Tahunan",
      "exp4.days_note": "Skala 252 hari bursa",
      "exp4.sharpe": "Sharpe Ratio (rf={rf}%)",
      "exp4.hurdle_note": "vs acuan BI-Rate {rf}%",
      "exp4.var95": "VaR 95% (1 Bulan)",
      "exp4.on_cap": "{v} dari {cap}",
      "exp4.cvar95": "CVaR 95% (1 Bulan)",
      "exp4.es_note": "{v} Expected Shortfall",
      "exp4.cvar99": "CVaR 99% (1B) / Max DD",
      "exp4.tail_note": "{v} tekanan ekor ekstrem",
      "exp4.alloc_title": "Rincian Alokasi Modal {s} (Mandat Acuan {cap})",
      "tbl4.col_ticker": "Emiten IDX",
      "tbl4.col_wt": "Bobot Target",
      "tbl4.col_cap": "Alokasi Modal",
      "tbl4.comp_title": "Perbandingan Strategi Portofolio (Monte Carlo {sims} Jalur · {days} Hari)",
      "tbl4.col_strat": "Strategi",
      "tbl4.col_ret": "Imbal Hasil/Thn",
      "tbl4.col_vol": "Vol/Thn",
      "tbl4.col_sharpe": "Sharpe",
      "tbl4.col_var95": "VaR 95% 1B",
      "tbl4.col_cvar95": "CVaR 95% 1B",
      "tbl4.col_cvar99": "CVaR 99% 1B",
      "tbl4.col_dd": "Max Drawdown",
      "tbl4.assets_title": "Risiko Konstituen Blue-Chip IDX & Bobot Optimal",
      "tbl4.col_minw": "Bobot Min-Var",
      "tbl4.col_maxw": "Bobot Max-Sharpe"
    }
  };

  if (global.PortfolioI18n && typeof global.PortfolioI18n.registerStrings === "function") {
    global.PortfolioI18n.registerStrings(CASE_STRINGS);
  }

  function getLang() {
    return (global.PortfolioI18n && global.PortfolioI18n.getActiveLang()) || "en";
  }

  function t(key, vars) {
    const lang = getLang();
    if (global.PortfolioI18n && typeof global.PortfolioI18n.t === "function") {
      return global.PortfolioI18n.t(key, lang, vars);
    }
    let out = (CASE_STRINGS[lang] && CASE_STRINGS[lang][key]) || CASE_STRINGS.en[key] || key;
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        out = out.replace("{" + k + "}", String(vars[k]));
      });
    }
    return out;
  }

  function localizeMetric(text) {
    const lang = getLang();
    if (global.PortfolioI18n && typeof global.PortfolioI18n.localizeMetricText === "function") {
      return global.PortfolioI18n.localizeMetricText(text, lang);
    }
    return text;
  }

  function withLang(href) {
    const lang = getLang();
    if (global.PortfolioI18n && typeof global.PortfolioI18n.withLangParam === "function") {
      return global.PortfolioI18n.withLangParam(href, lang);
    }
    return href;
  }

  function getCaseContent(cs) {
    const I = global.PortfolioI18n;
    if (!I || typeof I.getCaseContent !== "function") return null;
    return I.getCaseContent(cs.slug, getLang());
  }

  function applyStaticTranslations() {
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      const key = el.getAttribute("data-i18n");
      if (key) el.textContent = t(key);
    });
  }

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

  function buildChartGuideBox(guide) {
    const L = global.PortfolioLoader;
    if (!guide || (!guide.how_to_read && !guide.takeaway)) return null;
    return L.createEl("div", {
      className: "chart-guide-box",
      children: [
        L.createEl("div", {
          className: "chart-guide-row",
          children: [
            L.createEl("span", {
              className: "chart-guide-label",
              children: [L.createSvgIcon("info"), L.createEl("span", { text: t("case.how_to_read") })]
            }),
            L.createEl("p", { text: guide.how_to_read || "" })
          ]
        }),
        L.createEl("div", {
          className: "chart-guide-row",
          children: [
            L.createEl("span", {
              className: "chart-guide-label",
              children: [L.createSvgIcon("target"), L.createEl("span", { text: t("case.key_takeaway") })]
            }),
            L.createEl("p", { text: guide.takeaway || "" })
          ]
        })
      ]
    });
  }

  function createChartCard(canvasId, title, caption, isWide, guide) {
    const L = global.PortfolioLoader;
    const cardTitle = (guide && guide.title) || title;
    const cardCaption = (guide && guide.caption && caption && caption !== guide.caption)
      ? guide.caption + " " + caption
      : ((guide && guide.caption) || caption || "");
    const children = [
      L.createEl("div", {
        className: "chart-card-head",
        children: [
          L.createEl("h3", { text: cardTitle }),
          L.createEl("p", { className: "chart-card-caption", text: cardCaption })
        ]
      }),
      L.createEl("div", {
        className: "chart-canvas-wrap",
        children: [
          L.createEl("canvas", {
            attrs: {
              id: canvasId,
              role: "img",
              "aria-label": cardTitle
            }
          })
        ]
      })
    ];
    const guideEl = buildChartGuideBox(guide);
    if (guideEl) children.push(guideEl);
    return L.createEl("article", {
      className: "surface-card chart-card" + (isWide ? " is-wide" : ""),
      children: children
    });
  }

  function formatCohortCutoff(raw) {
    const match = /^(\d{4})-(\d{2})$/.exec(String(raw || "").trim());
    if (!match) return String(raw || "final");
    const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1));
    const locale = getLang() === "id" ? "id-ID" : "en-US";
    return dt.toLocaleString(locale, { month: "long", year: "numeric", timeZone: "UTC" });
  }

  function buildCohortHeatmapCard(heatmap, guide) {
    const L = global.PortfolioLoader;
    const cohorts = Array.isArray(heatmap.cohorts) ? heatmap.cohorts : [];
    const cutoffLabel = cohorts.length ? formatCohortCutoff(cohorts[cohorts.length - 1]) : "final";
    const headRow = L.createEl("tr", {
      children: [L.createEl("th", { text: t("case.heatmap_col") })]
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
        const alpha = Math.max(0.06, Math.min(0.56, (pct / 100) * 0.52));
        const td = L.createEl("td", {
          className: "heatmap-cell num-cell",
          text: L.formatPct(pct, 1)
        });
        td.style.backgroundColor = "rgba(var(--heatmap-rgb), " + alpha.toFixed(3) + ")";
        td.style.fontWeight = pct >= 50 ? "700" : "500";
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });

    const children = [
      L.createEl("div", {
        className: "chart-card-head",
        children: [
          L.createEl("h3", { text: (guide && guide.title) || t("case.heatmap_title") }),
          L.createEl("p", {
            className: "chart-card-caption",
            text: t("case.heatmap_caption", { cutoff: cutoffLabel })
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
    ];
    const guideEl = buildChartGuideBox(guide);
    if (guideEl) children.push(guideEl);

    return L.createEl("article", {
      className: "surface-card chart-card is-wide",
      children: children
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
  /* Header, Switcher, Clarity Blocks & Core Narrative                        */
  /* ------------------------------------------------------------------------ */

  function renderTopBar(data, activeCase) {
    const L = global.PortfolioLoader;
    const backLink = document.getElementById("case-back-link");
    if (backLink) {
      backLink.setAttribute("href", withLang("index.html#case-studies"));
    }

    const switcher = document.getElementById("case-switcher");
    if (switcher) {
      L.clearEl(switcher);
      (data.case_studies || []).forEach(function (cs) {
        const isCurrent = activeCase && cs.slug === activeCase.slug;
        const loc = getCaseContent(cs);
        switcher.appendChild(
          L.createEl("a", {
            className: "case-switch-pill" + (isCurrent ? " is-active" : ""),
            text: cs.number,
            attrs: {
              href: withLang("case-study.html?id=" + encodeURIComponent(cs.slug)),
              title: (loc && loc.title) || cs.title,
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
        text: t("case.back_portfolio"),
        attrs: { href: withLang("index.html#case-studies") }
      })
    );
    (data.case_studies || []).forEach(function (cs) {
      const loc = getCaseContent(cs);
      const dom = ((loc && loc.domain) || cs.domain || "").split("&")[0].trim();
      linksRow.appendChild(
        L.createEl("a", {
          className: "btn btn-secondary btn-sm",
          text: cs.number + " · " + dom,
          attrs: { href: withLang("case-study.html?id=" + encodeURIComponent(cs.slug)) }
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
              L.createEl("span", { className: "section-kicker", text: t("case.not_found_kicker") }),
              L.createEl("h1", { className: "section-title", text: t("case.not_found_title", { slug: unknownSlug }) }),
              L.createEl("p", { className: "section-subtitle", text: t("case.not_found_desc") }),
              linksRow
            ]
          })
        ]
      })
    );
  }

  function deriveDatasetTiles(cs, dsProfile) {
    const L = global.PortfolioLoader;
    const prov = L.getProvenanceInfo(cs);
    const meta = cs.metadata || {};
    const tiles = [];

    if (cs.slug === "ecommerce-cohort-survival") {
      const econ = (cs.tables && cs.tables.channel_economics) || [];
      const totalCust = econ.reduce(function (s, r) { return s + (Number(r.customers) || 0); }, 0);
      const totalOrders = ((cs.charts && cs.charts.monthly_revenue && cs.charts.monthly_revenue.orders) || [])
        .reduce(function (s, v) { return s + (Number(v) || 0); }, 0);
      const cohorts = (cs.charts && cs.charts.cohort_heatmap && cs.charts.cohort_heatmap.cohorts) || [];
      if (totalCust > 0) {
        tiles.push({
          label: dsProfile.rows_label || "Records",
          value: L.formatNumber(totalCust) + " / " + L.formatNumber(totalOrders)
        });
      }
      if (cohorts.length > 0) {
        tiles.push({
          label: dsProfile.window_label || "Window",
          value: cohorts[0] + " — " + cohorts[cohorts.length - 1]
        });
      }
    } else if (cs.slug === "ab-testing-bayesian-cuped") {
      const segs = (cs.tables && cs.tables.segment_table) || [];
      const totalSessions = segs.reduce(function (s, r) {
        return s + (Number(r.n_control) || 0) + (Number(r.n_treatment) || 0);
      }, 0);
      if (totalSessions > 0) {
        tiles.push({ label: dsProfile.rows_label || "Sessions", value: L.formatNumber(totalSessions) });
      }
      if (segs.length > 0) {
        tiles.push({ label: dsProfile.window_label || "Strata", value: segs.map(function (r) { return r.segment; }).join(" & ") });
      }
    } else if (cs.slug === "fintech-credit-risk-cutoff") {
      const trainN = Number(meta.train_size) || 0;
      const testN = Number(meta.test_size) || 0;
      if (trainN + testN > 0) {
        const trainPct = Math.round((trainN / (trainN + testN)) * 100);
        const testPct = 100 - trainPct;
        tiles.push({
          label: dsProfile.rows_label || "Applications",
          value: L.formatNumber(trainN + testN)
        });
        tiles.push({
          label: dsProfile.window_label || "Train / Holdout Split",
          value: L.formatNumber(trainN) + " / " + L.formatNumber(testN) + " (" + trainPct + "% / " + testPct + "%)"
        });
      }
    } else if (cs.slug === "idx-markowitz-portfolio-risk") {
      const days = Number(meta.trading_days) || 0;
      const tickers = (cs.charts && cs.charts.portfolio_weights && cs.charts.portfolio_weights.tickers) || [];
      const dates = (cs.charts && cs.charts.drawdown_curve && cs.charts.drawdown_curve.dates) || [];
      if (days > 0) {
        tiles.push({
          label: dsProfile.rows_label || "Trading Days",
          value: L.formatNumber(days) + " · " + tickers.length + " IDX"
        });
      }
      if (dates.length > 1) {
        tiles.push({
          label: dsProfile.window_label || "Window",
          value: dates[0] + " — " + dates[dates.length - 1]
        });
      }
    }

    tiles.push({
      label: t("case.dataset_source_tile"),
      value: prov.badgeText
    });
    return tiles;
  }

  function renderTldrAndPipeline(cs, loc) {
    const L = global.PortfolioLoader;
    const tldrWrap = document.getElementById("case-tldr");
    if (tldrWrap) {
      L.clearEl(tldrWrap);
      if (loc && loc.tldr) {
        tldrWrap.appendChild(
          L.createEl("div", {
            className: "tldr-card",
            children: [
              L.createEl("div", {
                className: "tldr-col",
                children: [
                  L.createEl("span", {
                    className: "tldr-label",
                    children: [L.createSvgIcon("compass"), L.createEl("span", { text: t("case.tldr_problem") })]
                  }),
                  L.createEl("p", { text: loc.tldr.problem })
                ]
              }),
              L.createEl("div", {
                className: "tldr-col",
                children: [
                  L.createEl("span", {
                    className: "tldr-label",
                    children: [L.createSvgIcon("chart"), L.createEl("span", { text: t("case.tldr_finding") })]
                  }),
                  L.createEl("p", { text: loc.tldr.finding })
                ]
              }),
              L.createEl("div", {
                className: "tldr-col",
                children: [
                  L.createEl("span", {
                    className: "tldr-label",
                    children: [L.createSvgIcon("target"), L.createEl("span", { text: t("case.tldr_action") })]
                  }),
                  L.createEl("p", { text: loc.tldr.action })
                ]
              })
            ]
          })
        );
      }
    }

    const pipeWrap = document.getElementById("case-pipeline-flow");
    if (pipeWrap) {
      L.clearEl(pipeWrap);
      const nodes = (loc && Array.isArray(loc.pipeline_flow)) ? loc.pipeline_flow : [];
      nodes.forEach(function (node, idx) {
        pipeWrap.appendChild(
          L.createEl("div", {
            className: "pipeline-node",
            children: [
              L.createEl("div", {
                className: "pipeline-node-head",
                children: [
                  L.createEl("span", { className: "pipeline-node-step", text: node.step }),
                  L.createEl("span", {
                    className: "pipeline-node-icon",
                    children: [L.createSvgIcon(node.icon || "layers")]
                  })
                ]
              }),
              L.createEl("h4", { text: node.title }),
              L.createEl("p", { text: node.detail })
            ]
          })
        );
        if (idx < nodes.length - 1) {
          pipeWrap.appendChild(
            L.createEl("div", {
              className: "pipeline-arrow",
              attrs: { "aria-hidden": "true" },
              children: [L.createSvgIcon("arrow-right")]
            })
          );
        }
      });
    }
  }

  function renderDatasetProfile(cs, loc) {
    const L = global.PortfolioLoader;
    const container = document.getElementById("case-dataset-profile");
    if (!container) return;
    L.clearEl(container);
    const ds = loc && loc.dataset_profile;
    if (!ds) return;

    const tiles = deriveDatasetTiles(cs, ds);
    const statsRow = L.createEl("div", { className: "dataset-stats" });
    tiles.forEach(function (tile) {
      statsRow.appendChild(
        L.createEl("div", {
          className: "dataset-stat",
          children: [
            L.createEl("div", { className: "dataset-stat-label", text: tile.label }),
            L.createEl("div", { className: "dataset-stat-value", text: tile.value })
          ]
        })
      );
    });

    const theadRow = L.createEl("tr", {
      children: [
        L.createEl("th", { text: t("case.dataset_col_var") }),
        L.createEl("th", { text: t("case.dataset_col_type") }),
        L.createEl("th", { text: t("case.dataset_col_unit") }),
        L.createEl("th", { text: t("case.dataset_col_meaning") })
      ]
    });
    const tbody = L.createEl("tbody");
    (ds.columns || []).forEach(function (col) {
      tbody.appendChild(
        L.createEl("tr", {
          children: [
            L.createEl("td", { text: col.name }),
            L.createEl("td", { text: col.type }),
            L.createEl("td", { text: col.unit }),
            L.createEl("td", { text: col.meaning })
          ]
        })
      );
    });

    container.appendChild(
      L.createEl("article", {
        className: "surface-card dataset-profile-card",
        children: [
          L.createEl("h3", { text: t("case.dataset_heading") }),
          statsRow,
          L.createEl("p", { className: "dataset-note", text: ds.summary || "" }),
          L.createEl("div", {
            className: "table-scroll",
            children: [
              L.createEl("table", {
                className: "data-table dictionary-table",
                children: [
                  L.createEl("thead", { children: [theadRow] }),
                  tbody
                ]
              })
            ]
          }),
          ds.source_note ? L.createEl("p", { className: "dataset-source-footnote", text: ds.source_note }) : null
        ]
      })
    );
  }

  function renderBackgroundAndQuestions(cs, loc) {
    const L = global.PortfolioLoader;
    const bgWrap = document.getElementById("case-background-story");
    if (bgWrap) {
      L.clearEl(bgWrap);
      const story = loc && loc.background_story;
      if (story && typeof story === "object") {
        const blocks = [
          { key: "situation", label: t("case.bg_situation"), highlight: false },
          { key: "challenge", label: t("case.bg_challenge"), highlight: false },
          { key: "business_impact", label: t("case.bg_impact"), highlight: false },
          { key: "objective", label: t("case.bg_objective"), highlight: true }
        ];
        blocks.forEach(function (blk) {
          const text = story[blk.key];
          if (!text) return;
          bgWrap.appendChild(
            L.createEl("article", {
              className: "bg-story-card" + (blk.highlight ? " is-highlight" : ""),
              children: [
                L.createEl("span", { className: "bg-story-label", text: blk.label }),
                L.createEl("p", { text: text })
              ]
            })
          );
        });
      }
    }

    const qWrap = document.getElementById("case-problem-questions");
    if (qWrap) {
      L.clearEl(qWrap);
      const questions = (loc && Array.isArray(loc.problem_questions)) ? loc.problem_questions : [];
      questions.forEach(function (q, idx) {
        qWrap.appendChild(
          L.createEl("article", {
            className: "problem-q-card",
            children: [
              L.createEl("span", { className: "problem-q-code", text: q.code || ("Q" + (idx + 1)) }),
              L.createEl("div", {
                className: "problem-q-body",
                children: [
                  L.createEl("p", { className: "problem-q-text", text: q.question || "" }),
                  q.why_it_matters
                    ? L.createEl("p", {
                        className: "problem-q-why",
                        text: t("case.questions_why_label") + ": " + q.why_it_matters
                      })
                    : null
                ]
              })
            ]
          })
        );
      });
    }
  }

  function renderDataPrepSteps(loc) {
    const L = global.PortfolioLoader;
    const wrap = document.getElementById("case-data-prep");
    if (!wrap) return;
    L.clearEl(wrap);
    const steps = (loc && Array.isArray(loc.data_prep_steps)) ? loc.data_prep_steps : [];
    steps.forEach(function (step, idx) {
      const numStr = String(idx + 1).padStart(2, "0");
      wrap.appendChild(
        L.createEl("article", {
          className: "data-prep-card",
          children: [
            L.createEl("div", {
              className: "data-prep-head",
              children: [
                L.createEl("span", { className: "data-prep-index", text: numStr }),
                L.createEl("h4", { text: step.title || "" })
              ]
            }),
            L.createEl("p", { text: step.detail || "" })
          ]
        })
      );
    });
  }

  function renderKeyFindings(loc) {
    const L = global.PortfolioLoader;
    const wrap = document.getElementById("case-findings-list");
    if (!wrap) return;
    L.clearEl(wrap);
    const findings = (loc && Array.isArray(loc.key_findings)) ? loc.key_findings : [];
    findings.forEach(function (item, idx) {
      wrap.appendChild(
        L.createEl("article", {
          className: "finding-card",
          children: [
            L.createEl("div", {
              className: "finding-card-top",
              children: [
                L.createEl("span", { className: "finding-q-ref", text: item.question_ref || ("Q" + (idx + 1)) }),
                item.metric_badge
                  ? L.createEl("span", { className: "finding-metric-badge", text: localizeMetric(item.metric_badge) })
                  : null
              ]
            }),
            L.createEl("h3", { className: "finding-title", text: item.title || "" }),
            L.createEl("p", { className: "finding-explanation", text: item.explanation || "" }),
            item.business_meaning
              ? L.createEl("div", {
                  className: "finding-meaning-callout",
                  children: [
                    L.createEl("span", { className: "finding-meaning-label", text: t("case.finding_meaning_label") }),
                    L.createEl("p", { text: item.business_meaning })
                  ]
                })
              : null
          ]
        })
      );
    });
  }

  function renderTechAppendixMeta(cs, loc) {
    const L = global.PortfolioLoader;
    const metaEl = document.getElementById("tech-appendix-meta");
    if (!metaEl) return;
    const formulas = Array.isArray(cs.math_formulation)
      ? cs.math_formulation.length
      : (cs.math_formulation && cs.math_formulation.equation ? 1 : 0);
    const terms = (loc && Array.isArray(loc.glossary)) ? loc.glossary.length : 0;
    const sql = Array.isArray(cs.sql_snippets) ? cs.sql_snippets.length : 0;
    L.setText(metaEl, t("case.tech_appendix_meta", { formulas: formulas, terms: terms, sql: sql }));
  }

  function initJumpBarObserver() {
    const jumpBar = document.getElementById("case-jump-bar");
    if (!jumpBar || jumpBar.dataset.observed === "1") return;
    jumpBar.dataset.observed = "1";
    const links = Array.from(jumpBar.querySelectorAll(".case-jump-link[href^='#']"));
    if (!links.length) return;

    function setActiveLink(targetId) {
      links.forEach(function (a) {
        const match = a.getAttribute("href") === "#" + targetId;
        a.classList.toggle("is-active", match);
        if (match) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    }

    links.forEach(function (a) {
      a.addEventListener("click", function () {
        const id = (a.getAttribute("href") || "").slice(1);
        if (id) setActiveLink(id);
      });
    });

    if (typeof global.IntersectionObserver === "function") {
      const sectionIds = links.map(function (a) { return (a.getAttribute("href") || "").slice(1); }).filter(Boolean);
      const observer = new global.IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting && entry.target && entry.target.id) {
              setActiveLink(entry.target.id);
            }
          });
        },
        { rootMargin: "-25% 0px -60% 0px", threshold: 0.01 }
      );
      sectionIds.forEach(function (id) {
        const sec = document.getElementById(id);
        if (sec) observer.observe(sec);
      });
    }
  }

  function renderCaseHeaderAndNarrative(cs, loc) {
    const L = global.PortfolioLoader;
    const titleText = (loc && loc.title) || cs.title;
    const subtitleText = (loc && loc.subtitle) || cs.subtitle;
    const domainText = (loc && loc.domain) || cs.domain;

    document.title = cs.number + " · " + titleText + " | Fatkhul Barri";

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
          text: prov.explanation + " (" + t("case.mode_label") + cs.data_source_mode + ")"
        })
      );
    }

    L.setText(document.getElementById("case-number-domain"), t("case.case_prefix") + cs.number + " · " + domainText);
    L.setText(document.getElementById("case-title"), titleText);
    L.setText(document.getElementById("case-subtitle"), subtitleText);

    const tagsEl = document.getElementById("case-tags");
    if (tagsEl) {
      L.clearEl(tagsEl);
      const mathGroup = L.createEl("div", {
        className: "tag-row",
        children: [L.createEl("span", { className: "tag-group-label", text: t("case.methods_label") })]
      });
      (cs.math_methods || []).forEach(function (m) {
        const label = (global.PortfolioI18n && global.PortfolioI18n.localizeMethodLabel)
          ? global.PortfolioI18n.localizeMethodLabel(m, getLang())
          : m;
        mathGroup.appendChild(L.createEl("span", { className: "method-pill", text: label }));
      });
      const toolGroup = L.createEl("div", {
        className: "tag-row",
        children: [L.createEl("span", { className: "tag-group-label", text: t("case.stack_label") })]
      });
      (cs.tools || []).forEach(function (tool) {
        toolGroup.appendChild(L.createEl("span", { className: "method-pill", text: tool }));
      });
      tagsEl.appendChild(mathGroup);
      tagsEl.appendChild(toolGroup);
    }

    const kpiGrid = document.getElementById("case-kpis-grid");
    if (kpiGrid) {
      L.clearEl(kpiGrid);
      (cs.kpis || []).forEach(function (k, idx) {
        const lbl = (loc && loc.kpi_labels && loc.kpi_labels[idx]) || k.label;
        const det = (loc && loc.kpi_details && loc.kpi_details[idx]) || k.detail;
        kpiGrid.appendChild(
          L.createEl("article", {
            className: "surface-card kpi-card",
            children: [
              L.createEl("div", { className: "kpi-label", text: lbl }),
              L.createEl("div", { className: "kpi-value", text: localizeMetric(k.value) }),
              L.createEl("div", { className: "kpi-delta", text: localizeMetric(k.delta) }),
              L.createEl("p", { className: "kpi-detail", text: det })
            ]
          })
        );
      });
    }

    L.setText(document.getElementById("case-problem-text"), (loc && loc.business_problem) || cs.business_problem);
    L.setText(document.getElementById("case-summary-text"), (loc && loc.executive_summary) || cs.executive_summary);

    const stepsEl = document.getElementById("case-steps-list");
    if (stepsEl) {
      L.clearEl(stepsEl);
      const steps = (loc && Array.isArray(loc.methodology_steps) && loc.methodology_steps.length)
        ? loc.methodology_steps
        : (cs.methodology_steps || []);
      steps.forEach(function (step) {
        stepsEl.appendChild(L.createEl("li", { text: step }));
      });
    }

    const mathGrid = document.getElementById("case-math-grid");
    if (mathGrid) {
      L.clearEl(mathGrid);
      const formulas = Array.isArray(cs.math_formulation)
        ? cs.math_formulation
        : [cs.math_formulation && cs.math_formulation.equation].filter(Boolean);
      const guides = (loc && Array.isArray(loc.equation_guides)) ? loc.equation_guides : [];
      formulas.forEach(function (tex, idx) {
        const g = guides[idx] || {};
        const children = [
          L.createEl("div", {
            className: "math-card-head",
            children: [
              L.createEl("span", { className: "math-card-label", text: t("case.equation_label") + " (" + (idx + 1) + ")" }),
              g.name ? L.createEl("span", { className: "math-card-name", text: g.name }) : null
            ]
          })
        ];
        if (g.intuition) {
          children.push(L.createEl("p", { className: "math-intuition", text: g.intuition }));
        }
        const displayTex = getLang() === "id"
          ? String(tex).replace(/\\text\{\s*\/\s*month\s*\}/g, "\\text{ / bulan}")
          : tex;
        children.push(L.renderMathFormula(displayTex));
        mathGrid.appendChild(L.createEl("div", { className: "math-card", children: children }));
      });
    }

    const glossaryWrap = document.getElementById("case-glossary");
    if (glossaryWrap) {
      L.clearEl(glossaryWrap);
      const items = (loc && Array.isArray(loc.glossary)) ? loc.glossary : [];
      if (items.length) {
        const dl = L.createEl("dl", { className: "glossary-grid" });
        items.forEach(function (item) {
          dl.appendChild(
            L.createEl("div", {
              className: "glossary-item",
              children: [
                L.createEl("dt", { text: item.term }),
                L.createEl("dd", { text: item.definition })
              ]
            })
          );
        });
        glossaryWrap.appendChild(
          L.createEl("details", {
            className: "glossary-details",
            children: [
              L.createEl("summary", {
                children: [
                  L.createEl("span", {
                    className: "glossary-summary-title",
                    children: [
                      L.createSvgIcon("book"),
                      L.createEl("span", { text: t("case.glossary_toggle", { n: items.length }) })
                    ]
                  }),
                  L.createSvgIcon("chevron-down", "glossary-chevron")
                ]
              }),
              dl
            ]
          })
        );
      }
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Case-Specific Explorers, Charts & Tables                                 */
  /* ------------------------------------------------------------------------ */

  function setupCase1(cs, state, loc) {
    const L = global.PortfolioLoader;
    const C = global.PortfolioCharts;
    const explorer = document.getElementById("explorer-container");
    const chartsGrid = document.getElementById("case-charts-grid");
    const tablesStack = document.getElementById("case-tables-stack");
    const guides = (loc && loc.chart_guides) || {};
    const channels = Object.keys(cs.charts.survival_curves.channels || {});
    const econRows = cs.tables.channel_economics || [];
    if (!state.case1Channel) state.case1Channel = "All";

    L.clearEl(chartsGrid);
    chartsGrid.appendChild(
      createChartCard("case1-survival-canvas", "Kaplan-Meier Channel Survival Curves", "", true, guides.survival_curves)
    );
    chartsGrid.appendChild(
      createChartCard("case1-rfm-canvas", "RFM Behavioral Segment Concentration", "", false, guides.rfm_pareto)
    );
    chartsGrid.appendChild(
      createChartCard("case1-revenue-canvas", "Monthly Net Revenue & Order Volume", "", false, guides.monthly_revenue)
    );
    chartsGrid.appendChild(buildCohortHeatmapCard(cs.charts.cohort_heatmap, guides.cohort_heatmap));

    function renderExplorer() {
      L.clearEl(explorer);
      const controls = L.createEl("div", { className: "explorer-controls" });
      ["All"].concat(channels).forEach(function (ch) {
        const active = state.case1Channel === ch;
        const btn = L.createEl("button", {
          className: "filter-pill" + (active ? " is-active" : ""),
          text: ch === "All" ? t("exp1.all_channels") : ch,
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
        renderStatCards(statsGrid, [
          { label: t("exp1.total_cust"), value: L.formatNumber(totalCust), note: t("exp1.channels_note", { n: econRows.length }) },
          { label: t("exp1.top_m6"), value: L.formatPct(best.m6_survival_pct), note: t("exp1.lead_note", { ch: best.channel }) },
          { label: t("exp1.low_m6"), value: L.formatPct(worst.m6_survival_pct), note: t("exp1.cliff_note", { ch: worst.channel }) },
          { label: t("exp1.peak_ltv"), value: L.formatNumber(best.ltv_cac_ratio || 0, 2) + "x", note: L.formatIdrCompact(best.ltv_12m_idr) + " LTV" }
        ]);
      } else {
        const row = econRows.find(function (r) { return r.channel === state.case1Channel; }) || {};
        renderStatCards(statsGrid, [
          { label: t("exp1.selected_ch"), value: row.channel || state.case1Channel, note: t("exp1.cust_note", { n: L.formatNumber(row.customers) }) },
          { label: t("exp1.repeat_rate"), value: L.formatPct(row.repeat_rate_pct), note: t("exp1.repeat_note") },
          { label: t("exp1.m6_surv"), value: L.formatPct(row.m6_survival_pct), note: t("exp1.km_note") },
          { label: t("exp1.ltv_12m"), value: L.formatIdrCompact(row.ltv_12m_idr), note: t("exp1.disc_note") },
          { label: t("exp1.ltv_cac"), value: L.formatNumber(row.ltv_cac_ratio || 0, 2) + "x", note: "CAC " + L.formatIdrCompact(row.cac_idr) }
        ]);
      }

      explorer.appendChild(
        L.createEl("div", {
          className: "explorer-header",
          children: [
            L.createEl("div", {
              children: [
                L.createEl("span", { className: "section-kicker", text: t("exp1.kicker") }),
                L.createEl("h3", { className: "skill-card-title", text: t("exp1.title") })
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
        t("tbl1.econ_title"),
        [
          { key: "channel", label: t("tbl1.col_channel") },
          { key: "customers", label: t("tbl1.col_cust"), numeric: true, format: function (v) { return L.formatNumber(v); } },
          { key: "repeat_rate_pct", label: t("tbl1.col_repeat"), numeric: true, format: function (v) { return L.formatPct(v); } },
          { key: "m6_survival_pct", label: t("tbl1.col_m6"), numeric: true, format: function (v) { return L.formatPct(v); } },
          { key: "ltv_12m_idr", label: t("tbl1.col_ltv"), numeric: true, format: function (v) { return L.formatIdrCompact(v); } },
          { key: "cac_idr", label: t("tbl1.col_cac"), numeric: true, format: function (v) { return L.formatIdrCompact(v); } },
          { key: "ltv_cac_ratio", label: t("tbl1.col_ratio"), numeric: true, format: function (v) { return L.formatNumber(v, 2) + "x"; } }
        ],
        econRows
      )
    );
    tablesStack.appendChild(
      buildDataTableCard(
        t("tbl1.rfm_title"),
        [
          { key: "segment", label: t("tbl1.col_segment") },
          { key: "customers", label: t("tbl1.col_cust"), numeric: true, format: function (v) { return L.formatNumber(v); } },
          { key: "customer_share_pct", label: t("tbl1.col_cshare"), numeric: true, format: function (v) { return L.formatPct(v); } },
          { key: "revenue_share_pct", label: t("tbl1.col_rshare"), numeric: true, format: function (v) { return L.formatPct(v); } },
          { key: "avg_recency_days", label: t("tbl1.col_recency"), numeric: true, format: function (v) { return L.formatNumber(v, 1); } },
          { key: "avg_orders", label: t("tbl1.col_orders"), numeric: true, format: function (v) { return L.formatNumber(v, 2); } }
        ],
        cs.tables.rfm_summary || []
      )
    );

    renderExplorer();
    drawCharts();
    return drawCharts;
  }

  function setupCase2(cs, state, loc) {
    const L = global.PortfolioLoader;
    const C = global.PortfolioCharts;
    const explorer = document.getElementById("explorer-container");
    const chartsGrid = document.getElementById("case-charts-grid");
    const tablesStack = document.getElementById("case-tables-stack");
    const guides = (loc && loc.chart_guides) || {};
    const sm = cs.tables.summary_metrics || {};
    const post = cs.charts.bayesian_posterior || {};
    if (!state.case2Mode) state.case2Mode = "frequentist";

    L.clearEl(chartsGrid);
    chartsGrid.appendChild(
      createChartCard("case2-posterior-canvas", "Bayesian Posterior Conversion Densities", "", false, guides.bayesian_posterior)
    );
    chartsGrid.appendChild(
      createChartCard("case2-power-canvas", "Statistical Power Curve", "", false, guides.power_curve)
    );
    chartsGrid.appendChild(
      createChartCard("case2-cuped-canvas", "CUPED Variance Reduction", "", false, guides.cuped_comparison)
    );
    chartsGrid.appendChild(
      createChartCard("case2-segment-canvas", "Device-Stratified Conversion Parity", "", false, guides.segment_breakdown)
    );

    function renderExplorer() {
      L.clearEl(explorer);
      const controls = L.createEl("div", { className: "explorer-controls" });
      [
        { id: "frequentist", label: t("exp2.mode_freq") },
        { id: "cuped", label: t("exp2.mode_cuped") },
        { id: "bayesian", label: t("exp2.mode_bayes") }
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
          { label: t("exp2.cr_compare"), value: L.formatPct(sm.cr_control_pct) + " vs " + L.formatPct(sm.cr_treatment_pct), note: t("exp2.sessions_note", { n: L.formatNumber(totalSessions) }) },
          { label: t("exp2.lift_label"), value: "+" + L.formatNumber(sm.abs_lift_pp, 2) + " pp", note: t("exp2.rel_note", { v: L.formatNumber(sm.rel_lift_pct, 2) }) },
          { label: t("exp2.z_label"), value: "Z = " + L.formatNumber(sm.z_stat, 2), note: "p = " + Number(sm.freq_p_value).toExponential(2) },
          { label: t("exp2.ci_label"), value: "[+" + L.formatNumber(sm.ci_95_low_pp, 2) + ", +" + L.formatNumber(sm.ci_95_high_pp, 2) + "] pp", note: t("exp2.wald_note") },
          { label: t("exp2.srm_label"), value: localizeMetric("PASS") + " (p=" + L.formatNumber(sm.srm_p_value, 3) + ")", note: t("exp2.latency_note", { v: L.formatNumber(sm.latency_diff_ms, 2) }) }
        ]);
      } else if (state.case2Mode === "cuped") {
        renderStatCards(statsGrid, [
          { label: t("exp2.raw_rpu"), value: "+" + L.formatIdrCompact(sm.raw_rpu_diff_idr), note: "SE " + L.formatIdrCompact(sm.raw_se_idr) },
          { label: t("exp2.cuped_rpu"), value: "+" + L.formatIdrCompact(sm.cuped_rpu_diff_idr), note: "SE " + L.formatIdrCompact(sm.cuped_se_idr) },
          { label: t("exp2.var_red"), value: "-" + L.formatPct(sm.cuped_variance_reduction_pct), note: t("exp2.cov_note") },
          { label: t("exp2.cuped_ci"), value: "[" + L.formatIdrCompact(sm.cuped_ci_95_low_idr) + ", " + L.formatIdrCompact(sm.cuped_ci_95_high_idr) + "]", note: t("exp2.tight_note") },
          { label: t("exp2.cuped_p"), value: Number(sm.cuped_p_value).toExponential(2), note: t("exp2.decisive_note") }
        ]);
      } else {
        const ci = post.credible_interval_95_pp || [0, 0];
        renderStatCards(statsGrid, [
          { label: t("exp2.prob_b"), value: L.formatPct(Number(post.prob_b_beats_a) * 100), note: t("exp2.prior_note") },
          { label: t("exp2.loss_b"), value: L.formatNumber(post.expected_loss_b_pp, 4) + " pp", note: t("exp2.downside_note") },
          { label: t("exp2.loss_a"), value: L.formatNumber(post.expected_loss_a_pp, 4) + " pp", note: t("exp2.opp_note") },
          { label: t("exp2.cred_ci"), value: "[+" + L.formatNumber(ci[0], 2) + ", +" + L.formatNumber(ci[1], 2) + "] pp", note: t("exp2.mc_note") },
          { label: t("exp2.decision"), value: sm.decision || "SHIP", note: t("exp2.rollout_note") }
        ]);
      }

      explorer.appendChild(
        L.createEl("div", {
          className: "explorer-header",
          children: [
            L.createEl("div", {
              children: [
                L.createEl("span", { className: "section-kicker", text: t("exp2.kicker") }),
                L.createEl("h3", { className: "skill-card-title", text: t("exp2.title") })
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
        t("tbl2.seg_title"),
        [
          { key: "segment", label: t("tbl2.col_tier") },
          { key: "n_control", label: t("tbl2.col_nc"), numeric: true, format: function (v) { return L.formatNumber(v); } },
          { key: "n_treatment", label: t("tbl2.col_nt"), numeric: true, format: function (v) { return L.formatNumber(v); } },
          { key: "cr_control_pct", label: t("tbl2.col_crc"), numeric: true, format: function (v) { return L.formatPct(v, 3); } },
          { key: "cr_treatment_pct", label: t("tbl2.col_crt"), numeric: true, format: function (v) { return L.formatPct(v, 3); } },
          { key: "lift_pp", label: t("tbl2.col_lift"), numeric: true, format: function (v) { return "+" + L.formatNumber(v, 3) + " pp"; } },
          { key: "cuped_rpu_lift_idr", label: t("tbl2.col_cuped"), numeric: true, format: function (v) { return "+" + L.formatIdrCompact(v); } }
        ],
        cs.tables.segment_table || []
      )
    );

    const summaryRows = [
      { metric: t("tbl2.row_srm"), value: L.formatNumber(sm.srm_chi2, 2) + " / p = " + L.formatNumber(sm.srm_p_value, 4), note: t("tbl2.note_srm") },
      { metric: t("tbl2.row_cr"), value: "+" + L.formatNumber(sm.abs_lift_pp, 3) + " pp (+" + L.formatPct(sm.rel_lift_pct) + ")", note: "Z = " + L.formatNumber(sm.z_stat, 3) },
      { metric: t("tbl2.row_cuped"), value: "+" + L.formatIdrCompact(sm.cuped_rpu_diff_idr) + " (-" + L.formatPct(sm.cuped_variance_reduction_pct) + ")", note: "SE: " + L.formatIdrCompact(sm.raw_se_idr) + " → " + L.formatIdrCompact(sm.cuped_se_idr) },
      { metric: t("tbl2.row_bayes"), value: (sm.decision || "SHIP") + " (P(B>A)=" + L.formatPct(Number(sm.bayesian_prob_b_beats_a) * 100) + ")", note: "Loss B = " + L.formatNumber(sm.bayesian_expected_loss_b_pp, 4) + " pp" }
    ];
    tablesStack.appendChild(
      buildDataTableCard(
        t("tbl2.sum_title"),
        [
          { key: "metric", label: t("tbl2.col_audit") },
          { key: "value", label: t("tbl2.col_val"), numeric: true },
          { key: "note", label: t("tbl2.col_interp") }
        ],
        summaryRows
      )
    );

    renderExplorer();
    drawCharts();
    return drawCharts;
  }

  function setupCase3(cs, state, loc) {
    const L = global.PortfolioLoader;
    const C = global.PortfolioCharts;
    const explorer = document.getElementById("explorer-container");
    const chartsGrid = document.getElementById("case-charts-grid");
    const tablesStack = document.getElementById("case-tables-stack");
    const guides = (loc && loc.chart_guides) || {};
    const pc = cs.charts.profit_curve;
    const meta = cs.metadata || {};
    const decileLoansSum = (cs.tables.decile_capture || []).reduce(function (s, r) {
      return s + (Number(r.loans) || 0);
    }, 0);
    const holdoutLoans = Number(meta.test_size) || decileLoansSum;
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
      createChartCard("case3-profit-canvas", "Expected & Realized Holdout Profit vs PD Cutoff", "", true, guides.profit_curve)
    );
    chartsGrid.appendChild(
      createChartCard("case3-roc-canvas", "Holdout ROC Curve & KS Separation", "", false, guides.roc_curve)
    );
    chartsGrid.appendChild(
      createChartCard("case3-iv-canvas", "Train-Only Information Value (IV) Ranking", "", false, guides.feature_iv)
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
        "aria-label": t("exp3.slider_label")
      }
    });
    const sliderBadge = L.createEl("span", { className: "slider-readout kpi-value" });
    const resetBtn = L.createEl("button", {
      className: "btn btn-secondary btn-sm",
      text: t("exp3.reset_btn", { v: L.formatNumber(pc.optimal_cutoff_pct, 2) }),
      attrs: { type: "button" }
    });
    const statsGrid = L.createEl("div", { className: "explorer-stats-grid" });

    explorer.appendChild(
      L.createEl("div", {
        className: "explorer-header",
        children: [
          L.createEl("div", {
            children: [
              L.createEl("span", { className: "section-kicker", text: t("exp3.kicker") }),
              L.createEl("h3", { className: "skill-card-title", text: t("exp3.title") })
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
                text: t("exp3.slider_label")
              }),
              sliderBadge
            ]
          }),
          sliderInput
        ]
      })
    );
    explorer.appendChild(statsGrid);

    function formatIdrFromMillion(mVal) {
      return L.formatIdrCompact(Number(mVal) * 1e6);
    }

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
      const deltaSigned = (deltaVsAllM >= 0 ? "+" : "") + formatIdrFromMillion(deltaVsAllM);

      L.setText(sliderBadge, "PD <= " + L.formatPct(cutoff) + (isOptimal ? t("exp3.optimal_tag") : ""));
      renderStatCards(statsGrid, [
        { label: t("exp3.cutoff_lbl"), value: "<= " + L.formatPct(cutoff), note: isOptimal ? t("exp3.opt_note") : t("exp3.be_note", { v: L.formatNumber(breakevenPct, 2) }) },
        { label: t("exp3.approval_lbl"), value: L.formatPct(pc.approval_rate_pct[idx]), note: t("exp3.loans_note", { a: L.formatNumber(Math.round((pc.approval_rate_pct[idx] / 100) * holdoutLoans)), b: L.formatNumber(holdoutLoans) }) },
        { label: t("exp3.exp_npl"), value: L.formatPct(pc.expected_npl_pct[idx]), note: t("exp3.exp_npl_note") },
        { label: t("exp3.real_npl"), value: L.formatPct(pc.realized_npl_pct[idx]), note: t("exp3.real_npl_note") },
        { label: t("exp3.exp_profit"), value: formatIdrFromMillion(expProfitM), note: t("exp3.vs_all_note", { v: deltaSigned }) },
        { label: t("exp3.real_profit"), value: formatIdrFromMillion(realProfitM), note: t("exp3.all_base_note", { v: formatIdrFromMillion(approveAllM) }) }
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
        t("tbl3.decile_title", { n: L.formatNumber(holdoutLoans) }),
        [
          { key: "decile", label: t("tbl3.col_decile"), numeric: true },
          { key: "loans", label: t("tbl3.col_loans"), numeric: true, format: function (v) { return L.formatNumber(v); } },
          { key: "defaults", label: t("tbl3.col_def"), numeric: true, format: function (v) { return L.formatNumber(v); } },
          { key: "default_rate_pct", label: t("tbl3.col_dr"), numeric: true, format: function (v) { return L.formatPct(v); } },
          { key: "cum_bad_capture_pct", label: t("tbl3.col_cum"), numeric: true, format: function (v) { return L.formatPct(v); } },
          { key: "lift", label: t("tbl3.col_lift"), numeric: true, format: function (v) { return L.formatNumber(v, 2) + "x"; } }
        ],
        cs.tables.decile_capture || [],
        function (row) { return row.decile <= 2; }
      )
    );
    tablesStack.appendChild(
      buildDataTableCard(
        t("tbl3.woe_title"),
        [
          { key: "feature", label: t("tbl3.col_pred") },
          { key: "iv", label: t("tbl3.col_iv"), numeric: true, format: function (v) { return L.formatNumber(v, 4); } },
          { key: "predictive_power", label: t("tbl3.col_tier"), format: function (v) { return localizeMetric(String(v)); } }
        ],
        cs.tables.woe_iv_summary || []
      )
    );

    syncSliderReadout(false);
    drawCharts();
    return drawCharts;
  }

  function setupCase4(cs, state, loc) {
    const L = global.PortfolioLoader;
    const C = global.PortfolioCharts;
    const explorer = document.getElementById("explorer-container");
    const chartsGrid = document.getElementById("case-charts-grid");
    const tablesStack = document.getElementById("case-tables-stack");
    const guides = (loc && loc.chart_guides) || {};
    const compRows = cs.tables.portfolio_comparison || [];
    const weights = cs.charts.portfolio_weights || {};
    const meta = cs.metadata || {};
    const capitalIdr = Number(meta.reference_capital_idr) || 100000000;
    const rfPct = Number(meta.risk_free_rate_pct) || 6.0;
    const mcSims = Number(meta.mc_simulations) || 10000;
    const mcDays = Number(meta.mc_horizon_days) || 21;
    const strategies = [
      { id: "min_variance", label: t("exp4.min_var"), tableName: "Min-Variance", weightKey: "min_variance_pct" },
      { id: "max_sharpe", label: t("exp4.max_sharpe"), tableName: "Max-Sharpe", weightKey: "max_sharpe_pct" },
      { id: "equal_weight", label: t("exp4.eq_wt"), tableName: "Equal-Weight", weightKey: "equal_weight_pct" }
    ];
    if (!state.case4Strategy) state.case4Strategy = "min_variance";

    L.clearEl(chartsGrid);
    chartsGrid.appendChild(
      createChartCard("case4-frontier-canvas", "Long-Only Markowitz Efficient Frontier", "", false, guides.efficient_frontier)
    );
    chartsGrid.appendChild(
      createChartCard("case4-weights-canvas", "Portfolio Allocation Weights", "", false, guides.portfolio_weights)
    );
    chartsGrid.appendChild(
      createChartCard("case4-ewma-canvas", "RiskMetrics EWMA Volatility", "", false, guides.ewma_volatility)
    );
    chartsGrid.appendChild(
      createChartCard("case4-drawdown-canvas", "Historical Underwater Drawdown", "", false, guides.drawdown_curve)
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
      const rfStr = L.formatNumber(rfPct, 1);
      renderStatCards(statsGrid, [
        { label: t("exp4.ann_ret"), value: (row.ann_return_pct >= 0 ? "+" : "") + L.formatPct(row.ann_return_pct), note: t("exp4.strat_note", { s: activeMeta.label }) },
        { label: t("exp4.ann_vol"), value: L.formatPct(row.ann_vol_pct), note: t("exp4.days_note") },
        { label: t("exp4.sharpe", { rf: rfStr }), value: (row.sharpe_ratio >= 0 ? "+" : "") + L.formatNumber(row.sharpe_ratio, 3), note: t("exp4.hurdle_note", { rf: rfStr }) },
        { label: t("exp4.var95"), value: L.formatPct(row.var_95_1m_pct), note: t("exp4.on_cap", { v: L.formatIdrCompact(row.var_95_1m_idr), cap: L.formatIdrCompact(capitalIdr) }) },
        { label: t("exp4.cvar95"), value: L.formatPct(row.cvar_95_1m_pct), note: t("exp4.es_note", { v: L.formatIdrCompact(row.cvar_95_1m_idr) }) },
        { label: t("exp4.cvar99"), value: L.formatPct(row.cvar_99_1m_pct) + " / " + L.formatPct(row.max_drawdown_pct), note: t("exp4.tail_note", { v: L.formatIdrCompact(row.cvar_99_1m_idr) }) }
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
        t("exp4.alloc_title", { s: activeMeta.label, cap: L.formatIdrCompact(capitalIdr) }),
        [
          { key: "ticker", label: t("tbl4.col_ticker") },
          { key: "weight_pct", label: t("tbl4.col_wt"), numeric: true, format: function (v) { return L.formatPct(v); } },
          { key: "capital_idr", label: t("tbl4.col_cap"), numeric: true, format: function (v) { return L.formatIdrCompact(v); } }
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
                L.createEl("span", { className: "section-kicker", text: t("exp4.kicker") }),
                L.createEl("h3", { className: "skill-card-title", text: t("exp4.title") })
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
        t("tbl4.comp_title", { sims: L.formatNumber(mcSims), days: L.formatNumber(mcDays) }),
        [
          { key: "strategy", label: t("tbl4.col_strat") },
          { key: "ann_return_pct", label: t("tbl4.col_ret"), numeric: true, format: function (v) { return L.formatPct(v); } },
          { key: "ann_vol_pct", label: t("tbl4.col_vol"), numeric: true, format: function (v) { return L.formatPct(v); } },
          { key: "sharpe_ratio", label: t("tbl4.col_sharpe"), numeric: true, format: function (v) { return L.formatNumber(v, 3); } },
          { key: "var_95_1m_idr", label: t("tbl4.col_var95"), numeric: true, format: function (v) { return L.formatIdrCompact(v); } },
          { key: "cvar_95_1m_idr", label: t("tbl4.col_cvar95"), numeric: true, format: function (v) { return L.formatIdrCompact(v); } },
          { key: "cvar_99_1m_idr", label: t("tbl4.col_cvar99"), numeric: true, format: function (v) { return L.formatIdrCompact(v); } },
          { key: "max_drawdown_pct", label: t("tbl4.col_dd"), numeric: true, format: function (v) { return L.formatPct(v); } }
        ],
        compRows
      )
    );
    tablesStack.appendChild(
      buildDataTableCard(
        t("tbl4.assets_title"),
        [
          { key: "ticker", label: t("tbl4.col_ticker") },
          { key: "ann_return_pct", label: t("tbl4.col_ret"), numeric: true, format: function (v) { return L.formatPct(v); } },
          { key: "ann_vol_pct", label: t("tbl4.col_vol"), numeric: true, format: function (v) { return L.formatPct(v); } },
          { key: "sharpe", label: t("tbl4.col_sharpe"), numeric: true, format: function (v) { return L.formatNumber(v, 3); } },
          { key: "max_dd_pct", label: t("tbl4.col_dd"), numeric: true, format: function (v) { return L.formatPct(v); } },
          { key: "w_min_var_pct", label: t("tbl4.col_minw"), numeric: true, format: function (v) { return L.formatPct(v); } },
          { key: "w_max_sharpe_pct", label: t("tbl4.col_maxw"), numeric: true, format: function (v) { return L.formatPct(v); } }
        ],
        cs.tables.asset_stats || []
      )
    );

    renderExplorer();
    drawCharts();
    return drawCharts;
  }

  /* ------------------------------------------------------------------------ */
  /* SQL Snippet Viewer, Recommendations, Limitations & Footer                */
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

  let sqlCopyResetTimer = null;
  let activeSqlTextGetter = null;

  function renderSqlViewer(cs, state, loc) {
    const L = global.PortfolioLoader;
    const container = document.getElementById("case-sql-viewer");
    if (!container) return;

    const snippets = Array.isArray(cs.sql_snippets) ? cs.sql_snippets : [];
    if (!snippets.length) return;

    const sqlGuides = (loc && Array.isArray(loc.sql_guides)) ? loc.sql_guides : [];
    if (typeof state.sqlTab !== "number" || state.sqlTab >= snippets.length) {
      state.sqlTab = 0;
    }

    let tabList = document.getElementById("case-sql-tabs");
    let copyBtn = document.getElementById("case-sql-copy");
    let purposeBar = document.getElementById("case-sql-purpose-bar");
    let purposeText = document.getElementById("case-sql-note");
    let codeEl = document.getElementById("case-sql-code");

    if (!tabList || !copyBtn || !purposeBar || !purposeText || !codeEl) {
      L.clearEl(container);
      tabList = L.createEl("div", { className: "sql-tab-list", attrs: { id: "case-sql-tabs", role: "tablist" } });
      copyBtn = L.createEl("button", {
        className: "btn btn-secondary btn-sm",
        attrs: { id: "case-sql-copy", type: "button" }
      });
      purposeText = L.createEl("span", { attrs: { id: "case-sql-note" } });
      purposeBar = L.createEl("div", {
        className: "sql-purpose-bar",
        attrs: { id: "case-sql-purpose-bar" },
        children: [
          L.createEl("span", { className: "sql-purpose-label", text: t("sql.purpose_label") }),
          purposeText
        ]
      });
      codeEl = L.createEl("code", { attrs: { id: "case-sql-code" } });
      container.appendChild(L.createEl("div", { className: "sql-tabs", children: [tabList, copyBtn] }));
      container.appendChild(purposeBar);
      container.appendChild(L.createEl("pre", { className: "sql-code-pre", children: [codeEl] }));
    }

    function setCopyButtonState(iconName, labelText) {
      L.clearEl(copyBtn);
      copyBtn.appendChild(L.createSvgIcon(iconName));
      copyBtn.appendChild(L.createEl("span", { text: labelText }));
      if (sqlCopyResetTimer !== null) {
        clearTimeout(sqlCopyResetTimer);
        sqlCopyResetTimer = null;
      }
      if (iconName !== "copy") {
        sqlCopyResetTimer = setTimeout(function () {
          sqlCopyResetTimer = null;
          setCopyButtonState("copy", t("common.copy_sql"));
        }, 1800);
      }
    }

    setCopyButtonState("copy", t("common.copy_sql"));

    function updateActiveSnippet() {
      const idx = state.sqlTab;
      const current = snippets[idx] || snippets[0];
      const guide = sqlGuides[idx] || {};
      const sqlText = current.sql || current.query || "";
      L.setText(codeEl, sqlText);
      if (guide.purpose) {
        purposeBar.style.display = "flex";
        L.setText(purposeText, guide.purpose);
      } else {
        purposeBar.style.display = "none";
      }
      Array.from(tabList.children).forEach(function (btn, i) {
        const isSel = i === idx;
        btn.className = "sql-tab-btn" + (isSel ? " is-active" : "");
        btn.setAttribute("aria-selected", isSel ? "true" : "false");
      });
    }

    L.clearEl(tabList);
    snippets.forEach(function (snip, idx) {
      const guide = sqlGuides[idx] || {};
      const tabTitle = guide.title || snip.title || "Query " + (idx + 1);
      const btn = L.createEl("button", {
        className: "sql-tab-btn",
        text: tabTitle,
        attrs: { type: "button", role: "tab" }
      });
      btn.addEventListener("click", function () {
        state.sqlTab = idx;
        updateActiveSnippet();
      });
      tabList.appendChild(btn);
    });

    activeSqlTextGetter = function () {
      const current = snippets[state.sqlTab] || snippets[0];
      return current.sql || current.query || "";
    };
    if (copyBtn.dataset.bound !== "1") {
      copyBtn.dataset.bound = "1";
      copyBtn.addEventListener("click", function () {
        const sqlText = typeof activeSqlTextGetter === "function" ? activeSqlTextGetter() : "";
        copyTextSafely(sqlText)
          .then(function () {
            setCopyButtonState("check", t("common.copied"));
          })
          .catch(function () {
            setCopyButtonState("close", t("common.copy_unavailable"));
          });
      });
    }

    updateActiveSnippet();
  }

  function renderRecommendationsAndFooter(data, activeCase, loc) {
    const L = global.PortfolioLoader;
    const recList = document.getElementById("case-recommendations-list");
    if (recList) {
      L.clearEl(recList);
      const plan = (loc && Array.isArray(loc.action_plan) && loc.action_plan.length) ? loc.action_plan : null;
      if (plan) {
        plan.forEach(function (item, idx) {
          recList.appendChild(
            L.createEl("article", {
              className: "action-card",
              children: [
                L.createEl("div", {
                  className: "action-card-top",
                  children: [
                    L.createEl("span", { className: "action-priority-tag", text: item.priority || ("P" + (idx + 1)) }),
                    item.owner
                      ? L.createEl("span", {
                          className: "action-owner-tag",
                          text: t("case.action_owner_label") + ": " + item.owner
                        })
                      : null
                  ]
                }),
                L.createEl("h3", { className: "action-card-title", text: item.title || "" }),
                L.createEl("p", { className: "action-card-body", text: item.action || "" }),
                item.expected_impact
                  ? L.createEl("div", {
                      className: "action-impact-row",
                      children: [
                        L.createEl("span", { className: "action-impact-label", text: t("case.action_impact_label") }),
                        L.createEl("span", { className: "action-impact-val", text: item.expected_impact })
                      ]
                    })
                  : null
              ]
            })
          );
        });
      } else {
        const recs = (loc && Array.isArray(loc.business_recommendations) && loc.business_recommendations.length)
          ? loc.business_recommendations
          : (activeCase.business_recommendations || []);
        recs.forEach(function (rec) {
          recList.appendChild(L.createEl("div", { className: "recommendation-item", text: rec }));
        });
      }
    }

    const limWrap = document.getElementById("case-limitations");
    if (limWrap) {
      L.clearEl(limWrap);
      const items = (loc && Array.isArray(loc.limitations)) ? loc.limitations : [];
      if (items.length) {
        const grid = L.createEl("div", { className: "limitations-grid" });
        items.forEach(function (item) {
          grid.appendChild(
            L.createEl("div", {
              className: "limitation-item",
              children: [
                L.createEl("h4", { text: item.title }),
                L.createEl("p", { text: item.detail })
              ]
            })
          );
        });
        limWrap.appendChild(
          L.createEl("article", {
            className: "surface-card limitations-card",
            children: [
              L.createEl("div", {
                className: "limitations-card-head",
                children: [
                  L.createSvgIcon("alert-circle"),
                  L.createEl("h3", { text: t("case.limitations_heading") })
                ]
              }),
              grid
            ]
          })
        );
      }
    }

    const navFooter = document.getElementById("case-nav-footer");
    if (navFooter) {
      L.clearEl(navFooter);
      const cases = data.case_studies || [];
      const idx = cases.findIndex(function (c) { return c.slug === activeCase.slug; });
      const prev = idx > 0 ? cases[idx - 1] : null;
      const next = idx >= 0 && idx < cases.length - 1 ? cases[idx + 1] : null;

      if (prev) {
        const prevLoc = getCaseContent(prev);
        navFooter.appendChild(
          L.createEl("a", {
            className: "surface-card case-nav-link",
            attrs: { href: withLang("case-study.html?id=" + encodeURIComponent(prev.slug)) },
            children: [
              L.createEl("span", { className: "case-nav-dir", text: t("case.nav_prev") }),
              L.createEl("span", { className: "case-nav-title", text: prev.number + " · " + ((prevLoc && prevLoc.title) || prev.title) })
            ]
          })
        );
      }
      navFooter.appendChild(
        L.createEl("a", {
          className: "surface-card case-nav-link",
          attrs: { href: withLang("index.html#case-studies") },
          children: [
            L.createEl("span", { className: "case-nav-dir", text: t("case.nav_overview_dir") }),
            L.createEl("span", { className: "case-nav-title", text: t("case.nav_overview_title") })
          ]
        })
      );
      if (next) {
        const nextLoc = getCaseContent(next);
        navFooter.appendChild(
          L.createEl("a", {
            className: "surface-card case-nav-link",
            attrs: { href: withLang("case-study.html?id=" + encodeURIComponent(next.slug)) },
            children: [
              L.createEl("span", { className: "case-nav-dir", text: t("case.nav_next") }),
              L.createEl("span", { className: "case-nav-title", text: next.number + " · " + ((nextLoc && nextLoc.title) || next.title) })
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
      L.setText(genEl, t("case.footer_generated") + String(activeCase.generated_at).slice(0, 10));
    }
  }

  function bootstrap() {
    const L = global.PortfolioLoader;
    const C = global.PortfolioCharts;
    const I = global.PortfolioI18n;
    if (!L) return;

    const explorerState = {};
    let redrawActiveCharts = null;
    let dashboardHandle = null;
    let loadedData = null;
    let activeCase = null;
    let requestedSlug = null;

    function renderWholePage() {
      applyStaticTranslations();
      if (L.updateThemeButton) {
        L.updateThemeButton(document.getElementById("theme-toggle"), L.getActiveTheme());
      }
      if (!loadedData) return;
      renderTopBar(loadedData, activeCase);
      if (!activeCase) {
        if (global.PortfolioInfographic && typeof global.PortfolioInfographic.destroy === "function") {
          global.PortfolioInfographic.destroy();
        }
        renderNotFoundState(loadedData, requestedSlug || "");
        return;
      }

      const loc = getCaseContent(activeCase);
      renderCaseHeaderAndNarrative(activeCase, loc);
      renderTldrAndPipeline(activeCase, loc);
      if (global.PortfolioInfographic && typeof global.PortfolioInfographic.render === "function") {
        global.PortfolioInfographic.render(
          document.getElementById("case-infographic-mount"),
          activeCase,
          loc,
          getLang()
        );
      }
      renderBackgroundAndQuestions(activeCase, loc);
      renderDataPrepSteps(loc);
      renderDatasetProfile(activeCase, loc);
      renderKeyFindings(loc);
      renderTechAppendixMeta(activeCase, loc);
      renderSqlViewer(activeCase, explorerState, loc);
      renderRecommendationsAndFooter(loadedData, activeCase, loc);
      initJumpBarObserver();

      if (C) C.destroyAllCharts();
      dashboardHandle = null;
      redrawActiveCharts = null;

      const biMount = document.getElementById("bi-dashboard-mount");
      if (biMount && global.PortfolioDashboard && activeCase.dashboard) {
        L.clearEl(document.getElementById("explorer-container"));
        L.clearEl(document.getElementById("case-charts-grid"));
        L.clearEl(document.getElementById("case-tables-stack"));
        dashboardHandle = global.PortfolioDashboard.mount(biMount, activeCase, loc, {
          state: explorerState.dashboard
        });
        explorerState.dashboard = global.PortfolioDashboard.getState(activeCase.slug);
      } else {
        if (biMount) L.clearEl(biMount);
        if (activeCase.slug === "ecommerce-cohort-survival") {
          redrawActiveCharts = setupCase1(activeCase, explorerState, loc);
        } else if (activeCase.slug === "ab-testing-bayesian-cuped") {
          redrawActiveCharts = setupCase2(activeCase, explorerState, loc);
        } else if (activeCase.slug === "fintech-credit-risk-cutoff") {
          redrawActiveCharts = setupCase3(activeCase, explorerState, loc);
        } else if (activeCase.slug === "idx-markowitz-portfolio-risk") {
          redrawActiveCharts = setupCase4(activeCase, explorerState, loc);
        }
      }
    }

    L.initThemeToggle(document.getElementById("theme-toggle"), function () {
      if (activeCase && global.PortfolioInfographic && typeof global.PortfolioInfographic.render === "function") {
        global.PortfolioInfographic.render(
          document.getElementById("case-infographic-mount"),
          activeCase,
          getCaseContent(activeCase),
          getLang()
        );
      }
      if (dashboardHandle && typeof dashboardHandle.redraw === "function") {
        dashboardHandle.redraw({ noAnim: true });
      } else if (typeof redrawActiveCharts === "function") {
        if (C) C.destroyAllCharts();
        redrawActiveCharts();
      }
    });

    if (I && typeof I.initLangToggle === "function") {
      I.initLangToggle(document.getElementById("lang-toggle"), function () {
        renderWholePage();
      });
    }

    L.loadPortfolioData()
      .then(function (data) {
        loadedData = data;
        const cases = Array.isArray(data.case_studies) ? data.case_studies : [];
        const params = new URLSearchParams(global.location ? global.location.search : "");
        requestedSlug = params.get("id") || params.get("case");
        activeCase = requestedSlug
          ? cases.find(function (c) { return c.slug === requestedSlug; })
          : cases[0];
        renderWholePage();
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
