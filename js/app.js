/* Main portfolio controller for index.html. */

(function (global) {
  "use strict";

  const CATEGORY_LABELS = {
    all: "All",
    data: "Data Science",
    sql: "SQL",
    python: "Python",
    excel: "Excel",
    finance: "Finance",
    other: "Soft Skills"
  };

  function renderHero(data) {
    const L = global.PortfolioLoader;
    const profile = data.profile || {};
    const cases = Array.isArray(data.case_studies) ? data.case_studies : [];
    const certs = Array.isArray(data.certificates) ? data.certificates : [];
    const tools = (data.skills_matrix && Array.isArray(data.skills_matrix.applied_tools))
      ? data.skills_matrix.applied_tools
      : [];

    L.setText(document.getElementById("hero-name"), profile.name);
    L.setText(document.getElementById("hero-title"), profile.title);
    L.setText(document.getElementById("hero-bio"), profile.bio_summary);
    L.setText(document.getElementById("hero-portrait-name"), profile.name);
    L.setText(document.getElementById("hero-location"), profile.location);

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
    if (liveIdxCount > 0) provenanceParts.push(liveIdxCount + " Live IDX");
    if (cachedIdxCount > 0) provenanceParts.push(cachedIdxCount + " Cached IDX");
    if (syntheticCount > 0) provenanceParts.push(syntheticCount + " Calibrated");
    const provenanceSummary = provenanceParts.join(" + ") || "Verified Provenance";

    const chips = [
      {
        value: cases.length + " Reproducible Case Studies",
        label: totalKpis + " audited KPIs · SQLite & Python"
      },
      {
        value: certs.length + " Verified Credentials",
        label: "Dicoding & DQLab · Public verify URLs"
      },
      {
        value: provenanceSummary,
        label: "Transparent data provenance per case"
      },
      {
        value: tools.length + " Analytical Stacks",
        label: "SQL · Python · Statistical Modeling · BI"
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

  function renderCaseCards(data) {
    const L = global.PortfolioLoader;
    const grid = document.getElementById("cases-grid");
    if (!grid) return;
    L.clearEl(grid);

    const cases = Array.isArray(data.case_studies) ? data.case_studies : [];
    cases.forEach(function (cs) {
      const prov = L.getProvenanceInfo(cs);
      const methodsRow = L.createEl("div", { className: "tag-row" });
      (cs.math_methods || []).slice(0, 4).forEach(function (method) {
        methodsRow.appendChild(L.createEl("span", { className: "method-pill", text: method }));
      });

      const kpisRow = L.createEl("div", { className: "case-card-kpis" });
      (cs.kpis || []).slice(0, 2).forEach(function (kpi) {
        kpisRow.appendChild(
          L.createEl("div", {
            className: "mini-kpi",
            children: [
              L.createEl("div", { className: "mini-kpi-label", text: kpi.label }),
              L.createEl("div", { className: "mini-kpi-value kpi-value", text: kpi.value }),
              L.createEl("div", { className: "mini-kpi-delta mono-num", text: kpi.delta })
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
              "aria-label": cs.title + " quantitative chart preview"
            }
          })
        ]
      });

      const detailHref = "case-study.html?id=" + encodeURIComponent(cs.slug);
      const ctaLink = L.createEl("a", {
        className: "btn btn-primary btn-sm",
        attrs: { href: detailHref },
        children: [
          L.createEl("span", { text: "Read Full Case Study" }),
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
                  L.createEl("span", { className: "case-domain", text: cs.domain })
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
              L.createEl("h3", { className: "case-card-title", text: cs.title }),
              L.createEl("p", { className: "case-card-subtitle", text: cs.subtitle })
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

  function renderAllMiniCharts(data) {
    const C = global.PortfolioCharts;
    if (!C) return;
    C.destroyAllCharts();
    (data.case_studies || []).forEach(function (cs) {
      C.renderMiniCaseChart("mini-chart-" + cs.id, cs);
    });
  }

  function renderSkills(data) {
    const L = global.PortfolioLoader;
    const matrix = data.skills_matrix || {};
    const foundationsGrid = document.getElementById("skills-foundations-grid");
    const toolsGrid = document.getElementById("skills-tools-grid");

    if (foundationsGrid) {
      L.clearEl(foundationsGrid);
      (matrix.mathematical_foundations || []).forEach(function (item) {
        const conceptList = L.createEl("ul", { className: "skill-concepts" });
        (item.concepts || []).forEach(function (c) {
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
              L.createEl("h3", { className: "skill-card-title", text: item.foundation }),
              conceptList,
              toolsRow,
              L.createEl("p", { className: "skill-app-note", text: item.business_application })
            ]
          })
        );
      });
    }

    if (toolsGrid) {
      L.clearEl(toolsGrid);
      (matrix.applied_tools || []).forEach(function (tool) {
        toolsGrid.appendChild(
          L.createEl("article", {
            className: "surface-card tool-card",
            children: [
              L.createEl("div", { className: "tool-category", text: tool.category }),
              L.createEl("h3", { className: "tool-name", text: tool.name }),
              L.createEl("p", { className: "tool-details", text: tool.details })
            ]
          })
        );
      });
    }
  }

  function initCertificateSection(data) {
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

    let activeCategory = "all";
    let lastFocusedTrigger = null;

    function openModal(cert, triggerEl) {
      if (!modal) return;
      lastFocusedTrigger = triggerEl || null;
      L.setText(modalTitle, cert.title);
      L.setText(modalMeta, cert.issuer + " · " + cert.year + " · " + cert.tag_label);
      if (modalImg) {
        modalImg.setAttribute("src", cert.image);
        modalImg.setAttribute("alt", cert.title + " certificate");
      }
      if (modalVerify) {
        modalVerify.setAttribute("href", cert.verify_url);
      }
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

    if (modalClose) {
      modalClose.addEventListener("click", closeModal);
    }
    if (modal) {
      modal.addEventListener("click", function (ev) {
        if (ev.target === modal) closeModal();
      });
      document.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape" && modal.classList.contains("is-open")) {
          closeModal();
        }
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
        const isActive = activeCategory === cat;
        const btn = L.createEl("button", {
          className: "filter-pill" + (isActive ? " is-active" : ""),
          text: (CATEGORY_LABELS[cat] || cat) + " (" + count + ")",
          attrs: {
            type: "button",
            "aria-pressed": isActive ? "true" : "false",
            "data-category": cat
          }
        });
        btn.addEventListener("click", function () {
          activeCategory = cat;
          renderFilterButtons();
          renderCertCards();
        });
        filterBar.appendChild(btn);
      });
    }

    function renderCertCards() {
      if (!certsGrid) return;
      L.clearEl(certsGrid);
      const filtered = activeCategory === "all"
        ? certs
        : certs.filter(function (c) { return c.category === activeCategory; });

      filtered.forEach(function (cert) {
        const thumbBtn = L.createEl("button", {
          className: "cert-thumb-btn",
          attrs: {
            type: "button",
            "aria-label": "Preview certificate: " + cert.title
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
        thumbBtn.addEventListener("click", function () {
          openModal(cert, thumbBtn);
        });

        const previewBtn = L.createEl("button", {
          className: "btn btn-ghost btn-sm",
          text: "Preview",
          attrs: { type: "button" }
        });
        previewBtn.addEventListener("click", function () {
          openModal(cert, previewBtn);
        });

        const verifyLink = L.createEl("a", {
          className: "btn btn-secondary btn-sm",
          attrs: {
            href: cert.verify_url,
            target: "_blank",
            rel: "noopener noreferrer"
          },
          children: [
            L.createEl("span", { text: "Verify Credential" }),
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

    renderFilterButtons();
    renderCertCards();
  }

  function renderEducationAndExperience(data) {
    const L = global.PortfolioLoader;
    const edu = data.education || {};
    const eduCard = document.getElementById("education-card");
    if (eduCard) {
      L.clearEl(eduCard);
      const courseworkRow = L.createEl("div", { className: "tag-row edu-coursework" });
      (edu.coursework || []).forEach(function (cw) {
        courseworkRow.appendChild(L.createEl("span", { className: "method-pill", text: cw }));
      });
      const children = [
        L.createEl("span", { className: "section-kicker", text: "Academic Foundation" }),
        L.createEl("h3", { className: "edu-institution", text: edu.institution }),
        L.createEl("p", { className: "edu-degree", text: edu.degree }),
        L.createEl("p", { className: "edu-period", text: (edu.period || "") + " · " + (edu.location || "") }),
        L.createEl("p", { className: "case-card-subtitle", text: edu.focus }),
        courseworkRow
      ];
      if (edu.prior_education) {
        children.push(
          L.createEl("div", {
            className: "edu-prior",
            text: "Prior Education: " + edu.prior_education.institution + " — " + edu.prior_education.program + " (" + edu.prior_education.period + ")"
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
      (data.experience || []).forEach(function (item) {
        const list = L.createEl("ul", { className: "exp-highlights" });
        (item.highlights || []).forEach(function (h) {
          list.appendChild(L.createEl("li", { text: h }));
        });
        expGrid.appendChild(
          L.createEl("article", {
            className: "surface-card exp-card",
            children: [
              L.createEl("h3", { className: "exp-role", text: item.role }),
              L.createEl("p", { className: "exp-org", text: item.organization }),
              L.createEl("p", { className: "exp-period", text: item.period }),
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
          label: "Curriculum Vitae",
          value: "Download PDF CV",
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
      L.setText(genEl, "Pipeline Bundle Verified: " + data.generated_at);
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
              L.createEl("h1", { className: "section-title", text: "Unable to load portfolio data" }),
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
    if (!L) return;

    L.initMobileMenu(
      document.getElementById("nav-menu-toggle"),
      document.getElementById("nav-links")
    );

    let loadedData = null;
    L.initThemeToggle(document.getElementById("theme-toggle"), function () {
      if (loadedData) {
        renderAllMiniCharts(loadedData);
      }
    });

    L.loadPortfolioData()
      .then(function (data) {
        loadedData = data;
        renderHero(data);
        renderCaseCards(data);
        renderAllMiniCharts(data);
        renderSkills(data);
        initCertificateSection(data);
        renderEducationAndExperience(data);
        renderContactAndFooter(data);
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
