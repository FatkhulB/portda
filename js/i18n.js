/* Shared EN/ID internationalization engine: language state, locale formatters, KPI text localizer, and static copy. */

(function (global) {
  "use strict";

  const LANGS = Object.freeze(["en", "id"]);
  const LANG_STORAGE_KEY = "da_lang";
  const DEFAULT_LANG = "en";

  const DASH = "\u2014";
  const DOT = "\u00b7";

  /* ------------------------------------------------------------------------ */
  /* Language state                                                           */
  /* ------------------------------------------------------------------------ */

  /**
   * Normalize any input to a supported language code.
   * @param {*} lang
   * @returns {"en"|"id"}
   */
  function normalizeLang(lang) {
    return lang === "id" ? "id" : "en";
  }

  /**
   * Read the `lang` value from a query string such as "?id=slug&lang=id".
   * @param {string} search
   * @returns {"en"|"id"|null}
   */
  function readLangFromSearch(search) {
    if (typeof search !== "string" || search.length === 0) return null;
    const match = /[?&]lang=(en|id)(?:&|#|$)/i.exec(search);
    return match ? match[1].toLowerCase() : null;
  }

  function readStoredLang() {
    try {
      const stored = global.localStorage && global.localStorage.getItem(LANG_STORAGE_KEY);
      if (stored === "en" || stored === "id") return stored;
    } catch (_err) {
      // Ignore storage access restriction under locked-down privacy modes.
    }
    return null;
  }

  function persistLang(lang) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(LANG_STORAGE_KEY, lang);
      }
    } catch (_err) {
      // Ignore storage errors safely.
    }
  }

  /**
   * Resolve the active UI language: ?lang= query param > localStorage "da_lang" > "en".
   * A valid query param is persisted so subsequent navigation keeps the choice.
   * @returns {"en"|"id"}
   */
  function getActiveLang() {
    const search = global.location && typeof global.location.search === "string" ? global.location.search : "";
    const fromQuery = readLangFromSearch(search);
    if (fromQuery) {
      persistLang(fromQuery);
      return fromQuery;
    }
    return readStoredLang() || DEFAULT_LANG;
  }

  /**
   * Apply a language to <html lang>/<html data-lang> (when a document exists) and persist it.
   * @param {string} lang
   * @returns {"en"|"id"}
   */
  function applyLang(lang) {
    const normalized = normalizeLang(lang);
    if (typeof document !== "undefined" && document.documentElement) {
      document.documentElement.lang = normalized;
      document.documentElement.dataset.lang = normalized;
    }
    persistLang(normalized);
    return normalized;
  }

  /* ------------------------------------------------------------------------ */
  /* UI strings                                                               */
  /* ------------------------------------------------------------------------ */

  const STRINGS = {
    en: {
      "common.dark": "Dark",
      "common.light": "Light",
      "common.theme_to_dark": "Switch to dark mode",
      "common.theme_to_light": "Switch to light mode",
      "common.download_cv": "Download CV",
      "common.menu": "Menu",
      "common.close": "Close",
      "common.copy_sql": "Copy SQL",
      "common.copied": "Copied!",
      "common.copy_unavailable": "Copy unavailable " + DASH + " select the text manually",
      "common.verify_credential": "Verify credential",
      "common.preview": "Preview",
      "common.read_case": "Read case study",
      "common.back_overview": "Back to overview",
      "common.prev_case": "Previous case",
      "common.next_case": "Next case",
      "common.skip_to_content": "Skip to content",
      "lang.toggle_to_id": "Switch language to Bahasa Indonesia",
      "lang.toggle_to_en": "Switch language to English"
    },
    id: {
      "common.dark": "Gelap",
      "common.light": "Terang",
      "common.theme_to_dark": "Ganti ke mode gelap",
      "common.theme_to_light": "Ganti ke mode terang",
      "common.download_cv": "Unduh CV",
      "common.menu": "Menu",
      "common.close": "Tutup",
      "common.copy_sql": "Salin SQL",
      "common.copied": "Tersalin!",
      "common.copy_unavailable": "Salin tidak tersedia " + DASH + " pilih teks secara manual",
      "common.verify_credential": "Verifikasi kredensial",
      "common.preview": "Pratinjau",
      "common.read_case": "Baca studi kasus",
      "common.back_overview": "Kembali ke ringkasan",
      "common.prev_case": "Kasus sebelumnya",
      "common.next_case": "Kasus berikutnya",
      "common.skip_to_content": "Lewati ke konten",
      "lang.toggle_to_id": "Ganti bahasa ke Bahasa Indonesia",
      "lang.toggle_to_en": "Ganti bahasa ke English"
    }
  };

  /**
   * Merge flat dotted-key UI strings into the registry ({en:{key:str}, id:{key:str}}).
   * @param {{en?: Object<string,string>, id?: Object<string,string>}} bundle
   */
  function registerStrings(bundle) {
    if (!bundle || typeof bundle !== "object") return;
    LANGS.forEach(function (lang) {
      const entries = bundle[lang];
      if (!entries || typeof entries !== "object") return;
      Object.keys(entries).forEach(function (key) {
        if (typeof entries[key] === "string") {
          STRINGS[lang][key] = entries[key];
        }
      });
    });
  }

  /**
   * Translate a UI string key with fallbacks (lang -> en -> key) and {name} variable replacement.
   * @param {string} key
   * @param {string} [lang]
   * @param {Object<string,*>} [vars]
   * @returns {string}
   */
  function t(key, lang, vars) {
    const active = lang ? normalizeLang(lang) : getActiveLang();
    let out = STRINGS[active][key];
    if (typeof out !== "string") out = STRINGS.en[key];
    if (typeof out !== "string") out = String(key);
    if (vars && typeof vars === "object") {
      out = out.replace(/\{(\w+)\}/g, function (whole, name) {
        return Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : whole;
      });
    }
    return out;
  }

  /* ------------------------------------------------------------------------ */
  /* Language toggle                                                          */
  /* ------------------------------------------------------------------------ */

  /**
   * Pure description of the toggle UI for a given current language (DOM-free, unit-testable).
   * @param {string} lang Current language.
   * @returns {{lang: string, next: string, pressed: boolean, label: string, active: boolean[]}}
   */
  function getLangToggleState(lang) {
    const current = normalizeLang(lang);
    const next = current === "id" ? "en" : "id";
    return {
      lang: current,
      next: next,
      pressed: current === "id",
      label: t(next === "id" ? "lang.toggle_to_id" : "lang.toggle_to_en", current),
      active: [current === "en", current === "id"]
    };
  }

  function syncLangToggle(buttonEl, segments, lang) {
    const state = getLangToggleState(lang);
    buttonEl.setAttribute("aria-pressed", state.pressed ? "true" : "false");
    buttonEl.setAttribute("aria-label", state.label);
    buttonEl.setAttribute("title", state.label);
    segments.forEach(function (seg, idx) {
      seg.className = state.active[idx] ? "lang-seg is-active" : "lang-seg";
    });
  }

  /**
   * Render and wire the EN/ID segmented toggle into a button.
   * @param {HTMLElement|null} buttonEl
   * @param {function("en"|"id"): void} [onChange]
   * @returns {"en"|"id"} Current language.
   */
  function initLangToggle(buttonEl, onChange) {
    let current = applyLang(getActiveLang());
    if (!buttonEl) return current;

    const doc = buttonEl.ownerDocument || (typeof document !== "undefined" ? document : null);
    const segments = [];
    if (doc && typeof doc.createElement === "function") {
      while (buttonEl.firstChild) {
        buttonEl.removeChild(buttonEl.firstChild);
      }
      ["EN", "ID"].forEach(function (label) {
        const seg = doc.createElement("span");
        seg.className = "lang-seg";
        seg.textContent = label;
        buttonEl.appendChild(seg);
        segments.push(seg);
      });
    }
    syncLangToggle(buttonEl, segments, current);

    buttonEl.addEventListener("click", function () {
      current = applyLang(getLangToggleState(current).next);
      syncLangToggle(buttonEl, segments, current);
      if (typeof onChange === "function") {
        onChange(current);
      }
    });
    return current;
  }

  /**
   * Add or update `lang=` on a relative href, preserving other query params and the #hash.
   * Absolute URLs (any scheme), protocol-relative URLs, and #-only anchors are returned unchanged.
   * @param {string} href
   * @param {string} [lang]
   * @returns {string}
   */
  function withLangParam(href, lang) {
    if (typeof href !== "string" || href.length === 0) return href;
    if (href.charAt(0) === "#" || href.indexOf("//") === 0 || /^[a-z][a-z0-9+.-]*:/i.test(href)) {
      return href;
    }
    const code = lang ? normalizeLang(lang) : getActiveLang();
    let hash = "";
    let rest = href;
    const hashIdx = rest.indexOf("#");
    if (hashIdx >= 0) {
      hash = rest.slice(hashIdx);
      rest = rest.slice(0, hashIdx);
    }
    let query = "";
    const queryIdx = rest.indexOf("?");
    if (queryIdx >= 0) {
      query = rest.slice(queryIdx + 1);
      rest = rest.slice(0, queryIdx);
    }
    const pairs = query
      .split("&")
      .filter(function (pair) {
        return pair.length > 0 && pair.split("=")[0] !== "lang";
      });
    pairs.push("lang=" + code);
    return rest + "?" + pairs.join("&") + hash;
  }

  /* ------------------------------------------------------------------------ */
  /* Formatters                                                               */
  /* ------------------------------------------------------------------------ */

  function separators(lang) {
    return normalizeLang(lang) === "id" ? { group: ".", decimal: "," } : { group: ",", decimal: "." };
  }

  function resolveLang(lang) {
    return lang ? normalizeLang(lang) : getActiveLang();
  }

  /**
   * Format a number with locale grouping/decimals (en: 1,234.5 | id: 1.234,5).
   * @param {number} value
   * @param {number} [decimals=0]
   * @param {string} [lang]
   * @returns {string}
   */
  function formatNumber(value, decimals, lang) {
    const num = Number(value);
    if (!Number.isFinite(num)) return DASH;
    const d = typeof decimals === "number" && decimals >= 0 ? Math.floor(decimals) : 0;
    const sep = separators(resolveLang(lang));
    const fixed = Math.abs(num).toFixed(d);
    const parts = fixed.split(".");
    const intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, sep.group);
    const body = parts.length > 1 ? intPart + sep.decimal + parts[1] : intPart;
    const isZero = /^[0.]*$/.test(fixed);
    return (num < 0 && !isZero ? "-" : "") + body;
  }

  /**
   * Format IDR amounts in compact tiers.
   * en: "Rp 3.65B" / "Rp 2.21M" / "Rp 1,234" | id: "Rp 3,65 M" / "Rp 2,21 Jt" / "Rp 1.234".
   * @param {number} value
   * @param {string} [lang]
   * @returns {string}
   */
  function formatIdrCompact(value, lang) {
    const num = Number(value);
    if (!Number.isFinite(num)) return DASH;
    const code = resolveLang(lang);
    const isId = code === "id";
    const sign = num < 0 ? "-" : "";
    const abs = Math.abs(num);
    if (abs >= 1e9) {
      return sign + "Rp " + formatNumber(abs / 1e9, 2, code) + (isId ? " M" : "B");
    }
    if (abs >= 1e6) {
      return sign + "Rp " + formatNumber(abs / 1e6, 2, code) + (isId ? " Jt" : "M");
    }
    return sign + "Rp " + formatNumber(Math.round(abs), 0, code);
  }

  /**
   * Format a percentage value (en "12.34%" | id "12,34%").
   * @param {number} value
   * @param {number} [decimals=2]
   * @param {string} [lang]
   * @returns {string}
   */
  function formatPct(value, decimals, lang) {
    const num = Number(value);
    if (!Number.isFinite(num)) return DASH;
    const d = typeof decimals === "number" ? decimals : 2;
    return formatNumber(num, d, lang) + "%";
  }

  /* ------------------------------------------------------------------------ */
  /* KPI / metric text localizer (EN pipeline strings -> Indonesian)          */
  /* ------------------------------------------------------------------------ */

  const RP_AMOUNT = "Rp\\s?[\\d.,]*\\d[BM]?";

  /** Ordered phrase rules applied while numbers are still in English notation. */
  const ID_PHRASE_RULES = [
    // Predictor strength labels
    [/\bVery Strong predictor\b/g, "Prediktor Sangat Kuat"],
    [/\bStrong predictor\b/g, "Prediktor Kuat"],
    [/\bMedium predictor\b/g, "Prediktor Sedang"],
    [/\bWeak predictor\b/g, "Prediktor Lemah"],
    [/\bSuspicious predictor\b/g, "Prediktor Mencurigakan"],
    [/^Very Strong$/g, "Sangat Kuat"],
    [/^Strong$/g, "Kuat"],
    [/^Medium$/g, "Sedang"],
    [/^Weak$/g, "Lemah"],
    [/^Suspicious$/g, "Mencurigakan"],
    [/^Unpredictive$/g, "Tidak Prediktif"],

    // Credit policy
    [/\bvs approve-all\b/g, "vs setujui semua"],
    [/\bApprove-all baseline yields\b/g, "Baseline setujui semua menghasilkan"],
    [new RegExp("(" + RP_AMOUNT + ") realized at cutoff", "g"), "terealisasi $1 pada cutoff"],
    [new RegExp("\\((" + RP_AMOUNT + ") realized\\)", "g"), "(terealisasi $1)"],
    [new RegExp("(" + RP_AMOUNT + ") expected\\b", "g"), "ekspektasi $1"],
    [/\bapproval rate\b/g, "tingkat persetujuan"],
    [/\bEvaluated strictly on\b/g, "Dievaluasi murni pada"],
    [/\buntouched holdout loans\b/g, "pinjaman holdout yang belum tersentuh"],
    [/\btop-(\d+) deciles capture\b/g, "$1 desil teratas menangkap"],
    [/\bof all defaults\b/g, "dari seluruh gagal bayar"],
    [/\bAligned with unit-economics break-even PD\b/g, "Selaras dengan PD titik impas unit economics"],
    [/\bcuts NPL from ([\d.]+%) to ([\d.]+%)/g, "menurunkan NPL dari $1 menjadi $2"],
    [/\bLaplace \(([^)]*)\) WoE & IV\b/g, "WoE & IV Laplace ($1)"],
    [/\bfitted strictly on\b/g, "dilatih murni pada"],
    [/\btrain split with ('[^']+': [\d.]+) unseen fallback\b/g, "data latih, dengan $1 sebagai fallback kategori baru"],

    // Experimentation
    [/\bBeta\(([^)]*)\) posterior decision:/g, "Keputusan posterior Beta($1):"],
    [/\bSHIP\b/g, "RILIS"],
    [/\bHOLD\b/g, "TAHAN"],
    [/\b(\d+)% credible lift\b/g, "lift kredibel $1%"],
    [/\b(\d+)% CI\b/g, "CI $1%"],
    [/\bTreatment\b/g, "Perlakuan"],
    [/\bControl\b/g, "Kontrol"],
    [/\bCUPED SE\b/g, "SE CUPED"],
    [/\bRaw SE\b/g, "SE Mentah"],
    [/\bSE\u00b2 variance\b/g, "varians SE\u00b2"],
    [/\bvariance\b/g, "varians"],
    [/\bLoss B:/g, "Risiko Rugi B:"],
    [/\bPASS\b/g, "LULUS"],
    [/\bFAIL\b/g, "GAGAL"],
    [/\blatency delta remains strictly below ([\d.]+) ms threshold\b/g, "selisih latensi tetap di bawah ambang $1 ms"],
    [/\bTraffic split\b/g, "Pembagian trafik"],

    // Retention / e-commerce
    [/\bacross (\d+) cohorts\b/g, "di $1 kohort"],
    [/\bfiltered (\d[\d,]*) cancelled\/refunded orders\b/g, "menyaring $1 pesanan dibatalkan/dikembalikan"],
    [/\bKaplan-Meier right-censored survival at month (\d+)/g, "Survival Kaplan-Meier tersensor kanan pada bulan ke-$1"],
    [/\bright-censored\b/g, "tersensor kanan"],
    [/\bloses\b/g, "kehilangan"],
    [/\bby (M\d+)\b/g, "pada $1"],
    [/([%x]) for (?=[A-Z])/g, "$1 untuk "],
    [/\b([A-Za-z]+(?: \+ [A-Za-z]+)*) segments drive concentrated net revenue via NTILE\((\d+)\) RFM scoring\b/g, "Segmen $1 menyumbang pendapatan bersih terkonsentrasi melalui skor RFM NTILE($2)"],
    [/\bDiscounted at\b/g, "Didiskonto pada"],
    [/\breaches\b/g, "mencapai"],
    [/\/mo\b/g, "/bln"],
    [/\bfrom (\d[\d.,]*%) buyers\b/g, "dari $1 pembeli"],
    [/\bbuyers\b/g, "pembeli"],
    [/(\d[\d,]*) customers\b/g, "$1 pelanggan"],
    [/(\d[\d,]*) orders\b/g, "$1 pesanan"],
    [/\bcustomers\b/g, "pelanggan"],
    [/\borders\b/g, "pesanan"],
    [/\bdays\b/g, "hari"],
    [/([+-]?\d+(?:\.\d+)?\s?pp)\s+gap\b/g, "selisih $1"],
    [/\bgap\b/g, "selisih"],

    // Portfolio / markets
    [/\bvs Equal-Wt Sharpe\b/g, "vs Sharpe Bobot Merata"],
    [/\bEqual-Wt\b/g, "Bobot Merata"],
    [/\bBlue-Chip Tickers\b/g, "Saham Blue-Chip"],
    [/\bann ret\b/g, "imbal hasil/thn"],
    [/\brel\b/g, "relatif"],
    [/(%|\d)\s+of\s+(?=Rp)/g, "$1 dari "],
    [/\bDiversified core\b/g, "Inti terdiversifikasi"],
    [/\b1M (\d+)% (C?VaR)\b/g, "$2 $1% 1 bulan"],
    [/\b(\d+)% (C?VaR)\b/g, "$2 $1%"],
    [/\bRelative to ([\d.]+%) BI-Rate proxy\b/g, "Relatif terhadap proksi BI-Rate $1"],
    [/\((\w+\.JK) ([\d.]+%) weight\)/g, "($1 bobot $2)"],
    [/\bannualized vol\b/g, "volatilitas tahunan"],
    [/\bReal IDX Market Data\b/g, "Data Pasar IDX Riil"],
    [/(\d{4}-\d{2}-\d{2}) to (\d{4}-\d{2}-\d{2})/g, "$1 s.d. $2"],

    // Generic connectors and comparators (must come last)
    [/\bat (?=\d|r=)/g, "pada "],
    [/<=/g, "\u2264"],
    [/>=/g, "\u2265"]
  ];

  const IDR_TIER_PATTERN = /Rp\s?(\d+(?:\.\d+)?)([BMK])\b/g;
  const IDR_TIER_UNITS = { B: "M", M: "Jt", K: "Rb" };
  const EN_NUMBER_PATTERN = /\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+\.\d+/g;
  const PLACEHOLDER_PATTERN = /\u0000(\d+)\u0000/g;

  /** Strings already emitted by localizeMetricText; guards against double conversion. */
  const localizedOutputs = new Set();

  function swapNumberSeparators(token) {
    return token.replace(/[.,]/g, function (ch) {
      return ch === "," ? "." : ",";
    });
  }

  /**
   * Localize pipeline-emitted English KPI/delta/detail strings.
   * `en` returns the input unchanged; `id` translates phrases and converts Rp tiers
   * (Rp 3.65B -> Rp 3,65 M, Rp 2.21M -> Rp 2,21 Jt) and decimals/thousands (46.3% -> 46,3%).
   * Never invents numbers and is idempotent for its own output.
   * @param {string} text
   * @param {string} [lang]
   * @returns {string}
   */
  function localizeMetricText(text, lang) {
    if (typeof text !== "string" || text.length === 0) return text;
    if (resolveLang(lang) !== "id") return text;
    if (localizedOutputs.has(text)) return text;

    let out = text;
    ID_PHRASE_RULES.forEach(function (rule) {
      out = out.replace(rule[0], rule[1]);
    });

    // Protect converted Rp tiers so the generic number swap cannot touch them again.
    const protectedTiers = [];
    out = out.replace(IDR_TIER_PATTERN, function (whole, amount, unit) {
      protectedTiers.push("Rp " + amount.replace(".", ",") + " " + IDR_TIER_UNITS[unit]);
      return "\u0000" + (protectedTiers.length - 1) + "\u0000";
    });

    out = out.replace(EN_NUMBER_PATTERN, swapNumberSeparators);
    out = out.replace(/\[[^\]]*\d[^\]]*\]/g, function (list) {
      return list.replace(/, /g, "; ");
    });
    out = out.replace(PLACEHOLDER_PATTERN, function (whole, idx) {
      return protectedTiers[Number(idx)];
    });

    localizedOutputs.add(out);
    return out;
  }

  /* ------------------------------------------------------------------------ */
  /* Static portfolio copy                                                    */
  /* ------------------------------------------------------------------------ */

  const ID_MONTHS = {
    January: "Januari",
    February: "Februari",
    March: "Maret",
    April: "April",
    May: "Mei",
    June: "Juni",
    July: "Juli",
    August: "Agustus",
    September: "September",
    October: "Oktober",
    November: "November",
    December: "Desember"
  };

  function localizePeriod(period) {
    return String(period)
      .replace(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/g, function (m) {
        return ID_MONTHS[m];
      })
      .replace(/\bPresent\b/g, "Sekarang");
  }

  const PROFILE_CONTENT = {
    en: {
      title: "Mathematics Student " + DOT + " ITS " + DASH + " Data Analyst & Quantitative Problem Solver",
      availability: "Open for Data Analyst / BI Internship " + DOT + " Surabaya / Remote",
      bio_summary: "Mathematics student at Institut Teknologi Sepuluh Nopember (ITS) combining probability theory, linear algebra, optimization, and stochastic modeling with SQL and Python pipelines to deliver auditable business, experimentation, credit risk, and financial decisions.",
      edu_degree: "Mathematics Undergraduate Program (S1 Matematika)",
      edu_focus: "Quantitative reasoning, probability & statistics, optimization, and data analytics",
      coursework: [
        "Probability & Mathematical Statistics",
        "Linear Algebra & Matrix Theory",
        "Optimization & Operations Research",
        "Differential Equations & Systems Modeling",
        "Numerical Computing & Algorithms"
      ],
      prior_program: "Science Major (MIPA)"
    },
    id: {
      title: "Mahasiswa Matematika " + DOT + " ITS " + DASH + " Data Analyst & Quantitative Problem Solver",
      availability: "Terbuka untuk Magang Data Analyst / BI " + DOT + " Surabaya / Remote",
      bio_summary: "Mahasiswa Matematika di Institut Teknologi Sepuluh Nopember (ITS) yang memadukan teori probabilitas, aljabar linear, optimisasi, dan pemodelan stokastik dengan pipeline SQL dan Python untuk menghasilkan keputusan bisnis, eksperimen, risiko kredit, dan keuangan yang dapat diaudit.",
      edu_degree: "Program S1 Matematika",
      edu_focus: "Penalaran kuantitatif, probabilitas & statistika, optimisasi, dan analitik data",
      coursework: [
        "Probabilitas & Statistika Matematika",
        "Aljabar Linear & Teori Matriks",
        "Optimisasi & Riset Operasi",
        "Persamaan Diferensial & Pemodelan Sistem",
        "Komputasi Numerik & Algoritma"
      ],
      prior_program: "Jurusan IPA (MIPA)"
    }
  };

  const SKILLS_CONTENT = {
    en: {
      foundations: [
        {
          foundation: "Probability & Statistical Inference",
          concepts: [
            "Kaplan-Meier Survival & Greenwood 95% Confidence Intervals",
            "Chi-Square SRM, Two-Proportion Z-Test & Power/MDE",
            "CUPED Covariate Variance Reduction & Bayesian Beta-Binomial"
          ],
          business_application: "Right-censored cohort LTV modeling, causal experimentation, and expected-loss ship decisions."
        },
        {
          foundation: "Optimization & Linear Algebra",
          concepts: [
            "Markowitz Mean-Variance SLSQP & Efficient Frontier",
            "L2-Regularized Logistic Regression via BFGS Gradients",
            "Expected Profit Underwriting Cutoff Optimization"
          ],
          business_application: "Capital-efficient portfolio weighting and profit-maximizing credit approval policies."
        },
        {
          foundation: "Stochastic & Risk Modeling",
          concepts: [
            "Cholesky Multivariate Normal Monte Carlo (95%/99% VaR & CVaR)",
            "RiskMetrics EWMA Volatility (lambda = 0.94) & Max Drawdown",
            "Zero-Leakage Laplace WoE/IV & Holdout KS/ROC-AUC"
          ],
          business_application: "Tail-risk capital limits, auditable credit scorecards, and clear executive reporting."
        }
      ],
      tools: [
        {
          name: "SQL " + DASH + " SQLite/PostgreSQL CTEs & Window Functions",
          category: "Data Engineering & Querying",
          details: "Multi-stage CTEs, NTILE(4)/NTILE(10), LAG, FIRST_VALUE, and running window aggregations."
        },
        {
          name: "Python " + DASH + " NumPy, SciPy & Analytical Pipelines",
          category: "Quantitative Modeling",
          details: "Vectorized simulation, SLSQP/BFGS optimization, statistical testing, and schema validation (plus foundational Java)."
        },
        {
          name: "Spreadsheets & BI " + DASH + " Excel, Google Sheets, Chart.js",
          category: "Decision Reporting & BI",
          details: "Microsoft Office (Excel, Word, PowerPoint), Google Workspace (Sheets, Docs), and interactive Chart.js dashboards."
        },
        {
          name: "Visual Communication " + DASH + " Figma & Canva",
          category: "Executive Storytelling",
          details: "Publication infographics, editorial hierarchy, and visual communication for technical and non-technical audiences."
        }
      ]
    },
    id: {
      foundations: [
        {
          foundation: "Probabilitas & Inferensi Statistik",
          concepts: [
            "Survival Kaplan-Meier & Interval Kepercayaan 95% Greenwood",
            "Chi-Square SRM, Uji-Z Dua Proporsi & Power/MDE",
            "Reduksi Varians Kovariat CUPED & Beta-Binomial Bayesian"
          ],
          business_application: "Pemodelan LTV kohort tersensor kanan, eksperimen kausal, dan keputusan rilis berbasis expected loss."
        },
        {
          foundation: "Optimisasi & Aljabar Linear",
          concepts: [
            "Mean-Variance Markowitz SLSQP & Efficient Frontier",
            "Regresi Logistik Terregularisasi L2 via Gradien BFGS",
            "Optimisasi Cutoff Underwriting Berbasis Expected Profit"
          ],
          business_application: "Pembobotan portofolio yang efisien modal dan kebijakan persetujuan kredit yang memaksimalkan profit."
        },
        {
          foundation: "Pemodelan Stokastik & Risiko",
          concepts: [
            "Monte Carlo Normal Multivariat Cholesky (VaR & CVaR 95%/99%)",
            "Volatilitas EWMA RiskMetrics (lambda = 0,94) & Max Drawdown",
            "WoE/IV Laplace Tanpa Kebocoran Data & KS/ROC-AUC Holdout"
          ],
          business_application: "Batas modal untuk risiko ekor, scorecard kredit yang dapat diaudit, dan pelaporan eksekutif yang jelas."
        }
      ],
      tools: [
        {
          name: "SQL " + DASH + " SQLite/PostgreSQL CTE & Window Function",
          category: "Rekayasa Data & Query",
          details: "CTE multi-tahap, NTILE(4)/NTILE(10), LAG, FIRST_VALUE, dan agregasi window berjalan."
        },
        {
          name: "Python " + DASH + " NumPy, SciPy & Pipeline Analitik",
          category: "Pemodelan Kuantitatif",
          details: "Simulasi tervektorisasi, optimisasi SLSQP/BFGS, uji statistik, dan validasi skema (ditambah dasar Java)."
        },
        {
          name: "Spreadsheet & BI " + DASH + " Excel, Google Sheets, Chart.js",
          category: "Pelaporan Keputusan & BI",
          details: "Microsoft Office (Excel, Word, PowerPoint), Google Workspace (Sheets, Docs), dan dasbor Chart.js interaktif."
        },
        {
          name: "Komunikasi Visual " + DASH + " Figma & Canva",
          category: "Storytelling Eksekutif",
          details: "Infografis publikasi, hierarki editorial, dan komunikasi visual untuk audiens teknis maupun non-teknis."
        }
      ]
    }
  };

  const EXPERIENCE_CONTENT = {
    en: [
      {
        role: "Creative Media Staff",
        period: "September 2025 - November 2025",
        highlights: [
          "Provided organizational visual identity through logo design.",
          "Created event posters and banners for branding and visual communication.",
          "Documented organizational activities through photography and video."
        ]
      },
      {
        role: "Event Staff",
        period: "June 2025 - August 2025",
        highlights: [
          "Served as Master of Ceremony.",
          "Assisted in compiling technical guidelines and fulfilling event requirements.",
          "Assisted in compiling the Master of Ceremonies script for the event."
        ]
      },
      {
        role: "Creative Media Staff",
        period: "February 2025 - September 2025",
        highlights: [
          "Managed and disseminated information through creative content.",
          "Prepared publication infographics.",
          "Built the Zenitron brand through creative content."
        ]
      },
      {
        role: "IT Staff",
        period: "October 2024 - February 2025",
        highlights: [
          "Planned and maintained event equipment.",
          "Compiled required equipment lists and collaborated with clients to ensure availability.",
          "Checked systems and servers to maintain stable venue networks."
        ]
      }
    ],
    id: [
      {
        role: "Staf Media Kreatif",
        period: localizePeriod("September 2025 - November 2025"),
        highlights: [
          "Menyediakan identitas visual organisasi melalui desain logo.",
          "Membuat poster dan banner acara untuk branding dan komunikasi visual.",
          "Mendokumentasikan kegiatan organisasi melalui fotografi dan video."
        ]
      },
      {
        role: "Staf Acara",
        period: localizePeriod("June 2025 - August 2025"),
        highlights: [
          "Bertugas sebagai Master of Ceremony.",
          "Membantu menyusun panduan teknis dan memenuhi kebutuhan acara.",
          "Membantu menyusun naskah Master of Ceremony untuk acara."
        ]
      },
      {
        role: "Staf Media Kreatif",
        period: localizePeriod("February 2025 - September 2025"),
        highlights: [
          "Mengelola dan menyebarkan informasi melalui konten kreatif.",
          "Menyiapkan infografis publikasi.",
          "Membangun brand Zenitron melalui konten kreatif."
        ]
      },
      {
        role: "Staf IT",
        period: localizePeriod("October 2024 - February 2025"),
        highlights: [
          "Merencanakan dan merawat perlengkapan acara.",
          "Menyusun daftar perlengkapan yang dibutuhkan dan berkoordinasi dengan klien untuk memastikan ketersediaannya.",
          "Memeriksa sistem dan server untuk menjaga jaringan venue tetap stabil."
        ]
      }
    ]
  };

  const WORKFLOW_STEPS = {
    en: [
      {
        index: "01",
        title: "Business Question",
        detail: "Start from the decision someone has to make, then turn it into a question that data can actually answer.",
        icon: "target"
      },
      {
        index: "02",
        title: "SQL & Data",
        detail: "Pull and clean the data with auditable SQL so every number can be traced back to its source.",
        icon: "database"
      },
      {
        index: "03",
        title: "Mathematical Model",
        detail: "Apply a probability, optimization, or risk model that fits the question and state its assumptions openly.",
        icon: "sigma"
      },
      {
        index: "04",
        title: "Decision & Impact",
        detail: "Turn the results into a clear recommendation, with the expected business impact in plain language.",
        icon: "chart"
      }
    ],
    id: [
      {
        index: "01",
        title: "Pertanyaan Bisnis",
        detail: "Mulai dari keputusan yang harus diambil, lalu ubah menjadi pertanyaan yang benar-benar bisa dijawab oleh data.",
        icon: "target"
      },
      {
        index: "02",
        title: "SQL & Data",
        detail: "Tarik dan bersihkan data dengan SQL yang dapat diaudit, sehingga setiap angka bisa ditelusuri ke sumbernya.",
        icon: "database"
      },
      {
        index: "03",
        title: "Model Matematika",
        detail: "Terapkan model probabilitas, optimisasi, atau risiko yang sesuai dengan pertanyaan, lengkap dengan asumsinya yang disampaikan terbuka.",
        icon: "sigma"
      },
      {
        index: "04",
        title: "Keputusan & Dampak",
        detail: "Ubah hasil analisis menjadi rekomendasi yang jelas, lengkap dengan perkiraan dampak bisnis dalam bahasa sederhana.",
        icon: "chart"
      }
    ]
  };

  function cloneJson(value) {
    return JSON.parse(JSON.stringify(value));
  }

  /**
   * @param {string} [lang]
   * @returns {{title: string, availability: string, bio_summary: string, edu_degree: string, edu_focus: string, coursework: string[], prior_program: string}}
   */
  function getProfileContent(lang) {
    return cloneJson(PROFILE_CONTENT[resolveLang(lang)]);
  }

  /**
   * @param {string} [lang]
   * @returns {{foundations: Object[], tools: Object[]}}
   */
  function getSkillsContent(lang) {
    return cloneJson(SKILLS_CONTENT[resolveLang(lang)]);
  }

  /**
   * @param {string} [lang]
   * @returns {{role: string, period: string, highlights: string[]}[]}
   */
  function getExperienceContent(lang) {
    return cloneJson(EXPERIENCE_CONTENT[resolveLang(lang)]);
  }

  /**
   * @param {string} [lang]
   * @returns {{index: string, title: string, detail: string, icon: string}[]}
   */
  function getWorkflowSteps(lang) {
    return cloneJson(WORKFLOW_STEPS[resolveLang(lang)]);
  }

  /**
   * Read registered case content (js/i18n-cases-*.js) for a slug with EN fallback.
   * @param {string} slug
   * @param {string} [lang]
   * @returns {Object|null}
   */
  function getCaseContent(slug, lang) {
    const registry = global.PortfolioI18nCases;
    const entry = registry && registry[slug];
    if (!entry) return null;
    return entry[resolveLang(lang)] || entry.en || null;
  }

  const api = {
    LANGS: LANGS,
    getActiveLang: getActiveLang,
    applyLang: applyLang,
    initLangToggle: initLangToggle,
    getLangToggleState: getLangToggleState,
    withLangParam: withLangParam,
    registerStrings: registerStrings,
    t: t,
    formatNumber: formatNumber,
    formatIdrCompact: formatIdrCompact,
    formatPct: formatPct,
    localizeMetricText: localizeMetricText,
    getProfileContent: getProfileContent,
    getSkillsContent: getSkillsContent,
    getExperienceContent: getExperienceContent,
    getWorkflowSteps: getWorkflowSteps,
    getCaseContent: getCaseContent
  };

  global.PortfolioI18n = api;
})(typeof window !== "undefined" ? window : globalThis);
