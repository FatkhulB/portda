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

  let activeLang = null;

  function syncUrlLangParam(lang) {
    try {
      if (!global.history || typeof global.history.replaceState !== "function" || !global.location) {
        return;
      }
      const search = typeof global.location.search === "string" ? global.location.search : "";
      if (!readLangFromSearch(search)) {
        return;
      }
      const params = new URLSearchParams(search);
      params.set("lang", lang);
      const nextUrl = global.location.pathname + "?" + params.toString() + (global.location.hash || "");
      global.history.replaceState(null, "", nextUrl);
    } catch (_err) {
      // Ignore history restrictions under strict file:// security origins.
    }
  }

  /**
   * Resolve the active UI language: explicit runtime state > ?lang= query param > localStorage > "en".
   * Runtime state takes precedence so clicking #lang-toggle always overrides an initial ?lang=en URL.
   * @returns {"en"|"id"}
   */
  function getActiveLang() {
    if (activeLang === "en" || activeLang === "id") {
      return activeLang;
    }
    const search = global.location && typeof global.location.search === "string" ? global.location.search : "";
    const fromQuery = readLangFromSearch(search);
    if (fromQuery) {
      activeLang = fromQuery;
      persistLang(fromQuery);
      return activeLang;
    }
    activeLang = readStoredLang() || DEFAULT_LANG;
    return activeLang;
  }

  /**
   * Apply a language to runtime state, <html lang>/<html data-lang>, localStorage, and URL query.
   * @param {string} lang
   * @returns {"en"|"id"}
   */
  function applyLang(lang) {
    const normalized = normalizeLang(lang);
    activeLang = normalized;
    if (typeof document !== "undefined" && document.documentElement) {
      document.documentElement.lang = normalized;
      document.documentElement.dataset.lang = normalized;
    }
    persistLang(normalized);
    syncUrlLangParam(normalized);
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
      "common.open_dashboard_case": "Open Dashboard & Analysis",
      "common.back_overview": "Back to overview",
      "common.prev_case": "Previous case",
      "common.next_case": "Next case",
      "common.skip_to_content": "Skip to content",
      "lang.toggle_to_id": "Switch language to Bahasa Indonesia",
      "lang.toggle_to_en": "Switch language to English",

      /* Case study 7-part storytelling & BI Studio chrome */
      "case.jump_dashboard_cta": "Jump to Interactive Dashboard",
      "case.jump_overview": "Overview",
      "case.jump_infographic": "Infographic",
      "case.jump_background": "Background & Questions",
      "case.jump_data": "Data & Prep",
      "case.jump_dashboard": "BI Dashboard",
      "case.jump_findings": "Key Findings",
      "case.jump_actions": "Action Plan",
      "case.jump_technical": "Technical Appendix",

      "case.ig_title": "Visual Story at a Glance",
      "case.ig_sub": "Every headline figure, funnel step, and core concept translated into calm visual blocks you can scan in under a minute.",
      "case.ig_explore_cta": "Explore live filters in the BI Dashboard",

      "case.bg_title": "Background & Business Questions",
      "case.bg_sub": "Who needed answers, what was going wrong day to day, why it mattered in rupiah and risk, and what this study set out to prove.",
      "case.bg_situation": "Situation",
      "case.bg_challenge": "Core Problem",
      "case.bg_impact": "Business Cost & Risk",
      "case.bg_objective": "Analysis Goal",
      "case.questions_title": "Business Questions to Answer",
      "case.questions_why_label": "Why it matters",

      "case.data_title": "Dataset Overview & Data Preparation",
      "case.data_sub": "Where the records come from, how raw rows were cleaned before analysis, and what each key column means in plain terms.",
      "case.data_prep_title": "Data Cleaning & Preparation Steps",

      "case.dashboard_title": "Interactive BI Dashboard",
      "case.dashboard_sub": "Switch views, apply live filters, and watch every KPI, chart, table, and takeaway recalculate directly from the underlying dataset.",
      "case.bi_filters_heading": "Live Filters",
      "case.bi_views_heading": "Dashboard Views",
      "case.bi_reset_filter": "Reset Filters",
      "case.bi_dataset_label": "Dataset Scope",
      "case.bi_insight_title": "Insight",
      "case.bi_conclusion_title": "Conclusion",
      "case.bi_active_scope": "Active Scope",
      "case.bi_vs_target": "vs target",
      "case.bi_how_to_read": "How to read",
      "case.bi_look_for": "What to look for",
      "case.bi_click_hint": "Click a bar or slice to filter",
      "case.bi_download_csv": "Download CSV",
      "case.bi_copy_link": "Copy view link",
      "case.bi_link_copied": "Link copied",
      "case.bi_fullscreen": "Focus mode",
      "case.bi_exit_fullscreen": "Exit focus",

      "case.findings_title": "Key Findings",
      "case.findings_sub": "Direct answers to each business question above " + DASH + " what the numbers show, why it happens, and what it means operationally.",
      "case.finding_meaning_label": "What this means for the business",

      "case.actions_title": "Action Plan & Limitations",
      "case.actions_sub": "Prioritized actions backed by the dashboard numbers, alongside clear assumptions and what still requires live testing.",
      "case.action_impact_label": "Expected impact",
      "case.action_owner_label": "Owner",

      "case.tech_appendix_title": "Technical Appendix " + DASH + " Math Formulas, Glossary & SQL",
      "case.tech_appendix_hint": "Click to expand mathematical proofs, term glossary, and SQL queries",
      "case.tech_appendix_meta": "{formulas} Formulas " + DOT + " {terms} Terms " + DOT + " {sql} SQL Queries"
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
      "common.open_dashboard_case": "Buka Dashboard & Analisis",
      "common.back_overview": "Kembali ke ringkasan",
      "common.prev_case": "Kasus sebelumnya",
      "common.next_case": "Kasus berikutnya",
      "common.skip_to_content": "Lewati ke konten",
      "lang.toggle_to_id": "Ganti bahasa ke Bahasa Indonesia",
      "lang.toggle_to_en": "Ganti bahasa ke English",

      /* Case study 7-part storytelling & BI Studio chrome */
      "case.jump_dashboard_cta": "Langsung ke Dashboard Interaktif",
      "case.jump_overview": "Ringkasan",
      "case.jump_infographic": "Infografis",
      "case.jump_background": "Latar Belakang",
      "case.jump_data": "Data & Persiapan",
      "case.jump_dashboard": "Dashboard BI",
      "case.jump_findings": "Temuan Utama",
      "case.jump_actions": "Rekomendasi",
      "case.jump_technical": "Lampiran Teknis",

      "case.ig_title": "Infografis Ringkas",
      "case.ig_sub": "Angka utama, alur data, dan konsep inti dirangkum menjadi blok visual yang bisa langsung dipahami dalam semenit.",
      "case.ig_explore_cta": "Eksplorasi filter langsung di Dashboard BI",

      "case.bg_title": "Latar Belakang & Rumusan Masalah",
      "case.bg_sub": "Siapa yang butuh jawaban, kendala apa yang muncul di operasional sehari-hari, mengapa berdampak pada rupiah dan risiko, serta tujuan analisis ini.",
      "case.bg_situation": "Situasi Awal",
      "case.bg_challenge": "Masalah Inti",
      "case.bg_impact": "Dampak Bisnis & Risiko",
      "case.bg_objective": "Tujuan Analisis",
      "case.questions_title": "Pertanyaan Bisnis yang Dijawab",
      "case.questions_why_label": "Mengapa penting",

      "case.data_title": "Gambaran Dataset & Persiapan Data",
      "case.data_sub": "Asal data, bagaimana baris mentah dibersihkan sebelum dihitung, dan arti tiap kolom utama dalam bahasa sehari-hari.",
      "case.data_prep_title": "Tahapan Pembersihan & Persiapan Data",

      "case.dashboard_title": "Dashboard BI Interaktif",
      "case.dashboard_sub": "Ganti tampilan, aktifkan filter, dan lihat setiap KPI, grafik, tabel, serta kesimpulan menghitung ulang langsung dari data asli.",
      "case.bi_filters_heading": "Filter Aktif",
      "case.bi_views_heading": "Tampilan Dashboard",
      "case.bi_reset_filter": "Reset Filter",
      "case.bi_dataset_label": "Cakupan Dataset",
      "case.bi_insight_title": "Insight",
      "case.bi_conclusion_title": "Kesimpulan",
      "case.bi_active_scope": "Cakupan Aktif",
      "case.bi_vs_target": "vs target",
      "case.bi_how_to_read": "Cara membaca",
      "case.bi_look_for": "Yang perlu diperhatikan",
      "case.bi_click_hint": "Klik batang atau irisan untuk memfilter",
      "case.bi_download_csv": "Unduh CSV",
      "case.bi_copy_link": "Salin tautan tampilan",
      "case.bi_link_copied": "Tautan disalin",
      "case.bi_fullscreen": "Mode fokus",
      "case.bi_exit_fullscreen": "Keluar mode fokus",

      "case.findings_title": "Penjabaran Temuan Utama",
      "case.findings_sub": "Jawaban langsung untuk tiap pertanyaan bisnis di atas " + DASH + " apa yang ditunjukkan angka, penyebabnya, dan artinya bagi operasional.",
      "case.finding_meaning_label": "Artinya bagi bisnis",

      "case.actions_title": "Rekomendasi Aksi & Batasan Analisis",
      "case.actions_sub": "Langkah prioritas yang didukung angka dashboard, lengkap dengan asumsi jujur dan hal yang masih perlu diuji di data nyata.",
      "case.action_impact_label": "Estimasi dampak",
      "case.action_owner_label": "Penanggung jawab",

      "case.tech_appendix_title": "Lampiran Teknis " + DASH + " Rumus Matematika, Glosarium & Kode SQL",
      "case.tech_appendix_hint": "Klik untuk membuka penjelasan rumus, glosarium istilah, dan kode SQL",
      "case.tech_appendix_meta": "{formulas} Rumus " + DOT + " {terms} Istilah " + DOT + " {sql} Query SQL"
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
      title: "Mathematics Student at ITS " + DOT + " Data Analyst",
      availability: "Surabaya / Remote " + DOT + " Open for Data Analyst & BI Internships",
      bio_summary: "I study Mathematics at Institut Teknologi Sepuluh Nopember (ITS) and focus on turning messy transactional, product, and market data into clear decisions using SQL, Python, and applied statistics.",
      edu_degree: "Mathematics Undergraduate Program (S1 Matematika)",
      edu_focus: "Probability, mathematical statistics, linear algebra, optimization, and applied data analysis.",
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
      title: "Mahasiswa Matematika ITS " + DOT + " Data Analyst",
      availability: "Surabaya / Remote " + DOT + " Terbuka untuk Magang Data Analyst & BI",
      bio_summary: "Saya mahasiswa Matematika di Institut Teknologi Sepuluh Nopember (ITS). Saya menggunakan SQL, Python, dan statistika terapan untuk mengolah data transaksi, eksperimen produk, dan pasar keuangan menjadi analisis yang jelas dan bisa langsung dipakai.",
      edu_degree: "Program S1 Matematika",
      edu_focus: "Probabilitas, statistika matematika, aljabar linear, optimasi, dan analisis data terapan.",
      coursework: [
        "Probabilitas & Statistika Matematika",
        "Aljabar Linear & Teori Matriks",
        "Optimasi & Riset Operasi",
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
            "Kaplan-Meier survival curves & Greenwood 95% intervals",
            "Chi-square SRM checks, two-proportion Z-tests, power & MDE",
            "CUPED variance reduction & Bayesian Beta-Binomial decisions"
          ],
          business_application: "Used to measure real customer retention, run cleaner A/B tests, and quantify shipping risk."
        },
        {
          foundation: "Optimization & Linear Algebra",
          concepts: [
            "Markowitz mean-variance optimization (SLSQP) & efficient frontier",
            "L2-regularized logistic regression with BFGS",
            "Expected-profit credit cutoff selection"
          ],
          business_application: "Used to balance risk and return in stock portfolios and set profitable loan approval thresholds."
        },
        {
          foundation: "Stochastic & Risk Modeling",
          concepts: [
            "Cholesky Monte Carlo simulation for 95% and 99% VaR / CVaR",
            "RiskMetrics EWMA volatility (lambda = 0.94) & drawdown tracking",
            "Leak-free Laplace WoE/IV scoring, ROC-AUC, and KS"
          ],
          business_application: "Used to stress-test downside loss, audit credit scorecards honestly, and communicate risk clearly."
        }
      ],
      tools: [
        {
          name: "SQL (SQLite & PostgreSQL)",
          category: "Data Querying",
          details: "Multi-step CTEs, window functions (NTILE, LAG, FIRST_VALUE), cohort tables, and data audits."
        },
        {
          name: "Python (NumPy & SciPy)",
          category: "Analysis & Modeling",
          details: "Reproducible data pipelines, numerical optimization, Monte Carlo simulation, and automated tests (plus basic Java)."
        },
        {
          name: "Excel, Google Sheets & Chart.js",
          category: "Reporting & Charts",
          details: "Spreadsheet modeling, clean summary tables, and interactive web charts."
        },
        {
          name: "Figma & Canva",
          category: "Visual Presentation",
          details: "Infographics, clean report layouts, and readable visual decks for non-technical readers."
        }
      ]
    },
    id: {
      foundations: [
        {
          foundation: "Probabilitas & Statistika Inferensial",
          concepts: [
            "Kurva survival Kaplan-Meier & interval kepercayaan 95% Greenwood",
            "Uji Chi-square SRM, uji Z dua proporsi, power & MDE",
            "Reduksi varians CUPED & analisis Bayesian Beta-Binomial"
          ],
          business_application: "Dipakai untuk menghitung retensi pelanggan tanpa bias, menguji A/B test lebih cepat, dan mengukur risiko rilis fitur."
        },
        {
          foundation: "Optimasi & Aljabar Linear",
          concepts: [
            "Optimasi portofolio Markowitz (SLSQP) & efficient frontier",
            "Regresi logistik terregularisasi L2 dengan metode BFGS",
            "Penentuan batas persetujuan kredit berdasarkan ekspektasi profit"
          ],
          business_application: "Dipakai untuk menyusun bobot saham yang seimbang serta memilih batas skor kredit yang paling menguntungkan."
        },
        {
          foundation: "Pemodelan Stokastik & Risiko",
          concepts: [
            "Simulasi Monte Carlo Cholesky untuk VaR & CVaR 95% dan 99%",
            "Volatilitas EWMA RiskMetrics (lambda = 0,94) & pemantauan drawdown",
            "Skoring WoE/IV Laplace tanpa kebocoran data, ROC-AUC, dan KS"
          ],
          business_application: "Dipakai untuk mengukur potensi kerugian ekstrem dan menguji scorecard risiko kredit secara jujur."
        }
      ],
      tools: [
        {
          name: "SQL (SQLite & PostgreSQL)",
          category: "Pengolahan Data",
          details: "CTE bertahap, window function (NTILE, LAG, FIRST_VALUE), tabel kohort, dan pengecekan kualitas data."
        },
        {
          name: "Python (NumPy & SciPy)",
          category: "Analisis & Pemodelan",
          details: "Skrip analisis yang bisa dijalankan ulang, optimasi numerik, simulasi Monte Carlo, dan uji otomatis (ditambah dasar Java)."
        },
        {
          name: "Excel, Google Sheets & Chart.js",
          category: "Pelaporan & Grafik",
          details: "Perhitungan spreadsheet, ringkasan tabel, dan grafik web interaktif."
        },
        {
          name: "Figma & Canva",
          category: "Penyajian Visual",
          details: "Infografis, tata letak laporan yang rapi, dan materi presentasi yang mudah dibaca audiens non-teknis."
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
        title: "Frame the question",
        detail: "Clarify what decision needs to be made before opening any spreadsheet or notebook.",
        icon: "target"
      },
      {
        index: "02",
        title: "Clean & check in SQL",
        detail: "Filter anomalies, verify counts, and keep every calculation traceable to raw rows.",
        icon: "database"
      },
      {
        index: "03",
        title: "Pick the right math",
        detail: "Use statistics, survival analysis, or optimization that fits the problem—and state assumptions clearly.",
        icon: "sigma"
      },
      {
        index: "04",
        title: "Explain the trade-off",
        detail: "Summarize what the numbers mean in rupiah, risk, and next steps so anyone can follow.",
        icon: "chart"
      }
    ],
    id: [
      {
        index: "01",
        title: "Pahami keputusannya",
        detail: "Pastikan dulu keputusan apa yang mau diambil sebelum mulai menarik data atau menulis kode.",
        icon: "target"
      },
      {
        index: "02",
        title: "Rapikan data di SQL",
        detail: "Saring data bermasalah, cocokkan jumlah baris, dan pastikan setiap angka bisa dicek ulang ke sumbernya.",
        icon: "database"
      },
      {
        index: "03",
        title: "Pilih model yang pas",
        detail: "Pakai statistika, survival analysis, atau optimasi sesuai kasusnya—sambil menuliskan asumsinya secara jujur.",
        icon: "sigma"
      },
      {
        index: "04",
        title: "Jelaskan dampaknya",
        detail: "Terjemahkan hasil hitung ke angka rupiah, risiko, dan saran aksi yang langsung bisa dibaca tim bisnis.",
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

  const METHOD_LABELS_ID = Object.freeze({
    "Kaplan-Meier Survival Analysis": "Analisis Survival Kaplan-Meier",
    "Greenwood 95% Confidence Intervals": "Interval Kepercayaan Greenwood 95%",
    "Discounted Survival LTV": "LTV Survival Terdiskonto",
    "RFM Quartile Segmentation (NTILE)": "Segmentasi Kuartil RFM (NTILE)",
    "Cohort Retention Matrix": "Matriks Retensi Kohort",
    "Sample Ratio Mismatch (Chi-Square)": "Uji Sample Ratio Mismatch (Chi-Square)",
    "Two-Proportion Z-Test & Power/MDE": "Uji Z Dua Proporsi & Power/MDE",
    "CUPED Covariate Variance Reduction": "Reduksi Varians Kovariat CUPED",
    "Bayesian Beta-Binomial & Expected Loss": "Bayesian Beta-Binomial & Expected Loss",
    "Device-Stratified Simpson's Check": "Cek Simpson Berstrata Perangkat",
    "Stratified Pre-Split Governance (Zero Leakage)": "Split Berstrata Pra-Pemodelan (Zero Leakage)",
    "Laplace-Smoothed WoE & Information Value": "WoE Laplace-Smoothed & Information Value",
    "L2-Regularized Logistic Regression (BFGS)": "Regresi Logistik Regularisasi L2 (BFGS)",
    "Mann-Whitney ROC-AUC, Gini & KS Separation": "ROC-AUC Mann-Whitney, Gini & Separasi KS",
    "Expected Profit Underwriting Cutoff Optimization": "Optimasi Cutoff Kredit Berbasis Ekspektasi Laba",
    "Markowitz Mean-Variance SLSQP Optimization": "Optimasi Mean-Variance Markowitz (SLSQP)",
    "Long-Only Efficient Frontier (25 Points)": "Efficient Frontier Long-Only (25 Titik)",
    "Cholesky Multivariate Normal Monte Carlo (21-Day)": "Monte Carlo Normal Multivariat Cholesky (21 Hari)",
    "Value-at-Risk (95%/99% VaR) & Expected Shortfall (CVaR)": "Value-at-Risk (VaR 95%/99%) & Expected Shortfall (CVaR)",
    "RiskMetrics EWMA Volatility (lambda = 0.94) & Drawdown": "Volatilitas EWMA RiskMetrics (lambda = 0,94) & Drawdown"
  });

  const CERT_TAG_LABELS_ID = Object.freeze({
    "FINANCE": "KEUANGAN",
    "SOFT SKILLS": "SOFT SKILLS",
    "DATA SCIENCE": "DATA SCIENCE",
    "MACHINE LEARNING": "MACHINE LEARNING",
    "SQL": "SQL",
    "PYTHON": "PYTHON",
    "EXCEL": "EXCEL"
  });

  /**
   * Localize a method label from portfolio_data.json for UI pills & comparison tables.
   * @param {string} label
   * @param {string} [lang]
   * @returns {string}
   */
  function localizeMethodLabel(label, lang) {
    if (typeof label !== "string") return "";
    if (resolveLang(lang) !== "id") return label;
    return METHOD_LABELS_ID[label] || label;
  }

  /**
   * Localize a certificate tag label (e.g. FINANCE -> KEUANGAN in ID mode).
   * @param {string} tag
   * @param {string} [lang]
   * @returns {string}
   */
  function localizeCertTag(tag, lang) {
    if (typeof tag !== "string") return "";
    if (resolveLang(lang) !== "id") return tag;
    return CERT_TAG_LABELS_ID[tag.toUpperCase()] || tag;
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
    localizeMethodLabel: localizeMethodLabel,
    localizeCertTag: localizeCertTag,
    getProfileContent: getProfileContent,
    getSkillsContent: getSkillsContent,
    getExperienceContent: getExperienceContent,
    getWorkflowSteps: getWorkflowSteps,
    getCaseContent: getCaseContent
  };

  global.PortfolioI18n = api;
})(typeof window !== "undefined" ? window : globalThis);
