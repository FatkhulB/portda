/* Main portfolio controller for index.html (Calm Editorial White & Cobalt + EN/ID i18n). */

(function (global) {
  "use strict";

  const INDEX_STRINGS = {
    en: {
      "idx.page_title": "Fatkhul Barri — Data Analyst Portfolio",
      "nav.brand": "Fatkhul Barri",
      "nav.cases": "Projects",
      "nav.workflow": "Approach",
      "nav.skills": "Skills",
      "nav.credentials": "Certificates",
      "nav.experience": "Background",
      "nav.contact": "Contact",
      "nav.download_cv_pdf": "Download CV (PDF)",
      "hero.cta_cases": "View Projects",
      "hero.cta_cv": "Download CV (PDF)",
      "hero.chip_cases_val": "{n} Projects",
      "hero.chip_cases_lbl": "{kpis} computed metrics · SQL & Python",
      "hero.chip_certs_val": "{n} Certificates",
      "hero.chip_certs_lbl": "Dicoding & DQLab · Public links",
      "hero.chip_prov_lbl": "Data source labeled on every project",
      "hero.chip_tools_val": "{n} Core Tool Groups",
      "hero.chip_tools_lbl": "SQL · Python · Spreadsheets · Charts",
      "hero.prov_live": "{n} Real IDX",
      "hero.prov_cached": "{n} Saved IDX",
      "hero.prov_synth": "{n} Synthetic",
      "idx.cases_title": "Selected Projects",
      "idx.cases_subtitle": "Four data analysis projects built with SQLite, Python, and applied statistics. Each includes plain-language business storytelling, an interactive BI dashboard, SQL code, and clear notes on where the data comes from.",
      "idx.filter_all": "All",
      "idx.filter_ecommerce": "E-Commerce",
      "idx.filter_experimentation": "A/B Testing",
      "idx.filter_credit": "Credit Risk",
      "idx.filter_finance": "IDX Stocks",
      "idx.comp_title": "Quick Project Comparison",
      "idx.comp_hint": "Compare topic, methods, main result, and data source at a glance",
      "idx.comp_col_case": "Project",
      "idx.comp_col_domain": "Topic",
      "idx.comp_col_math": "Main Methods",
      "idx.comp_col_kpi": "Key Result",
      "idx.comp_col_source": "Data Source",
      "idx.workflow_title": "How I Work",
      "idx.workflow_subtitle": "The four steps I follow on every dataset, from clarifying the question to explaining the trade-offs.",
      "idx.skills_title": "Skills & Tools",
      "idx.skills_subtitle": "How my Mathematics coursework at ITS connects to the SQL, Python, and reporting tools I use day to day.",
      "idx.skills_math_col": "Mathematics & Methods",
      "idx.skills_tools_col": "Tools & Software",
      "idx.certs_title": "Certificates",
      "idx.certs_subtitle": "Completed courses and bootcamps in SQL, Python, Excel, data science, and finance, each with an official verification link.",
      "cert.cat_all": "All",
      "cert.cat_data": "Data Science",
      "cert.cat_sql": "SQL",
      "cert.cat_python": "Python",
      "cert.cat_excel": "Excel",
      "cert.cat_finance": "Finance",
      "cert.cat_other": "Soft Skills",
      "cert.prev": "Prev",
      "cert.next": "Next",
      "cert.esc_hint": "←/→ or Esc",
      "idx.exp_title": "Education & Campus Activities",
      "idx.exp_subtitle": "Academic background in Mathematics at ITS alongside campus IT, event, and media roles.",
      "idx.edu_kicker": "Education",
      "idx.edu_prior": "High School: ",
      "idx.contact_title": "Contact",
      "idx.contact_subtitle": "Feel free to reach out for Data Analyst / BI internships, project discussions, or to browse my code repositories.",
      "contact.cv_label": "CV",
      "contact.cv_value": "Download PDF",
      "footer.brand": "Fatkhul Barri · Data Analyst Portfolio",
      "footer.generated": "Updated: ",
      "footer.creative_mode": "Creative Portfolio (Persona 3 Style) →",
      "idx.load_error_title": "Could not load portfolio data"
    },
    id: {
      "idx.page_title": "Fatkhul Barri — Portofolio Data Analyst",
      "nav.brand": "Fatkhul Barri",
      "nav.cases": "Proyek",
      "nav.workflow": "Cara Kerja",
      "nav.skills": "Keahlian",
      "nav.credentials": "Sertifikat",
      "nav.experience": "Pendidikan",
      "nav.contact": "Kontak",
      "nav.download_cv_pdf": "Unduh CV (PDF)",
      "hero.cta_cases": "Lihat Proyek",
      "hero.cta_cv": "Unduh CV (PDF)",
      "hero.chip_cases_val": "{n} Proyek",
      "hero.chip_cases_lbl": "{kpis} angka hasil hitung · SQL & Python",
      "hero.chip_certs_val": "{n} Sertifikat",
      "hero.chip_certs_lbl": "Dicoding & DQLab · Link verifikasi resmi",
      "hero.chip_prov_lbl": "Sumber data ditulis terbuka di tiap proyek",
      "hero.chip_tools_val": "{n} Kelompok Alat",
      "hero.chip_tools_lbl": "SQL · Python · Spreadsheet · Grafik",
      "hero.prov_live": "{n} Data IDX Asli",
      "hero.prov_cached": "{n} Data IDX Tersimpan",
      "hero.prov_synth": "{n} Data Sintetis",
      "idx.cases_title": "Proyek Analisis Data",
      "idx.cases_subtitle": "Empat proyek analisis data yang saya kerjakan dengan SQLite, Python, dan statistika terapan. Tiap proyek dilengkapi alur cerita bisnis yang mudah dipahami, dashboard BI interaktif, kode SQL, dan keterangan jujur soal asal datanya.",
      "idx.filter_all": "Semua",
      "idx.filter_ecommerce": "E-Commerce",
      "idx.filter_experimentation": "A/B Testing",
      "idx.filter_credit": "Risiko Kredit",
      "idx.filter_finance": "Saham IDX",
      "idx.comp_title": "Ringkasan Perbandingan Proyek",
      "idx.comp_hint": "Lihat topik, metode utama, hasil kunci, dan asal data secara sekilas",
      "idx.comp_col_case": "Proyek",
      "idx.comp_col_domain": "Topik",
      "idx.comp_col_math": "Metode Utama",
      "idx.comp_col_kpi": "Hasil Utama",
      "idx.comp_col_source": "Asal Data",
      "idx.workflow_title": "Cara Kerja",
      "idx.workflow_subtitle": "Empat tahap yang biasa saya pakai saat mengolah data, mulai dari merumuskan masalah sampai menyusun saran aksi.",
      "idx.skills_title": "Keahlian & Alat",
      "idx.skills_subtitle": "Materi Matematika yang saya pelajari di ITS dan alat SQL, Python, serta pelaporan yang saya gunakan sehari-hari.",
      "idx.skills_math_col": "Matematika & Metode",
      "idx.skills_tools_col": "Alat & Software",
      "idx.certs_title": "Sertifikat",
      "idx.certs_subtitle": "Pelatihan dan bootcamp SQL, Python, Excel, data science, serta literasi keuangan lengkap dengan tautan verifikasi resminya.",
      "cert.cat_all": "Semua",
      "cert.cat_data": "Data Science",
      "cert.cat_sql": "SQL",
      "cert.cat_python": "Python",
      "cert.cat_excel": "Excel",
      "cert.cat_finance": "Keuangan",
      "cert.cat_other": "Soft Skills",
      "cert.prev": "Sebelumnya",
      "cert.next": "Berikutnya",
      "cert.esc_hint": "←/→ atau Esc",
      "idx.exp_title": "Pendidikan & Aktivitas Kampus",
      "idx.exp_subtitle": "Latar belakang perkuliahan Matematika di ITS dan pengalaman kepanitiaan di bidang IT, acara, serta media.",
      "idx.edu_kicker": "Pendidikan",
      "idx.edu_prior": "SMA: ",
      "idx.contact_title": "Kontak",
      "idx.contact_subtitle": "Silakan hubungi saya untuk kesempatan magang Data Analyst / BI, diskusi proyek, atau melihat kode saya di GitHub dan Kaggle.",
      "contact.cv_label": "CV",
      "contact.cv_value": "Unduh PDF",
      "footer.brand": "Fatkhul Barri · Portofolio Data Analyst",
      "footer.generated": "Diperbarui: ",
      "footer.creative_mode": "Portofolio Kreatif (Gaya Persona 3) →",
      "idx.load_error_title": "Data portofolio gagal dimuat"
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
      avatar.setAttribute("alt", (profile.name || "Fatkhul Barri") + " portrait");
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
    const provenanceSummary = provenanceParts.join(" + ") || "Verified";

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
            L.createEl("span", { className: "workflow-step-num", text: step.index }),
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
      card_hook: (content && content.card_hook) || null,
      dashboard_badge: (content && content.dashboard_badge) || null,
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
        const detailHref = withLang("case-study.html?id=" + encodeURIComponent(cs.slug));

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

        const ctaLink = L.createEl("a", {
          className: "case-read-link",
          attrs: { href: detailHref },
          children: [
            L.createEl("span", { text: t("common.open_dashboard_case") }),
            L.createSvgIcon("arrow-right")
          ]
        });

        const dashboardBadgeEl = loc.dashboard_badge
          ? L.createEl("span", {
              className: "case-dashboard-tag",
              children: [
                L.createSvgIcon("sliders"),
                L.createEl("span", { text: loc.dashboard_badge })
              ]
            })
          : null;

        const copyCol = L.createEl("div", {
          className: "case-card-copy",
          children: [
            L.createEl("div", {
              className: "case-card-top",
              children: [
                L.createEl("div", {
                  className: "case-num-domain",
                  children: [
                    L.createEl("span", { className: "case-number", text: cs.number }),
                    L.createEl("span", { text: "·" }),
                    L.createEl("span", { className: "case-domain", text: loc.domain })
                  ]
                }),
                L.createEl("span", {
                  className: "provenance-badge " + prov.toneClass,
                  text: prov.badgeText
                })
              ]
            }),
            L.createEl("h3", {
              className: "case-card-title",
              children: [L.createEl("a", { attrs: { href: detailHref }, text: loc.title })]
            }),
            L.createEl("p", {
              className: loc.card_hook ? "case-card-hook" : "case-card-subtitle",
              text: loc.card_hook || loc.subtitle
            }),
            dashboardBadgeEl,
            L.createEl("div", {
              className: "case-methods-line",
              text: (cs.math_methods || []).slice(0, 3).map(function (m) {
                return (global.PortfolioI18n && global.PortfolioI18n.localizeMethodLabel)
                  ? global.PortfolioI18n.localizeMethodLabel(m, getLang())
                  : m;
              }).join(" · ")
            }),
            kpisRow,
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

        grid.appendChild(
          L.createEl("article", {
            className: "case-card",
            children: [copyCol, chartBox]
          })
        );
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
                text: (cs.math_methods || []).slice(0, 3).map(function (m) {
                  return (global.PortfolioI18n && global.PortfolioI18n.localizeMethodLabel)
                    ? global.PortfolioI18n.localizeMethodLabel(m, getLang())
                    : m;
                }).join(" · ")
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
        foundationsGrid.appendChild(
          L.createEl("article", {
            className: "skill-card",
            children: [
              L.createEl("h4", { className: "skill-card-title", text: locItem.foundation || item.foundation }),
              conceptList,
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
            className: "tool-card",
            children: [
              L.createEl("div", { className: "tool-category", text: locTool.category || tool.category }),
              L.createEl("h4", { className: "tool-name", text: locTool.name || tool.name }),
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
                      L.createEl("span", {
                        className: "cert-tag",
                        text: (global.PortfolioI18n && global.PortfolioI18n.localizeCertTag)
                          ? global.PortfolioI18n.localizeCertTag(cert.tag_label, getLang())
                          : cert.tag_label
                      }),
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
            className: "exp-card",
            children: [
              L.createEl("div", {
                className: "exp-head-row",
                children: [
                  L.createEl("h3", { className: "exp-role", text: locItem.role || item.role }),
                  L.createEl("span", { className: "exp-period", text: locItem.period || item.period })
                ]
              }),
              L.createEl("p", { className: "exp-org", text: item.organization }),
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
            className: "contact-card",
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
      L.setText(genEl, t("footer.generated") + String(data.generated_at).slice(0, 10));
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
