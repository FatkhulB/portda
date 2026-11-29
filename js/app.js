/* Main portfolio controller for index.html (Swiss Editorial Cobalt & White + EN/ID i18n). */

(function (global) {
  "use strict";

  const INDEX_STRINGS = {
    en: {
      "idx.page_title": "Fatkhul Barri · Quantitative Data Analyst Portfolio",
      "nav.brand": "Fatkhul Barri · Quant DA",
      "nav.overview": "Overview",
      "nav.cases": "Case Studies",
      "nav.workflow": "Approach",
      "nav.skills": "Skills",
      "nav.credentials": "Credentials",
      "nav.experience": "Background",
      "nav.contact": "Contact",
      "nav.download_cv_pdf": "Download CV (PDF)",
      "hero.eyebrow": "ITS Mathematics · Reproducible Quantitative Analytics",
      "hero.cta_cases": "Explore Case Studies",
      "hero.cta_cv": "Download CV (PDF)",
      "hero.chip_cases_val": "{n} Reproducible Case Studies",
      "hero.chip_cases_lbl": "{kpis} audited KPIs · SQLite & Python",
      "hero.chip_certs_val": "{n} Verified Credentials",
      "hero.chip_certs_lbl": "Dicoding & DQLab · Public verify URLs",
      "hero.chip_prov_lbl": "Transparent data provenance per case",
      "hero.chip_tools_val": "{n} Analytical Stacks",
      "hero.chip_tools_lbl": "SQL · Python · Statistical Modeling · BI",
      "hero.prov_live": "{n} Live IDX",
      "hero.prov_cached": "{n} Cached IDX",
      "hero.prov_synth": "{n} Calibrated",
      "idx.cases_kicker": "Quantitative Case Studies",
      "idx.cases_title": "End-to-End SQL, Python & Mathematical Decision Pipelines",
      "idx.cases_subtitle": "Every case study pairs auditable SQLite queries and deterministic Python modeling with plain-language takeaways, interactive explorers, and explicit data provenance.",
      "idx.filter_all": "All Domains",
      "idx.filter_ecommerce": "E-Commerce",
      "idx.filter_experimentation": "Experimentation",
      "idx.filter_credit": "Credit Risk",
      "idx.filter_finance": "Quant Finance (IDX)",
      "idx.comp_title": "Side-by-Side Case Comparison Matrix",
      "idx.comp_hint": "Scan scope, core math, headline KPI, and data provenance in 10 seconds",
      "idx.comp_col_case": "Case Study",
      "idx.comp_col_domain": "Domain",
      "idx.comp_col_math": "Core Quantitative Methods",
      "idx.comp_col_kpi": "Headline Verified KPI",
      "idx.comp_col_source": "Data Provenance",
      "idx.workflow_kicker": "Analytical Framework",
      "idx.workflow_title": "How I Turn Raw Data & Mathematics Into Clear Business Decisions",
      "idx.workflow_subtitle": "A disciplined four-stage process built for both executive clarity and technical reproducibility.",
      "idx.skills_kicker": "Mathematics to Execution",
      "idx.skills_title": "Quantitative Skill Matrix",
      "idx.skills_subtitle": "Connecting Mathematics theory at ITS directly to SQL engineering, statistical inference, optimization, and executive BI.",
      "idx.certs_kicker": "Verified Training",
      "idx.certs_title": "Data, SQL, Python & Finance Credentials",
      "idx.certs_subtitle": "Filter verified credentials by analytical discipline, inspect certificate previews, or open each issuer verification URL directly.",
      "cert.cat_all": "All",
      "cert.cat_data": "Data Science",
      "cert.cat_sql": "SQL",
      "cert.cat_python": "Python",
      "cert.cat_excel": "Excel",
      "cert.cat_finance": "Finance",
      "cert.cat_other": "Soft Skills",
      "cert.prev": "Prev",
      "cert.next": "Next",
      "cert.esc_hint": "Use ←/→ or Esc",
      "idx.exp_kicker": "Background & Leadership",
      "idx.exp_title": "Academic Foundation & Organizational Experience",
      "idx.exp_subtitle": "Formal mathematical coursework at Institut Teknologi Sepuluh Nopember (ITS) alongside cross-functional campus technical and media execution.",
      "idx.edu_kicker": "Academic Foundation",
      "idx.edu_prior": "Prior Education: ",
      "idx.contact_kicker": "Public Channels",
      "idx.contact_title": "Connect & Inspect Source Repositories",
      "idx.contact_subtitle": "Reach out for Data Analyst internships, quantitative product analytics, risk modeling, or collaborative research.",
      "contact.cv_label": "Curriculum Vitae",
      "contact.cv_value": "Download PDF CV",
      "footer.brand": "Fatkhul Barri · Quantitative Data Analyst Portfolio",
      "footer.generated": "Pipeline Bundle Verified: ",
      "footer.creative_mode": "Creative Mode: Persona 3 Reload Portfolio →",
      "idx.load_error_title": "Unable to load portfolio data"
    },
    id: {
      "idx.page_title": "Fatkhul Barri · Portofolio Quantitative Data Analyst",
      "nav.brand": "Fatkhul Barri · Quant DA",
      "nav.overview": "Ringkasan",
      "nav.cases": "Studi Kasus",
      "nav.workflow": "Alur Kerja",
      "nav.skills": "Keahlian",
      "nav.credentials": "Sertifikasi",
      "nav.experience": "Latar Belakang",
      "nav.contact": "Kontak",
      "nav.download_cv_pdf": "Unduh CV (PDF)",
      "hero.eyebrow": "Matematika ITS · Analitik Kuantitatif Reproduksibel",
      "hero.cta_cases": "Jelajahi Studi Kasus",
      "hero.cta_cv": "Unduh CV (PDF)",
      "hero.chip_cases_val": "{n} Studi Kasus Reproduksibel",
      "hero.chip_cases_lbl": "{kpis} KPI teraudit · SQLite & Python",
      "hero.chip_certs_val": "{n} Sertifikasi Terverifikasi",
      "hero.chip_certs_lbl": "Dicoding & DQLab · Tautan verifikasi publik",
      "hero.chip_prov_lbl": "Asal-usul data transparan per kasus",
      "hero.chip_tools_val": "{n} Stack Analitik",
      "hero.chip_tools_lbl": "SQL · Python · Pemodelan Statistik · BI",
      "hero.prov_live": "{n} Data IDX Nyata",
      "hero.prov_cached": "{n} Snapshot IDX",
      "hero.prov_synth": "{n} Benchmark Terkalibrasi",
      "idx.cases_kicker": "Studi Kasus Kuantitatif",
      "idx.cases_title": "Pipeline SQL, Python & Pemodelan Keputusan Bisnis End-to-End",
      "idx.cases_subtitle": "Setiap studi kasus memadukan kueri SQLite teraudit dan pemodelan Python deterministik dengan ringkasan awam, eksplorer interaktif, dan transparansi asal data.",
      "idx.filter_all": "Semua Domain",
      "idx.filter_ecommerce": "E-Commerce",
      "idx.filter_experimentation": "Eksperimen Produk",
      "idx.filter_credit": "Risiko Kredit",
      "idx.filter_finance": "Keuangan Kuantitatif (IDX)",
      "idx.comp_title": "Matriks Perbandingan 4 Studi Kasus",
      "idx.comp_hint": "Pindai domain, metode inti, KPI utama, dan sumber data dalam 10 detik",
      "idx.comp_col_case": "Studi Kasus",
      "idx.comp_col_domain": "Domain",
      "idx.comp_col_math": "Metode Kuantitatif Inti",
      "idx.comp_col_kpi": "KPI Utama Terverifikasi",
      "idx.comp_col_source": "Asal Data",
      "idx.workflow_kicker": "Kerangka Kerja Analitik",
      "idx.workflow_title": "Cara Saya Mengubah Data Mentah & Matematika Menjadi Keputusan Bisnis",
      "idx.workflow_subtitle": "Proses empat tahap yang terstruktur agar tajam secara teknis sekaligus mudah dipahami pemangku kepentingan.",
      "idx.skills_kicker": "Matematika ke Eksekusi",
      "idx.skills_title": "Matriks Keahlian Kuantitatif",
      "idx.skills_subtitle": "Menghubungkan fondasi Matematika di ITS langsung dengan rekayasa SQL, inferensi statistik, optimasi, dan pelaporan BI.",
      "idx.certs_kicker": "Pelatihan Terverifikasi",
      "idx.certs_title": "Sertifikasi Data, SQL, Python & Keuangan",
      "idx.certs_subtitle": "Saring sertifikasi berdasarkan disiplin analitik, pratinjau dokumen langsung, atau buka tautan verifikasi resmi penerbit.",
      "cert.cat_all": "Semua",
      "cert.cat_data": "Data Science",
      "cert.cat_sql": "SQL",
      "cert.cat_python": "Python",
      "cert.cat_excel": "Excel",
      "cert.cat_finance": "Keuangan",
      "cert.cat_other": "Soft Skills",
      "cert.prev": "Sebelumnya",
      "cert.next": "Berikutnya",
      "cert.esc_hint": "Gunakan ←/→ atau Esc",
      "idx.exp_kicker": "Latar Belakang & Organisasi",
      "idx.exp_title": "Fondasi Akademik & Pengalaman Organisasi",
      "idx.exp_subtitle": "Perkuliahan Matematika formal di Institut Teknologi Sepuluh Nopember (ITS) dipadukan eksekusi teknis dan media lintas tim.",
      "idx.edu_kicker": "Fondasi Akademik",
      "idx.edu_prior": "Pendidikan Sebelumnya: ",
      "idx.contact_kicker": "Kanal Publik",
      "idx.contact_title": "Terhubung & Tinjau Repositori Kode",
      "idx.contact_subtitle": "Hubungi saya untuk peluang magang Data Analyst / BI, analitik produk kuantitatif, pemodelan risiko, atau kolaborasi riset.",
      "contact.cv_label": "Curriculum Vitae",
      "contact.cv_value": "Unduh CV (PDF)",
      "footer.brand": "Fatkhul Barri · Portofolio Quantitative Data Analyst",
      "footer.generated": "Bundle Pipeline Terverifikasi: ",
      "footer.creative_mode": "Mode Kreatif: Portofolio Persona 3 Reload →",
      "idx.load_error_title": "Gagal memuat data portofolio"
    }
  };

  if (global.PortfolioI18n && typeof global.PortfolioI18n.registerStrings === "function") {
    global.PortfolioI18n.registerStrings(INDEX_STRINGS);
  }

  const CASE_DOMAIN_MAP = {
    "ecommerce-cohort-survival": "ecommerce",
    "ab-testing-bayesian-cuped": "experimentation",
    "fintech-credit-risk-cutoff": "credit",
    "idx-markowitz-portfolio-risk": "finance"
  };

  function getLang() {
    return (global.PortfolioI18n && global.PortfolioI18n.getActiveLang()) || "en";
  }

  function t(key, vars) {
    const lang = getLang();
    if (global.PortfolioI18n && typeof global.PortfolioI18n.t === "function") {
      return global.PortfolioI18n.t(key, lang, vars);
    }
    let out = (INDEX_STRINGS[lang] && INDEX_STRINGS[lang][key]) || INDEX_STRINGS.en[key] || key;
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

  function applyStaticTranslations() {
    document.title = t("idx.page_title");
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      const key = el.getAttribute("data-i18n");
      if (key) {
        el.textContent = t(key);
      }
    });
  }

  function renderHero(data) {
    const L = global.PortfolioLoader;
    const I = global.PortfolioI18n;
    const lang = getLang();
    const profile = data.profile || {};
    const profileI18n = I && typeof I.getProfileContent === "function" ? I.getProfileContent(lang) : null;
    const cases = Array.isArray(data.case_studies) ? data.case_studies : [];
    const certs = Array.isArray(data.certificates) ? data.certificates : [];
    const tools = (data.skills_matrix && Array.isArray(data.skills_matrix.applied_tools))
      ? data.skills_matrix.applied_tools
      : [];

    L.setText(document.getElementById("hero-name"), profile.name);
    L.setText(document.getElementById("hero-title"), (profileI18n && profileI18n.title) || profile.title);
    L.setText(document.getElementById("hero-bio"), (profileI18n && profileI18n.bio_summary) || profile.bio_summary);
    L.setText(
      document.getElementById("hero-availability-text"),
      (profileI18n && profileI18n.availability) || profile.availability || ""
    );
    L.setText(document.getElementById("hero-portrait-name"), profile.name);
    L.setText(
      document.getElementById("hero-location"),
      lang === "id" ? "Surabaya, Jawa Timur, Indonesia" : profile.location
    );

    const avatar = document.getElementById("hero-avatar");
    if (avatar && profile.avatar) {
      avatar.setAttribute("src", profile.avatar);
      avatar.setAttribute("alt", (profile.name || "Analyst") + " portrait");
    }

    const cvTargets = [
      document.getElementById("nav-cv-link"),
      document.getElementById("nav-drawer-cv-link"),
      document.getElementById("hero-cv-link")
    ];
    cvTargets.forEach(function (link) {
      if (link && profile.cv_url) {
        link.setAttribute("href", profile.cv_url);
      }
    });

    const totalKpis = cases.reduce(function (acc, item) {
      return acc + (Array.isArray(item.kpis) ? item.kpis.length : 0);
    }, 0);
    const liveIdxCount = cases.filter(function (c) {
      return c.data_source_mode === "live_yahoo_idx";
    }).length;
    const cachedIdxCount = cases.filter(function (c) {
      return c.data_source_mode === "cached_idx_snapshot" ||
        c.data_source_mode === "cached_snapshot";
    }).length;
    const syntheticCount = cases.length - liveIdxCount - cachedIdxCount;
    const provenanceParts = [];
    if (liveIdxCount > 0) provenanceParts.push(t("hero.prov_live", { n: liveIdxCount }));
    if (cachedIdxCount > 0) provenanceParts.push(t("hero.prov_cached", { n: cachedIdxCount }));
    if (syntheticCount > 0) provenanceParts.push(t("hero.prov_synth", { n: syntheticCount }));
    const provenanceSummary = provenanceParts.join(" + ") || "Verified Provenance";

    const chips = [
      {
        value: t("hero.chip_cases_val", { n: cases.length }),
        label: t("hero.chip_cases_lbl", { kpis: totalKpis })
      },
      {
        value: t("hero.chip_certs_val", { n: certs.length }),
        label: t("hero.chip_certs_lbl")
      },
      {
        value: provenanceSummary,
        label: t("hero.chip_prov_lbl")
      },
      {
        value: t("hero.chip_tools_val", { n: tools.length }),
        label: t("hero.chip_tools_lbl")
      }
    ];

    const strip = document.getElementById("hero-kpi-strip");
    L.clearEl(strip);
    chips.forEach(function (chip) {
      strip.appendChild(
        L.createEl("div", {
          className: "hero-chip",
          children: [
            L.createEl("div", { className: "hero-chip-value mono-num", text: chip.value }),
            L.createEl("div", { className: "hero-chip-label", text: chip.label })
          ]
        })
      );
    });
  }

  function renderWorkflow() {
    const L = global.PortfolioLoader;
    const I = global.PortfolioI18n;
    const grid = document.getElementById("workflow-grid");
    if (!grid) return;
    L.clearEl(grid);
    const steps = (I && typeof I.getWorkflowSteps === "function") ? I.getWorkflowSteps(getLang()) : [];
    steps.forEach(function (step) {
      grid.appendChild(
        L.createEl("article", {
          className: "workflow-step",
          children: [
            L.createEl("div", {
              className: "workflow-step-head",
              children: [
                L.createEl("span", { className: "workflow-step-num", text: step.index }),
                L.createEl("span", {
                  className: "workflow-step-icon",
                  children: [L.createSvgIcon(step.icon || "target")]
                })
              ]
            }),
            L.createEl("h3", { text: step.title }),
            L.createEl("p", { text: step.detail })
          ]
        })
      );
    });
  }

  function getLocalizedCase(cs) {
    const I = global.PortfolioI18n;
    const lang = getLang();
    const content = (I && typeof I.getCaseContent === "function") ? I.getCaseContent(cs.slug, lang) : null;
    return {
      title: (content && content.title) || cs.title,
      subtitle: (content && content.subtitle) || cs.subtitle,
      domain: (content && content.domain) || cs.domain,
      kpi_labels: (content && Array.isArray(content.kpi_labels)) ? content.kpi_labels : null
    };
  }

  function renderCaseSection(data, uiState) {
    const L = global.PortfolioLoader;
    const filterBar = document.getElementById("case-filter-bar");
    const grid = document.getElementById("cases-grid");
    const compWrap = document.getElementById("cases-comparison-wrap");
    const cases = Array.isArray(data.case_studies) ? data.case_studies : [];

    if (filterBar) {
      L.clearEl(filterBar);
      const filters = [
        { id: "all", label: t("idx.filter_all") + " (" + cases.length + ")" },
        { id: "ecommerce", label: t("idx.filter_ecommerce") },
        { id: "experimentation", label: t("idx.filter_experimentation") },
        { id: "credit", label: t("idx.filter_credit") },
        { id: "finance", label: t("idx.filter_finance") }
      ];
      filters.forEach(function (f) {
        const isActive = uiState.caseFilter === f.id;
        const btn = L.createEl("button", {
          className: "filter-pill" + (isActive ? " is-active" : ""),
          text: f.label,
          attrs: { type: "button", "aria-pressed": isActive ? "true" : "false", "data-domain": f.id }
        });
        btn.addEventListener("click", function () {
          uiState.caseFilter = f.id;
          renderCaseSection(data, uiState);
          renderAllMiniCharts(data, uiState);
        });
        filterBar.appendChild(btn);
      });
    }

    const filteredCases = uiState.caseFilter === "all"
      ? cases
      : cases.filter(function (cs) { return CASE_DOMAIN_MAP[cs.slug] === uiState.caseFilter; });

    if (grid) {
      L.clearEl(grid);
      filteredCases.forEach(function (cs) {
        const prov = L.getProvenanceInfo(cs);
        const loc = getLocalizedCase(cs);
        const methodsRow = L.createEl("div", { className: "tag-row" });
        (cs.math_methods || []).slice(0, 4).forEach(function (method) {
          methodsRow.appendChild(L.createEl("span", { className: "method-pill", text: method }));
        });

        const kpisRow = L.createEl("div", { className: "case-card-kpis" });
        (cs.kpis || []).slice(0, 2).forEach(function (kpi, idx) {
          const kpiLabel = (loc.kpi_labels && loc.kpi_labels[idx]) || kpi.label;
          kpisRow.appendChild(
            L.createEl("div", {
              className: "mini-kpi",
              children: [
                L.createEl("div", { className: "mini-kpi-label", text: kpiLabel }),
                L.createEl("div", { className: "mini-kpi-value kpi-value", text: localizeMetric(kpi.value) }),
                L.createEl("div", { className: "mini-kpi-delta mono-num", text: localizeMetric(kpi.delta) })
              ]
            })
          );
        });

        const canvasId = "mini-chart-" + cs.id;
        const chartBox = L.createEl("div", {
          className: "mini-chart-box",
          children: [
            L.createEl("canvas", {
              attrs: {
                id: canvasId,
                role: "img",
                "aria-label": loc.title
              }
            })
          ]
        });

        const detailHref = withLang("case-study.html?id=" + encodeURIComponent(cs.slug));
        const ctaLink = L.createEl("a", {
          className: "btn btn-primary btn-sm",
          attrs: { href: detailHref },
          children: [
            L.createEl("span", { text: t("common.read_case") }),
            L.createSvgIcon("arrow-right")
          ]
        });

        const card = L.createEl("article", {
          className: "surface-card case-card",
          children: [
            L.createEl("div", {
              className: "case-card-top",
              children: [
                L.createEl("div", {
                  className: "case-num-domain",
                  children: [
                    L.createEl("span", { className: "case-number", text: cs.number }),
                    L.createEl("span", { className: "case-domain", text: loc.domain })
                  ]
                }),
                L.createEl("span", {
                  className: "provenance-badge " + prov.toneClass,
                  children: [
                    L.createSvgIcon("shield"),
                    L.createEl("span", { text: prov.badgeText })
                  ]
                })
              ]
            }),
            L.createEl("div", {
              children: [
                L.createEl("h3", { className: "case-card-title", text: loc.title }),
                L.createEl("p", { className: "case-card-subtitle", text: loc.subtitle })
              ]
            }),
            methodsRow,
            kpisRow,
            chartBox,
            L.createEl("div", {
              className: "case-card-footer",
              children: [
                L.createEl("span", {
                  className: "case-domain",
                  text: (cs.tools || []).slice(0, 3).join(" · ")
                }),
                ctaLink
              ]
            })
          ]
        });
        grid.appendChild(card);
      });
    }

    if (compWrap) {
      L.clearEl(compWrap);
      const theadRow = L.createEl("tr", {
        children: [
          L.createEl("th", { text: t("idx.comp_col_case") }),
          L.createEl("th", { text: t("idx.comp_col_domain") }),
          L.createEl("th", { text: t("idx.comp_col_math") }),
          L.createEl("th", { text: t("idx.comp_col_kpi") }),
          L.createEl("th", { text: t("idx.comp_col_source") })
        ]
      });
      const tbody = L.createEl("tbody");
      cases.forEach(function (cs) {
        const prov = L.getProvenanceInfo(cs);
        const loc = getLocalizedCase(cs);
        const leadKpi = (cs.kpis && cs.kpis[0]) || { label: "", value: "—", delta: "" };
        const leadLabel = (loc.kpi_labels && loc.kpi_labels[0]) || leadKpi.label;
        const href = withLang("case-study.html?id=" + encodeURIComponent(cs.slug));
        tbody.appendChild(
          L.createEl("tr", {
            children: [
              L.createEl("td", {
                className: "comp-case-cell",
                children: [
                  L.createEl("a", {
                    attrs: { href: href },
                    text: cs.number + " · " + loc.title
                  })
                ]
              }),
              L.createEl("td", { text: loc.domain }),
              L.createEl("td", {
                className: "comp-methods-cell",
                text: (cs.math_methods || []).slice(0, 3).join(" · ")
              }),
              L.createEl("td", {
                className: "comp-kpi-cell",
                children: [
                  L.createEl("div", { className: "comp-kpi-primary", text: localizeMetric(leadKpi.value) }),
                  L.createEl("div", { className: "comp-kpi-sub", text: leadLabel })
                ]
              }),
              L.createEl("td", {
                children: [
                  L.createEl("span", {
                    className: "provenance-badge " + prov.toneClass,
                    text: prov.badgeText
                  })
                ]
              })
            ]
          })
        );
      });

      compWrap.appendChild(
        L.createEl("div", {
          className: "comparison-table-head",
          children: [
            L.createEl("h3", { text: t("idx.comp_title") }),
            L.createEl("span", { text: t("idx.comp_hint") })
          ]
        })
      );
      compWrap.appendChild(
        L.createEl("div", {
          className: "table-scroll",
          children: [
            L.createEl("table", {
              className: "data-table comparison-table",
              children: [
                L.createEl("thead", { children: [theadRow] }),
                tbody
              ]
            })
          ]
        })
      );
    }
  }

  function renderAllMiniCharts(data, uiState) {
    const C = global.PortfolioCharts;
    if (!C) return;
    C.destroyAllCharts();
    const cases = Array.isArray(data.case_studies) ? data.case_studies : [];
    const activeCases = (uiState && uiState.caseFilter && uiState.caseFilter !== "all")
      ? cases.filter(function (cs) { return CASE_DOMAIN_MAP[cs.slug] === uiState.caseFilter; })
      : cases;
    activeCases.forEach(function (cs) {
      C.renderMiniCaseChart("mini-chart-" + cs.id, cs);
    });
  }

  function renderSkills(data) {
    const L = global.PortfolioLoader;
    const I = global.PortfolioI18n;
    const matrix = data.skills_matrix || {};
    const localizedSkills = (I && typeof I.getSkillsContent === "function") ? I.getSkillsContent(getLang()) : null;
    const foundationsGrid = document.getElementById("skills-foundations-grid");
    const toolsGrid = document.getElementById("skills-tools-grid");

    if (foundationsGrid) {
      L.clearEl(foundationsGrid);
      (matrix.mathematical_foundations || []).forEach(function (item, idx) {
        const locItem = (localizedSkills && localizedSkills.foundations && localizedSkills.foundations[idx]) || item;
        const conceptList = L.createEl("ul", { className: "skill-concepts" });
        (locItem.concepts || item.concepts || []).forEach(function (c) {
          conceptList.appendChild(L.createEl("li", { text: c }));
        });
        const toolsRow = L.createEl("div", { className: "tag-row" });
        (item.applied_tools || []).forEach(function (tool) {
          const shortName = String(tool).split("—")[0].trim();
          toolsRow.appendChild(L.createEl("span", { className: "method-pill", text: shortName }));
        });
        foundationsGrid.appendChild(
          L.createEl("article", {
            className: "surface-card skill-card",
            children: [
              L.createEl("h3", { className: "skill-card-title", text: locItem.foundation || item.foundation }),
              conceptList,
              toolsRow,
              L.createEl("p", { className: "skill-app-note", text: locItem.business_application || item.business_application })
            ]
          })
        );
      });
    }

    if (toolsGrid) {
      L.clearEl(toolsGrid);
      (matrix.applied_tools || []).forEach(function (tool, idx) {
        const locTool = (localizedSkills && localizedSkills.tools && localizedSkills.tools[idx]) || tool;
        toolsGrid.appendChild(
          L.createEl("article", {
            className: "surface-card tool-card",
            children: [
              L.createEl("div", { className: "tool-category", text: locTool.category || tool.category }),
              L.createEl("h3", { className: "tool-name", text: locTool.name || tool.name }),
              L.createEl("p", { className: "tool-details", text: locTool.details || tool.details })
            ]
          })
        );
      });
    }
  }

  function createCertificateController(data, uiState) {
    const L = global.PortfolioLoader;
    const certs = Array.isArray(data.certificates) ? data.certificates : [];
    const filterBar = document.getElementById("cert-filter-bar");
    const certsGrid = document.getElementById("certs-grid");
    const modal = document.getElementById("cert-modal");
    const modalTitle = document.getElementById("cert-modal-title");
    const modalMeta = document.getElementById("cert-modal-meta");
    const modalImg = document.getElementById("cert-modal-img");
    const modalVerify = document.getElementById("cert-modal-verify");
    const modalClose = document.getElementById("cert-modal-close");
    const modalPrev = document.getElementById("cert-modal-prev");
    const modalNext = document.getElementById("cert-modal-next");
    const modalCounter = document.getElementById("cert-modal-counter");

    let lastFocusedTrigger = null;

    function getFilteredCerts() {
      return uiState.certCategory === "all"
        ? certs
        : certs.filter(function (c) { return c.category === uiState.certCategory; });
    }

    function syncModalContent() {
      const list = getFilteredCerts();
      if (!list.length) return;
      const idx = Math.max(0, Math.min(list.length - 1, uiState.certModalIndex || 0));
      uiState.certModalIndex = idx;
      const cert = list[idx];
      L.setText(modalTitle, cert.title);
      L.setText(modalMeta, cert.issuer + " · " + cert.year + " · " + cert.tag_label);
      L.setText(modalCounter, (idx + 1) + " / " + list.length);
      if (modalImg) {
        modalImg.setAttribute("src", cert.image);
        modalImg.setAttribute("alt", cert.title + " certificate");
      }
      if (modalVerify) {
        modalVerify.setAttribute("href", cert.verify_url);
      }
    }

    function openModal(idx, triggerEl) {
      if (!modal) return;
      lastFocusedTrigger = triggerEl || null;
      uiState.certModalIndex = idx;
      syncModalContent();
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
      if (modalClose) modalClose.focus();
    }

    function closeModal() {
      if (!modal || !modal.classList.contains("is-open")) return;
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
      if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === "function") {
        lastFocusedTrigger.focus();
      }
    }

    function stepModal(delta) {
      const list = getFilteredCerts();
      if (!list.length) return;
      uiState.certModalIndex = (uiState.certModalIndex + delta + list.length) % list.length;
      syncModalContent();
    }

    if (modalClose) modalClose.addEventListener("click", closeModal);
    if (modalPrev) modalPrev.addEventListener("click", function () { stepModal(-1); });
    if (modalNext) modalNext.addEventListener("click", function () { stepModal(1); });
    if (modal) {
      modal.addEventListener("click", function (ev) {
        if (ev.target === modal) closeModal();
      });
      document.addEventListener("keydown", function (ev) {
        if (!modal.classList.contains("is-open")) return;
        if (ev.key === "Escape") closeModal();
        else if (ev.key === "ArrowLeft") stepModal(-1);
        else if (ev.key === "ArrowRight") stepModal(1);
      });
    }

    function renderFilterButtons() {
      if (!filterBar) return;
      L.clearEl(filterBar);
      const counts = { all: certs.length };
      certs.forEach(function (c) {
        counts[c.category] = (counts[c.category] || 0) + 1;
      });
      const order = ["all", "data", "sql", "python", "excel", "finance", "other"];
      order.forEach(function (cat) {
        const count = counts[cat] || 0;
        if (cat !== "all" && count === 0) return;
        const isActive = uiState.certCategory === cat;
        const btn = L.createEl("button", {
          className: "filter-pill" + (isActive ? " is-active" : ""),
          text: t("cert.cat_" + cat) + " (" + count + ")",
          attrs: {
            type: "button",
            "aria-pressed": isActive ? "true" : "false",
            "data-category": cat
          }
        });
        btn.addEventListener("click", function () {
          uiState.certCategory = cat;
          uiState.certModalIndex = 0;
          renderFilterButtons();
          renderCertCards();
        });
        filterBar.appendChild(btn);
      });
    }

    function renderCertCards() {
      if (!certsGrid) return;
      L.clearEl(certsGrid);
      const filtered = getFilteredCerts();

      filtered.forEach(function (cert, idx) {
        const thumbBtn = L.createEl("button", {
          className: "cert-thumb-btn",
          attrs: {
            type: "button",
            "aria-label": t("common.preview") + ": " + cert.title
          },
          children: [
            L.createEl("img", {
              attrs: {
                src: cert.image,
                alt: cert.title + " (" + cert.issuer + ")",
                loading: "lazy"
              }
            })
          ]
        });
        thumbBtn.addEventListener("click", function () { openModal(idx, thumbBtn); });

        const previewBtn = L.createEl("button", {
          className: "btn btn-ghost btn-sm",
          text: t("common.preview"),
          attrs: { type: "button" }
        });
        previewBtn.addEventListener("click", function () { openModal(idx, previewBtn); });

        const verifyLink = L.createEl("a", {
          className: "btn btn-secondary btn-sm",
          attrs: {
            href: cert.verify_url,
            target: "_blank",
            rel: "noopener noreferrer"
          },
          children: [
            L.createEl("span", { text: t("common.verify_credential") }),
            L.createSvgIcon("external")
          ]
        });

        certsGrid.appendChild(
          L.createEl("article", {
            className: "surface-card cert-card",
            children: [
              thumbBtn,
              L.createEl("div", {
                className: "cert-body",
                children: [
                  L.createEl("div", {
                    className: "cert-meta-row",
                    children: [
                      L.createEl("span", { className: "cert-tag", text: cert.tag_label }),
                      L.createEl("span", { className: "cert-issuer-year", text: cert.issuer + " · " + cert.year })
                    ]
                  }),
                  L.createEl("h3", { className: "cert-title", text: cert.title }),
                  L.createEl("div", {
                    className: "cert-actions",
                    children: [previewBtn, verifyLink]
                  })
                ]
              })
            ]
          })
        );
      });
    }

    return {
      render: function () {
        renderFilterButtons();
        renderCertCards();
        if (modal && modal.classList.contains("is-open")) {
          syncModalContent();
        }
      }
    };
  }

  function renderEducationAndExperience(data) {
    const L = global.PortfolioLoader;
    const I = global.PortfolioI18n;
    const lang = getLang();
    const edu = data.education || {};
    const profileI18n = (I && typeof I.getProfileContent === "function") ? I.getProfileContent(lang) : null;
    const expI18n = (I && typeof I.getExperienceContent === "function") ? I.getExperienceContent(lang) : null;

    const eduCard = document.getElementById("education-card");
    if (eduCard) {
      L.clearEl(eduCard);
      const coursework = (profileI18n && profileI18n.coursework) || edu.coursework || [];
      const courseworkRow = L.createEl("div", { className: "tag-row edu-coursework" });
      coursework.forEach(function (cw) {
        courseworkRow.appendChild(L.createEl("span", { className: "method-pill", text: cw }));
      });
      const periodText = lang === "id"
        ? String(edu.period || "").replace("Present", "Sekarang")
        : (edu.period || "");
      const locText = lang === "id" ? "Surabaya, Jawa Timur, Indonesia" : (edu.location || "");
      const children = [
        L.createEl("span", { className: "section-kicker", text: t("idx.edu_kicker") }),
        L.createEl("h3", { className: "edu-institution", text: edu.institution }),
        L.createEl("p", { className: "edu-degree", text: (profileI18n && profileI18n.edu_degree) || edu.degree }),
        L.createEl("p", { className: "edu-period", text: periodText + " · " + locText }),
        L.createEl("p", { className: "case-card-subtitle", text: (profileI18n && profileI18n.edu_focus) || edu.focus }),
        courseworkRow
      ];
      if (edu.prior_education) {
        const priorProg = (profileI18n && profileI18n.prior_program) || edu.prior_education.program;
        children.push(
          L.createEl("div", {
            className: "edu-prior",
            text: t("idx.edu_prior") + edu.prior_education.institution + " — " + priorProg + " (" + edu.prior_education.period + ")"
          })
        );
      }
      children.forEach(function (node) {
        eduCard.appendChild(node);
      });
    }

    const expGrid = document.getElementById("experience-grid");
    if (expGrid) {
      L.clearEl(expGrid);
      (data.experience || []).forEach(function (item, idx) {
        const locItem = (expI18n && expI18n[idx]) || item;
        const list = L.createEl("ul", { className: "exp-highlights" });
        (locItem.highlights || item.highlights || []).forEach(function (h) {
          list.appendChild(L.createEl("li", { text: h }));
        });
        expGrid.appendChild(
          L.createEl("article", {
            className: "surface-card exp-card",
            children: [
              L.createEl("h3", { className: "exp-role", text: locItem.role || item.role }),
              L.createEl("p", { className: "exp-org", text: item.organization }),
              L.createEl("p", { className: "exp-period", text: locItem.period || item.period }),
              list
            ]
          })
        );
      });
    }
  }

  function formatContactHandle(rawUrl) {
    if (!rawUrl) return "";
    try {
      const parsed = new URL(rawUrl);
      const host = parsed.hostname.replace(/^www\./, "");
      const pathname = parsed.pathname.replace(/\/+$/, "");
      return host + pathname;
    } catch (_err) {
      return String(rawUrl).replace(/^https?:\/\/(www\.)?/, "").replace(/\/+$/, "");
    }
  }

  function renderContactAndFooter(data) {
    const L = global.PortfolioLoader;
    const profile = data.profile || {};
    const contacts = profile.contacts || {};
    const grid = document.getElementById("contact-grid");

    if (grid) {
      L.clearEl(grid);
      const items = [
        {
          label: "Email",
          value: contacts.email,
          href: contacts.email ? "mailto:" + contacts.email : "",
          external: false
        },
        {
          label: "LinkedIn",
          value: formatContactHandle(contacts.linkedin),
          href: contacts.linkedin,
          external: true
        },
        {
          label: "GitHub",
          value: formatContactHandle(contacts.github),
          href: contacts.github,
          external: true
        },
        {
          label: "Kaggle",
          value: formatContactHandle(contacts.kaggle),
          href: contacts.kaggle,
          external: true
        },
        {
          label: t("contact.cv_label"),
          value: t("contact.cv_value"),
          href: profile.cv_url,
          external: false,
          download: true
        }
      ];
      items.forEach(function (item) {
        if (!item.href || !item.value) return;
        const attrs = { href: item.href };
        if (item.external) {
          attrs.target = "_blank";
          attrs.rel = "noopener noreferrer";
        }
        if (item.download) {
          attrs.download = "";
        }
        grid.appendChild(
          L.createEl("a", {
            className: "surface-card contact-card",
            attrs: attrs,
            children: [
              L.createEl("span", { className: "contact-label", text: item.label }),
              L.createEl("span", { className: "contact-value", text: item.value })
            ]
          })
        );
      });
    }

    const genEl = document.getElementById("footer-generated-at");
    if (genEl && data.generated_at) {
      L.setText(genEl, t("footer.generated") + data.generated_at);
    }

    const creativeLink = document.getElementById("footer-creative-link");
    if (creativeLink && profile.creative_portfolio_url) {
      creativeLink.setAttribute("href", profile.creative_portfolio_url);
    }
  }

  function showLoadError(err) {
    const L = global.PortfolioLoader;
    const main = document.getElementById("main-content");
    if (!main || !L) return;
    L.clearEl(main);
    main.appendChild(
      L.createEl("section", {
        className: "container",
        children: [
          L.createEl("div", {
            className: "surface-card empty-state-card",
            children: [
              L.createEl("h1", { className: "section-title", text: t("idx.load_error_title") }),
              L.createEl("p", {
                className: "section-subtitle",
                text: err && err.message ? err.message : "Ensure data/portfolio_data.js or data/portfolio_data.json is accessible."
              })
            ]
          })
        ]
      })
    );
  }

  function bootstrap() {
    const L = global.PortfolioLoader;
    const I = global.PortfolioI18n;
    if (!L) return;

    L.initMobileMenu(
      document.getElementById("nav-menu-toggle"),
      document.getElementById("nav-links")
    );

    const uiState = {
      caseFilter: "all",
      certCategory: "all",
      certModalIndex: 0
    };
    let loadedData = null;
    let certCtrl = null;

    function renderAll() {
      applyStaticTranslations();
      if (L.updateThemeButton) {
        L.updateThemeButton(document.getElementById("theme-toggle"), L.getActiveTheme());
      }
      if (!loadedData) return;
      renderHero(loadedData);
      renderCaseSection(loadedData, uiState);
      renderAllMiniCharts(loadedData, uiState);
      renderWorkflow();
      renderSkills(loadedData);
      if (certCtrl) certCtrl.render();
      renderEducationAndExperience(loadedData);
      renderContactAndFooter(loadedData);
    }

    L.initThemeToggle(document.getElementById("theme-toggle"), function () {
      if (loadedData) {
        renderAllMiniCharts(loadedData, uiState);
      }
    });

    if (I && typeof I.initLangToggle === "function") {
      I.initLangToggle(document.getElementById("lang-toggle"), function () {
        renderAll();
      });
    }

    L.loadPortfolioData()
      .then(function (data) {
        loadedData = data;
        certCtrl = createCertificateController(data, uiState);
        renderAll();
      })
      .catch(showLoadError);
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bootstrap);
    } else {
      bootstrap();
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
