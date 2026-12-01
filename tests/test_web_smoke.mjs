/**
 * Standalone Node.js ESM smoke, asset-integrity, bundle-parity, and privacy test suite.
 * Zero external npm dependencies (uses pure node:fs, node:path, node:assert/strict, node:url, node:vm).
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..");

const REQUIRED_FILES = [
  "index.html",
  "case-study.html",
  "css/tokens.css",
  "css/styles.css",
  "assets/fonts/source-serif-4-latin.woff2",
  "assets/fonts/source-serif-4-italic-latin.woff2",
  "assets/fonts/ibm-plex-sans-latin.woff2",
  "assets/fonts/ibm-plex-sans-latin-ext.woff2",
  "assets/fonts/ibm-plex-mono-400-latin.woff2",
  "assets/fonts/ibm-plex-mono-500-latin.woff2",
  "js/vendor/chart.umd.min.js",
  "js/data-loader.js",
  "js/i18n.js",
  "js/i18n-cases-a.js",
  "js/i18n-cases-b.js",
  "js/charts.js",
  "js/dashboard.js",
  "js/infographic.js",
  "js/app.js",
  "js/case-viewer.js",
  "data/portfolio_data.json",
  "data/portfolio_data.js",
  "workflows/add-bi-case-study.md",
  "README.md",
];

const LOCAL_FONT_FILES = [
  "assets/fonts/source-serif-4-latin.woff2",
  "assets/fonts/source-serif-4-italic-latin.woff2",
  "assets/fonts/ibm-plex-sans-latin.woff2",
  "assets/fonts/ibm-plex-sans-latin-ext.woff2",
  "assets/fonts/ibm-plex-mono-400-latin.woff2",
  "assets/fonts/ibm-plex-mono-500-latin.woff2",
];

const REQUIRED_CASE_SLUGS = [
  "ecommerce-cohort-survival",
  "ab-testing-bayesian-cuped",
  "fintech-credit-risk-cutoff",
  "idx-markowitz-portfolio-risk",
];

const REQUIRED_PANEL_GUIDE_KEYS = {
  "ecommerce-cohort-survival": [
    "bi-c1-trend",
    "bi-c1-cat",
    "bi-c1-ch-donut",
    "bi-c1-treemap",
    "bi-c1-tbl-sales",
    "bi-c1-survival",
    "bi-c1-rfm",
    "bi-c1-funnel",
    "bi-c1-tbl-rfm",
    "bi-c1-heatmap",
    "bi-c1-ltv-cac",
    "bi-c1-region",
    "bi-c1-tbl-econ",
  ],
  "ab-testing-bayesian-cuped": [
    "bi-c2-compare",
    "bi-c2-posterior",
    "bi-c2-gauge",
    "bi-c2-tbl-summary",
    "bi-c2-seg-bar",
    "bi-c2-lift-div",
    "bi-c2-tbl-segments",
    "bi-c2-power",
    "bi-c2-cuped",
    "bi-c2-tbl-guardrail",
  ],
  "fintech-credit-risk-cutoff": [
    "bi-c3-decile-dr",
    "bi-c3-decile-vol",
    "bi-c3-tbl-decile",
    "bi-c3-iv",
    "bi-c3-roc",
    "bi-c3-risk-matrix",
    "bi-c3-tbl-iv",
    "bi-c3-profit-live",
    "bi-c3-tbl-cutoff",
  ],
  "idx-markowitz-portfolio-risk": [
    "bi-c4-nav",
    "bi-c4-mret",
    "bi-c4-tbl-strategy",
    "bi-c4-frontier",
    "bi-c4-mc-bars",
    "bi-c4-ewma",
    "bi-c4-dd",
    "bi-c4-alloc-bar",
    "bi-c4-alloc-treemap",
    "bi-c4-ticker-ret",
    "bi-c4-corr",
    "bi-c4-tbl-ticker",
  ],
};

const JS_BUNDLE_PREFIX = "window.PORTFOLIO_DATA = ";
const MIN_VENDOR_CHARTJS_BYTES = 150 * 1024;

/**
 * Recursively collect files inside a directory while honoring optional skip predicates.
 * @param {string} dirPath
 * @param {(fullPath: string, name: string, isDir: boolean) => boolean} [shouldInclude]
 * @returns {string[]}
 */
function walkFiles(dirPath, shouldInclude = () => true) {
  if (!fs.existsSync(dirPath)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    const isDir = entry.isDirectory();
    if (!shouldInclude(fullPath, entry.name, isDir)) continue;
    if (isDir) {
      results.push(...walkFiles(fullPath, shouldInclude));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

/**
 * Construct forbidden phone detection regex dynamically from ASCII codepoints so this file
 * never embeds literal phone digits or regional prefixes that could cause false positives.
 * @returns {RegExp}
 */
function buildForbiddenPhoneRegex() {
  const decode = (codes) => String.fromCharCode(...codes);
  const plus62 = decode([43, 54, 50]);
  const opA = decode([56, 50, 50]);
  const opB = decode([56, 53, 49]);
  const segA1 = decode([51, 52, 53, 52]);
  const segA2 = decode([51, 52, 48, 55]);
  const segB1 = decode([57, 56, 51, 50]);
  const segB2 = decode([51, 52, 48, 50]);

  const escapedPrefix = plus62.replace("+", "\\+");
  const sep = "[\\s\\-]?";
  const regex = new RegExp(
    `(?:${escapedPrefix}\\s*(?:${opA}|${opB})|${opA}${sep}${segA1}${sep}${segA2}|${opB}${sep}${segB1}${sep}${segB2})`
  );

  // Self-verify dynamic regex catches hyphenated, compact, and +62 variants without literal strings.
  assert.equal(regex.test([opA, segA1, segA2].join("-")), true, "Phone regex self-check failed (hyphen A)");
  assert.equal(regex.test([opA, segA1, segA2].join("")), true, "Phone regex self-check failed (compact A)");
  assert.equal(regex.test([opB, segB1, segB2].join("-")), true, "Phone regex self-check failed (hyphen B)");
  assert.equal(regex.test([opB, segB1, segB2].join("")), true, "Phone regex self-check failed (compact B)");
  assert.equal(regex.test(`${plus62} ${opA}`), true, "Phone regex self-check failed (+62 A)");
  assert.equal(regex.test(`${plus62} ${opB}`), true, "Phone regex self-check failed (+62 B)");
  return regex;
}

/**
 * Verify all required static assets and vendored Chart.js bundle exist with expected sizes.
 */
function checkRequiredFilesExist() {
  for (const relPath of REQUIRED_FILES) {
    const absPath = path.join(REPO_ROOT, relPath);
    assert.equal(fs.existsSync(absPath), true, `Missing required file: ${relPath}`);
    const stat = fs.statSync(absPath);
    assert.equal(stat.isFile(), true, `Expected regular file at: ${relPath}`);
    assert.ok(stat.size > 0, `Required file must be non-empty: ${relPath}`);
  }

  const chartJsPath = path.join(REPO_ROOT, "js/vendor/chart.umd.min.js");
  const chartJsSize = fs.statSync(chartJsPath).size;
  assert.ok(
    chartJsSize > MIN_VENDOR_CHARTJS_BYTES,
    `Vendored Chart.js too small (${chartJsSize} bytes <= ${MIN_VENDOR_CHARTJS_BYTES})`
  );

  for (const relFont of LOCAL_FONT_FILES) {
    const absFont = path.join(REPO_ROOT, relFont);
    const buf = fs.readFileSync(absFont);
    assert.ok(buf.length > 5000, `Local font ${relFont} unexpectedly small (${buf.length} bytes)`);
    assert.equal(buf.subarray(0, 4).toString("ascii"), "wOF2", `Local font ${relFont} missing wOF2 header`);
  }
}

/**
 * Verify every local relative src= and href= in HTML pages resolves to an existing file on disk.
 */
function checkHtmlAssetLinks() {
  const attrRegex = /(?:^|\s)(?:src|href)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
  const skipPrefixes = ["http://", "https://", "mailto:", "tel:", "data:", "javascript:", "//"];

  for (const htmlFile of ["index.html", "case-study.html"]) {
    const htmlContent = fs.readFileSync(path.join(REPO_ROOT, htmlFile), "utf8");
    let match;
    while ((match = attrRegex.exec(htmlContent)) !== null) {
      const rawRef = (match[1] ?? match[2] ?? "").trim();
      if (!rawRef || rawRef.startsWith("#")) continue;
      const lowerRef = rawRef.toLowerCase();
      if (skipPrefixes.some((prefix) => lowerRef.startsWith(prefix))) continue;

      const cleanRel = rawRef.split("#")[0].split("?")[0];
      if (!cleanRel) continue;

      const resolved = path.resolve(REPO_ROOT, cleanRel);
      const isInsideRepo =
        resolved === REPO_ROOT || resolved.startsWith(REPO_ROOT + path.sep);

      assert.ok(
        isInsideRepo,
        `${htmlFile} references disallowed path outside portfolio-da/: ${rawRef}`
      );
      assert.equal(
        fs.existsSync(resolved) && fs.statSync(resolved).isFile(),
        true,
        `${htmlFile} references missing local target: ${rawRef} (resolved: ${resolved})`
      );
    }
  }
}

/**
 * Verify all profile media, CV PDF, and all 10 certificate assets + https verify URLs.
 * @param {object} bundle
 */
function checkPortfolioAssetsAndCertificates(bundle) {
  assert.ok(bundle && typeof bundle === "object", "Portfolio bundle must be an object");
  const profile = bundle.profile;
  assert.ok(profile && typeof profile === "object", "Missing profile section");

  const expectedProfileAssets = [
    ["avatar", "assets/foto.jpg"],
    ["favicon", "assets/favicon.png"],
    ["cv_url", "assets/cv-fatkhul-barri.pdf"],
  ];
  for (const [key, expectedPath] of expectedProfileAssets) {
    assert.equal(profile[key], expectedPath, `Expected profile.${key} === ${expectedPath}`);
    const absPath = path.join(REPO_ROOT, profile[key]);
    assert.equal(
      fs.existsSync(absPath) && fs.statSync(absPath).isFile() && fs.statSync(absPath).size > 0,
      true,
      `Missing or empty profile asset profile.${key}: ${profile[key]}`
    );
  }

  assert.equal(
    profile.creative_portfolio_url,
    "https://barri.my.id/",
    `Expected profile.creative_portfolio_url === https://barri.my.id/, found ${profile.creative_portfolio_url}`
  );

  const certs = bundle.certificates;
  assert.ok(Array.isArray(certs), "certificates must be an array");
  assert.equal(certs.length, 10, `Expected exactly 10 certificates, found ${certs.length}`);

  for (const cert of certs) {
    assert.ok(
      typeof cert.image === "string" && cert.image.startsWith("assets/certs/"),
      `Certificate ${cert.id} image must reside under assets/certs/: ${cert.image}`
    );
    const imgPath = path.join(REPO_ROOT, cert.image);
    assert.equal(
      fs.existsSync(imgPath) && fs.statSync(imgPath).isFile() && fs.statSync(imgPath).size > 0,
      true,
      `Missing or empty certificate image for ${cert.id}: ${cert.image}`
    );
    assert.ok(
      typeof cert.verify_url === "string" && cert.verify_url.startsWith("https://"),
      `Certificate ${cert.id} verify_url must start with https://: ${cert.verify_url}`
    );
  }
}

/**
 * Verify zero external CDN runtime dependencies across HTML, CSS, and first-party JS files.
 */
function checkZeroExternalCdns() {
  const filesToInspect = [
    path.join(REPO_ROOT, "index.html"),
    path.join(REPO_ROOT, "case-study.html"),
    ...walkFiles(path.join(REPO_ROOT, "css"), (_full, name, isDir) => (isDir ? true : name.endsWith(".css"))),
    ...walkFiles(path.join(REPO_ROOT, "js"), (_full, name, isDir) => (isDir ? name !== "vendor" : name.endsWith(".js"))),
  ];

  const forbiddenPatterns = [
    { label: "https://cdn.", regex: /https?:\/\/cdn\./i },
    { label: "Google Fonts", regex: /fonts\.(?:googleapis|gstatic)\.com/i },
    { label: "External CDN host", regex: /(?:cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com)/i },
    { label: "External <script src>", regex: /<script[^>]+src\s*=\s*["']https?:\/\//i },
    { label: "External <link href>", regex: /<link[^>]+href\s*=\s*["']https?:\/\//i },
    { label: "External CSS @import", regex: /@import\s+(?:url\()?["']?https?:\/\//i },
    { label: "External CSS url()", regex: /url\(\s*["']?https?:\/\//i },
  ];

  for (const filePath of filesToInspect) {
    const content = fs.readFileSync(filePath, "utf8");
    const relPath = path.relative(REPO_ROOT, filePath);
    for (const { label, regex } of forbiddenPatterns) {
      assert.equal(
        regex.test(content),
        false,
        `Forbidden external CDN dependency (${label}) found in ${relPath}`
      );
    }
  }
}

/**
 * Scan repository web, data, docs, and pipeline files for forbidden phone number leaks.
 */
function checkPrivacyAcrossRepo() {
  const forbiddenPhoneRegex = buildForbiddenPhoneRegex();
  const textExtensions = new Set([".html", ".css", ".js", ".json", ".md", ".py", ".sql", ".txt", ".csv"]);

  const scanTargets = [
    path.join(REPO_ROOT, "index.html"),
    path.join(REPO_ROOT, "case-study.html"),
    path.join(REPO_ROOT, "README.md"),
    path.join(REPO_ROOT, "CODING_STANDARDS.md"),
    ...walkFiles(path.join(REPO_ROOT, "css")),
    ...walkFiles(path.join(REPO_ROOT, "js"), (_full, name, isDir) => !(isDir && name === "vendor")),
    ...walkFiles(
      path.join(REPO_ROOT, "data"),
      (_full, name, isDir) => !isDir && (name.endsWith(".json") || name.endsWith(".js") || name.endsWith(".csv"))
    ),
    ...walkFiles(path.join(REPO_ROOT, "docs")),
    ...walkFiles(path.join(REPO_ROOT, "workflows")),
    ...walkFiles(path.join(REPO_ROOT, "pipelines"), (full, name, isDir) => {
      if (isDir) return name !== "__pycache__";
      return textExtensions.has(path.extname(full).toLowerCase());
    }),
  ];

  assert.ok(scanTargets.length >= 25, `Privacy scan collected unexpectedly few files: ${scanTargets.length}`);
  assert.equal(
    scanTargets.some((p) => path.basename(p) === "CODING_STANDARDS.md"),
    true,
    "Privacy scan must include CODING_STANDARDS.md"
  );
  assert.equal(
    scanTargets.some((p) => path.basename(p) === "idx_prices_snapshot.csv"),
    true,
    "Privacy scan must include data/*.csv files"
  );

  for (const filePath of scanTargets) {
    const content = fs.readFileSync(filePath, "utf8");
    const relPath = path.relative(REPO_ROOT, filePath);
    assert.equal(
      forbiddenPhoneRegex.test(content),
      false,
      `Privacy violation: forbidden phone pattern detected in ${relPath}`
    );
  }
}

/**
 * Recursively verify all numbers in a parsed JSON object are finite and no string is "NaN"/"Infinity".
 * @param {unknown} value
 * @param {string} currentPath
 */
function assertFiniteValues(value, currentPath = "bundle") {
  if (typeof value === "number") {
    assert.equal(Number.isFinite(value), true, `Non-finite number at ${currentPath}`);
    return;
  }
  if (typeof value === "string") {
    assert.equal(
      /^(?:NaN|-?Infinity)$/.test(value.trim()),
      false,
      `Forbidden NaN/Infinity string token at ${currentPath}: ${value}`
    );
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => assertFiniteValues(item, `${currentPath}[${idx}]`));
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      assertFiniteValues(item, `${currentPath}.${key}`);
    }
  }
}

/**
 * Verify portfolio_data.json and portfolio_data.js parity, finite numerics, and 4 case contracts.
 * @returns {object}
 */
function checkJsonAndJsBundleParity() {
  const jsonPath = path.join(REPO_ROOT, "data/portfolio_data.json");
  const jsPath = path.join(REPO_ROOT, "data/portfolio_data.js");

  const jsonText = fs.readFileSync(jsonPath, "utf8");
  const jsText = fs.readFileSync(jsPath, "utf8");

  assert.equal(
    jsText.startsWith(JS_BUNDLE_PREFIX),
    true,
    `data/portfolio_data.js must start with ${JSON.stringify(JS_BUNDLE_PREFIX)}`
  );

  const strippedJs = jsText.slice(JS_BUNDLE_PREFIX.length).trimEnd();
  assert.equal(strippedJs.endsWith(";"), true, "data/portfolio_data.js must end with a semicolon");

  const parsedJson = JSON.parse(jsonText);
  const parsedJs = JSON.parse(strippedJs.slice(0, -1));
  assert.deepStrictEqual(parsedJs, parsedJson, "portfolio_data.js payload diverges from portfolio_data.json");

  const jsonBytes = Buffer.byteLength(jsonText, "utf8");
  assert.ok(
    jsonBytes < 450 * 1024,
    `data/portfolio_data.json exceeds 450 KB budget (${jsonBytes} bytes)`
  );

  assertFiniteValues(parsedJson);

  const cases = parsedJson.case_studies;
  assert.ok(Array.isArray(cases) && cases.length === 4, "Expected exactly 4 case studies in bundle");
  assert.deepStrictEqual(
    cases.map((c) => c.slug),
    REQUIRED_CASE_SLUGS,
    "Case study slugs or ordering mismatch"
  );

  for (const cs of cases) {
    assert.ok(Array.isArray(cs.kpis) && cs.kpis.length > 0, `Empty KPIs in case ${cs.slug}`);
    assert.ok(
      cs.charts && typeof cs.charts === "object" && Object.keys(cs.charts).length > 0,
      `Empty charts in case ${cs.slug}`
    );
    assert.ok(
      typeof cs.data_provenance === "string" && cs.data_provenance.trim().length > 0,
      `Missing data_provenance in case ${cs.slug}`
    );
    checkCaseDashboardContract(cs);
  }

  return parsedJson;
}

/**
 * Verify every case study includes a real, populated cross-filter `dashboard` object.
 * @param {object} cs
 */
function checkCaseDashboardContract(cs) {
  const dash = cs.dashboard;
  assert.ok(
    dash && typeof dash === "object" && !Array.isArray(dash) && Object.keys(dash).length > 0,
    `Missing or empty dashboard object in case ${cs.slug}`
  );
  assert.ok(
    dash.total_records && typeof dash.total_records === "object" && Object.keys(dash.total_records).length > 0,
    `Missing dashboard.total_records in case ${cs.slug}`
  );
  for (const [recKey, recVal] of Object.entries(dash.total_records)) {
    assert.ok(
      typeof recVal === "number" && Number.isFinite(recVal) && recVal > 0,
      `Expected positive finite dashboard.total_records.${recKey} in case ${cs.slug}`
    );
  }

  if (cs.slug === "ecommerce-cohort-survival") {
    assert.ok(Array.isArray(dash.channels) && dash.channels.length === 4, "Case 1 dashboard.channels must have 4 entries");
    assert.ok(Array.isArray(dash.quarters) && dash.quarters.length === 4, "Case 1 dashboard.quarters must have 4 entries");
    assert.ok(Array.isArray(dash.categories) && dash.categories.length === 5, "Case 1 dashboard.categories must have 5 entries");
    assert.ok(Array.isArray(dash.fact_channel_quarter_cat) && dash.fact_channel_quarter_cat.length > 0, "Case 1 missing fact_channel_quarter_cat rows");
    assert.ok(Array.isArray(dash.monthly_by_channel) && dash.monthly_by_channel.length > 0, "Case 1 missing monthly_by_channel rows");
    assert.ok(Array.isArray(dash.rfm_by_channel) && dash.rfm_by_channel.length > 0, "Case 1 missing rfm_by_channel rows");
    assert.ok(Array.isArray(dash.region_summary) && dash.region_summary.length > 0, "Case 1 missing region_summary rows");
    assert.ok(dash.benchmarks && typeof dash.benchmarks === "object", "Case 1 missing dashboard.benchmarks");
    assert.ok(
      Array.isArray(dash.funnel_by_channel) && dash.funnel_by_channel.length === 4,
      "Case 1 dashboard.funnel_by_channel must have exactly 4 rows"
    );
    let funnelCustomersTotal = 0;
    for (const row of dash.funnel_by_channel) {
      assert.ok(typeof row.channel === "string" && row.channel.length > 0, "Case 1 funnel_by_channel row missing channel");
      const seq = [row.customers, row.buyers_1plus, row.buyers_2plus, row.buyers_3plus, row.buyers_5plus];
      for (const n of seq) {
        assert.ok(typeof n === "number" && Number.isFinite(n) && n >= 0, `Invalid funnel count in ${row.channel}`);
      }
      assert.ok(
        seq[0] >= seq[1] && seq[1] >= seq[2] && seq[2] >= seq[3] && seq[3] >= seq[4] && seq[4] >= 0,
        `Non-monotonic funnel_by_channel counts in ${row.channel}: ${JSON.stringify(seq)}`
      );
      funnelCustomersTotal += row.customers;
    }
    assert.equal(
      funnelCustomersTotal,
      dash.total_records.customers,
      `Case 1 funnel_by_channel customers sum (${funnelCustomersTotal}) !== total_records.customers (${dash.total_records.customers})`
    );
  } else if (cs.slug === "ab-testing-bayesian-cuped") {
    assert.ok(Array.isArray(dash.devices) && dash.devices.length === 2, "Case 2 dashboard.devices must have 2 entries");
    assert.ok(Array.isArray(dash.spend_tiers) && dash.spend_tiers.length === 3, "Case 2 dashboard.spend_tiers must have 3 entries");
    assert.ok(dash.spend_tier_bounds && typeof dash.spend_tier_bounds === "object", "Case 2 missing dashboard.spend_tier_bounds");
    assert.ok(Array.isArray(dash.fact_device_tier_variant) && dash.fact_device_tier_variant.length > 0, "Case 2 missing fact_device_tier_variant rows");
    assert.ok(dash.guardrails && typeof dash.guardrails === "object", "Case 2 missing dashboard.guardrails");
  } else if (cs.slug === "fintech-credit-risk-cutoff") {
    assert.ok(Array.isArray(dash.past_due_groups) && dash.past_due_groups.length === 3, "Case 3 dashboard.past_due_groups must have 3 entries");
    assert.ok(Array.isArray(dash.risk_bands) && dash.risk_bands.length === 3, "Case 3 dashboard.risk_bands must have 3 entries");
    assert.ok(Array.isArray(dash.holdout_cells) && dash.holdout_cells.length > 0, "Case 3 missing holdout_cells rows");
    assert.ok(dash.unit_economics && typeof dash.unit_economics === "object", "Case 3 missing dashboard.unit_economics");
  } else if (cs.slug === "idx-markowitz-portfolio-risk") {
    assert.ok(Array.isArray(dash.years) && dash.years.includes("all"), "Case 4 dashboard.years must include 'all'");
    assert.ok(Array.isArray(dash.capital_presets_idr) && dash.capital_presets_idr.length >= 4, "Case 4 missing capital_presets_idr");
    assert.ok(dash.yearly_strategy_metrics && dash.yearly_strategy_metrics.all, "Case 4 missing yearly_strategy_metrics.all");
    for (const strat of ["min_variance", "max_sharpe", "equal_weight"]) {
      assert.ok(dash.yearly_strategy_metrics.all[strat], `Case 4 missing yearly_strategy_metrics.all.${strat}`);
    }
    assert.ok(
      dash.yearly_ticker_metrics && Array.isArray(dash.yearly_ticker_metrics.all) && dash.yearly_ticker_metrics.all.length === 6,
      "Case 4 missing 6-ticker yearly_ticker_metrics.all"
    );
    assert.ok(Array.isArray(dash.monthly_nav_series) && dash.monthly_nav_series.length > 0, "Case 4 missing monthly_nav_series rows");
    const corr = dash.correlation_matrix;
    assert.ok(corr && typeof corr === "object", "Case 4 missing dashboard.correlation_matrix");
    assert.ok(Array.isArray(corr.tickers) && corr.tickers.length === 6, "Case 4 correlation_matrix.tickers must have 6 entries");
    assert.ok(Array.isArray(corr.matrix) && corr.matrix.length === 6, "Case 4 correlation_matrix.matrix must be 6x6");
    for (let i = 0; i < 6; i++) {
      assert.ok(Array.isArray(corr.matrix[i]) && corr.matrix[i].length === 6, `Case 4 correlation_matrix row ${i} must have length 6`);
      assert.equal(corr.matrix[i][i], 1.0, `Case 4 correlation_matrix diagonal [${i}][${i}] must equal 1.0`);
      for (let j = 0; j < 6; j++) {
        const val = corr.matrix[i][j];
        assert.ok(typeof val === "number" && Number.isFinite(val) && val >= -1 && val <= 1, `Case 4 correlation_matrix[${i}][${j}] out of [-1,1]`);
        assert.equal(val, corr.matrix[j][i], `Case 4 correlation_matrix not symmetric at [${i}][${j}]`);
      }
    }
  }
}

/**
 * Recursively verify that NO string anywhere inside `infographic_copy` contains digits (0-9).
 * @param {unknown} value
 * @param {string} currentPath
 */
function assertZeroDigitsDeep(value, currentPath) {
  if (typeof value === "string") {
    assert.equal(
      /\d/.test(value),
      false,
      `Forbidden digit found inside infographic_copy at ${currentPath}: ${JSON.stringify(value)}`
    );
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => assertZeroDigitsDeep(item, `${currentPath}[${idx}]`));
    return;
  }
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      assertZeroDigitsDeep(v, `${currentPath}.${k}`);
    }
  }
}

/**
 * Verify interactive DOM/JS markers (Case 3 cutoff slider, theme toggle) and first-party JS syntax.
 */
function checkInteractiveMarkersAndJsSyntax() {
  const indexHtml = fs.readFileSync(path.join(REPO_ROOT, "index.html"), "utf8");
  const caseHtml = fs.readFileSync(path.join(REPO_ROOT, "case-study.html"), "utf8");
  const tokensCss = fs.readFileSync(path.join(REPO_ROOT, "css/tokens.css"), "utf8");
  const dataLoaderJs = fs.readFileSync(path.join(REPO_ROOT, "js/data-loader.js"), "utf8");
  const i18nJs = fs.readFileSync(path.join(REPO_ROOT, "js/i18n.js"), "utf8");
  const i18nCasesAJs = fs.readFileSync(path.join(REPO_ROOT, "js/i18n-cases-a.js"), "utf8");
  const i18nCasesBJs = fs.readFileSync(path.join(REPO_ROOT, "js/i18n-cases-b.js"), "utf8");
  const chartsJs = fs.readFileSync(path.join(REPO_ROOT, "js/charts.js"), "utf8");
  const dashboardJs = fs.readFileSync(path.join(REPO_ROOT, "js/dashboard.js"), "utf8");
  const infographicJs = fs.readFileSync(path.join(REPO_ROOT, "js/infographic.js"), "utf8");
  const appJs = fs.readFileSync(path.join(REPO_ROOT, "js/app.js"), "utf8");
  const caseViewerJs = fs.readFileSync(path.join(REPO_ROOT, "js/case-viewer.js"), "utf8");

  // Validate JavaScript syntax across all first-party frontend scripts without executing DOM code.
  for (const [relPath, src] of [
    ["js/data-loader.js", dataLoaderJs],
    ["js/i18n.js", i18nJs],
    ["js/i18n-cases-a.js", i18nCasesAJs],
    ["js/i18n-cases-b.js", i18nCasesBJs],
    ["js/charts.js", chartsJs],
    ["js/dashboard.js", dashboardJs],
    ["js/infographic.js", infographicJs],
    ["js/app.js", appJs],
    ["js/case-viewer.js", caseViewerJs],
  ]) {
    new vm.Script(src, { filename: relPath });
  }

  // Verify js/dashboard.js loads cleanly in a VM context and exposes window.PortfolioDashboard API.
  const dashboardCtx = { window: null, globalThis: null, console };
  dashboardCtx.window = dashboardCtx;
  dashboardCtx.globalThis = dashboardCtx;
  vm.runInNewContext(dashboardJs, dashboardCtx, { filename: "js/dashboard.js" });
  assert.ok(
    dashboardCtx.PortfolioDashboard && typeof dashboardCtx.PortfolioDashboard.mount === "function",
    "js/dashboard.js must expose window.PortfolioDashboard.mount()"
  );
  assert.equal(
    typeof dashboardCtx.PortfolioDashboard.unmount,
    "function",
    "js/dashboard.js must expose window.PortfolioDashboard.unmount()"
  );
  assert.equal(
    typeof dashboardCtx.PortfolioDashboard.getState,
    "function",
    "js/dashboard.js must expose window.PortfolioDashboard.getState()"
  );

  // Verify js/infographic.js loads cleanly in a VM context and exposes window.PortfolioInfographic API.
  const infographicCtx = { window: null, globalThis: null, console };
  infographicCtx.window = infographicCtx;
  infographicCtx.globalThis = infographicCtx;
  vm.runInNewContext(infographicJs, infographicCtx, { filename: "js/infographic.js" });
  assert.ok(
    infographicCtx.PortfolioInfographic && typeof infographicCtx.PortfolioInfographic.render === "function",
    "js/infographic.js must expose window.PortfolioInfographic.render()"
  );
  assert.equal(
    typeof infographicCtx.PortfolioInfographic.destroy,
    "function",
    "js/infographic.js must expose window.PortfolioInfographic.destroy()"
  );

  // Light/Dark theme toggle & EN/ID language toggle wired on both index.html and case-study.html.
  assert.match(indexHtml, /id\s*=\s*["']theme-toggle["']/, "index.html missing #theme-toggle");
  assert.match(caseHtml, /id\s*=\s*["']theme-toggle["']/, "case-study.html missing #theme-toggle");
  assert.match(indexHtml, /id\s*=\s*["']lang-toggle["']/, "index.html missing #lang-toggle");
  assert.match(caseHtml, /id\s*=\s*["']lang-toggle["']/, "case-study.html missing #lang-toggle");
  assert.match(dataLoaderJs, /function\s+initThemeToggle\s*\(/, "js/data-loader.js missing initThemeToggle");
  assert.match(i18nJs, /function\s+initLangToggle\s*\(/, "js/i18n.js missing initLangToggle");
  assert.match(appJs, /initThemeToggle\s*\(\s*document\.getElementById\(\s*["']theme-toggle["']\s*\)/, "js/app.js missing #theme-toggle wiring");
  assert.match(caseViewerJs, /initThemeToggle\s*\(\s*document\.getElementById\(\s*["']theme-toggle["']\s*\)/, "js/case-viewer.js missing #theme-toggle wiring");
  assert.match(appJs, /initLangToggle\s*\(\s*document\.getElementById\(\s*["']lang-toggle["']\s*\)/, "js/app.js missing #lang-toggle wiring");
  assert.match(caseViewerJs, /initLangToggle\s*\(\s*document\.getElementById\(\s*["']lang-toggle["']\s*\)/, "js/case-viewer.js missing #lang-toggle wiring");

  // Light White & Cobalt Blue + Calm Matte Obsidian Dark Mode tokens enforced.
  assert.match(tokensCss, /#015FCC/i, "css/tokens.css missing Cobalt primary token #015FCC");
  assert.match(tokensCss, /#0E1117/i, "css/tokens.css missing Matte Obsidian dark background token #0E1117");

  // Regression test: clicking EN->ID toggle on a project URL containing ?lang=en must switch active language to "id".
  const i18nCtx = {
    window: null,
    globalThis: null,
    console,
    URL,
    URLSearchParams,
    location: { search: "?id=ecommerce-cohort-survival&lang=en", pathname: "/case-study.html", hash: "" },
    localStorage: {
      _map: new Map(),
      getItem(k) { return this._map.has(k) ? this._map.get(k) : null; },
      setItem(k, v) { this._map.set(k, String(v)); },
    },
  };
  i18nCtx.window = i18nCtx;
  i18nCtx.globalThis = i18nCtx;
  vm.runInNewContext(i18nJs, i18nCtx, { filename: "js/i18n.js" });
  vm.runInNewContext(i18nCasesAJs, i18nCtx, { filename: "js/i18n-cases-a.js" });
  vm.runInNewContext(i18nCasesBJs, i18nCtx, { filename: "js/i18n-cases-b.js" });
  assert.equal(i18nCtx.PortfolioI18n.getActiveLang(), "en", "Initial ?lang=en should resolve to en");
  i18nCtx.PortfolioI18n.applyLang("id");
  assert.equal(
    i18nCtx.PortfolioI18n.getActiveLang(),
    "id",
    "applyLang('id') must override initial ?lang=en query parameter on case-study pages"
  );
  for (const slug of REQUIRED_CASE_SLUGS) {
    const enCase = i18nCtx.PortfolioI18n.getCaseContent(slug, "en");
    const idCase = i18nCtx.PortfolioI18n.getCaseContent(slug, "id");
    assert.ok(enCase && idCase, `Missing EN/ID case content for ${slug}`);
    assert.notEqual(idCase.title, enCase.title, `Expected translated ID title for ${slug}`);

    for (const [langCode, locCase] of [
      ["en", enCase],
      ["id", idCase],
    ]) {
      assert.ok(
        typeof locCase.card_hook === "string" && locCase.card_hook.trim().length > 0,
        `Missing ${langCode} card_hook for ${slug}`
      );
      assert.ok(
        typeof locCase.dashboard_badge === "string" && locCase.dashboard_badge.trim().length > 0,
        `Missing ${langCode} dashboard_badge for ${slug}`
      );
      assert.ok(locCase.background_story && typeof locCase.background_story === "object", `Missing ${langCode} background_story for ${slug}`);
      for (const bgKey of ["situation", "challenge", "business_impact", "objective"]) {
        assert.ok(
          typeof locCase.background_story[bgKey] === "string" && locCase.background_story[bgKey].trim().length > 0,
          `Missing ${langCode} background_story.${bgKey} for ${slug}`
        );
      }
      assert.ok(
        Array.isArray(locCase.problem_questions) && locCase.problem_questions.length >= 3,
        `Expected >=3 ${langCode} problem_questions for ${slug}`
      );
      for (const pq of locCase.problem_questions) {
        assert.ok(pq.code && pq.question && pq.why_it_matters, `Incomplete ${langCode} problem_questions item in ${slug}`);
      }
      assert.ok(
        Array.isArray(locCase.data_prep_steps) && locCase.data_prep_steps.length >= 3,
        `Expected >=3 ${langCode} data_prep_steps for ${slug}`
      );
      for (const dp of locCase.data_prep_steps) {
        assert.ok(dp.title && dp.detail, `Incomplete ${langCode} data_prep_steps item in ${slug}`);
      }
      assert.ok(
        Array.isArray(locCase.key_findings) && locCase.key_findings.length >= 3,
        `Expected >=3 ${langCode} key_findings for ${slug}`
      );
      for (const kf of locCase.key_findings) {
        assert.ok(
          kf.question_ref && kf.title && kf.metric_badge && kf.explanation && kf.business_meaning,
          `Incomplete ${langCode} key_findings item in ${slug}`
        );
      }
      assert.ok(
        Array.isArray(locCase.action_plan) && locCase.action_plan.length >= 3,
        `Expected >=3 ${langCode} action_plan items for ${slug}`
      );
      for (const ap of locCase.action_plan) {
        assert.ok(
          ap.priority && ap.title && ap.action && ap.expected_impact && ap.owner,
          `Incomplete ${langCode} action_plan item in ${slug}`
        );
      }
      assert.ok(locCase.dashboard_copy && typeof locCase.dashboard_copy === "object", `Missing ${langCode} dashboard_copy for ${slug}`);
      assert.ok(
        typeof locCase.dashboard_copy.subtitle === "string" && locCase.dashboard_copy.subtitle.trim().length > 0,
        `Missing ${langCode} dashboard_copy.subtitle for ${slug}`
      );
      assert.ok(
        Array.isArray(locCase.dashboard_copy.tabs) && locCase.dashboard_copy.tabs.length === 3,
        `Expected exactly 3 ${langCode} dashboard_copy.tabs for ${slug}`
      );
      for (const tab of locCase.dashboard_copy.tabs) {
        assert.ok(tab.id && tab.label && tab.desc, `Incomplete ${langCode} dashboard_copy.tabs entry in ${slug}`);
      }
      assert.ok(
        locCase.dashboard_copy.filter_labels &&
          typeof locCase.dashboard_copy.filter_labels === "object" &&
          Object.keys(locCase.dashboard_copy.filter_labels).length > 0,
        `Missing ${langCode} dashboard_copy.filter_labels for ${slug}`
      );

      // Exact panel_guides contract (44 keys total per language: C1=13, C2=10, C3=9, C4=12).
      const expectedGuideKeys = REQUIRED_PANEL_GUIDE_KEYS[slug];
      const guides = locCase.dashboard_copy.panel_guides;
      assert.ok(
        guides && typeof guides === "object" && !Array.isArray(guides),
        `Missing ${langCode} dashboard_copy.panel_guides for ${slug}`
      );
      for (const guideKey of expectedGuideKeys) {
        const entry = guides[guideKey];
        assert.ok(entry && typeof entry === "object", `Missing ${langCode} panel_guides["${guideKey}"] in ${slug}`);
        assert.ok(
          typeof entry.how_to_read === "string" && entry.how_to_read.trim().length > 0,
          `Missing ${langCode} panel_guides["${guideKey}"].how_to_read in ${slug}`
        );
        assert.ok(
          typeof entry.look_for === "string" && entry.look_for.trim().length > 0,
          `Missing ${langCode} panel_guides["${guideKey}"].look_for in ${slug}`
        );
      }

      // Complete infographic_copy contract + STRICT zero-digit (/\d/) enforcement.
      const ig = locCase.infographic_copy;
      assert.ok(ig && typeof ig === "object" && !Array.isArray(ig), `Missing ${langCode} infographic_copy for ${slug}`);
      for (const igStrKey of [
        "title",
        "subtitle",
        "flow_title",
        "waffle_title",
        "waffle_caption",
        "waffle_unit",
        "compare_title",
        "compare_caption",
        "takeaway",
      ]) {
        assert.ok(
          typeof ig[igStrKey] === "string" && ig[igStrKey].trim().length > 0,
          `Missing ${langCode} infographic_copy.${igStrKey} for ${slug}`
        );
      }
      assert.ok(Array.isArray(ig.hero) && ig.hero.length === 3, `Expected 3 ${langCode} infographic_copy.hero items for ${slug}`);
      for (const h of ig.hero) {
        assert.ok(h.label && h.meaning, `Incomplete ${langCode} infographic_copy.hero item in ${slug}`);
      }
      assert.ok(Array.isArray(ig.flow_steps) && ig.flow_steps.length === 4, `Expected 4 ${langCode} infographic_copy.flow_steps for ${slug}`);
      for (const fsItem of ig.flow_steps) {
        assert.ok(fsItem.label && fsItem.note, `Incomplete ${langCode} infographic_copy.flow_steps item in ${slug}`);
      }
      const expectedWaffleGroups = slug === "idx-markowitz-portfolio-risk" ? 1 : 2;
      assert.ok(
        Array.isArray(ig.waffle_groups) && ig.waffle_groups.length === expectedWaffleGroups,
        `Expected ${expectedWaffleGroups} ${langCode} infographic_copy.waffle_groups for ${slug}`
      );
      for (const wg of ig.waffle_groups) {
        assert.ok(wg.label, `Incomplete ${langCode} infographic_copy.waffle_groups item in ${slug}`);
      }
      assert.ok(Array.isArray(ig.compare_items), `Expected array ${langCode} infographic_copy.compare_items for ${slug}`);
      for (const ci of ig.compare_items) {
        assert.ok(ci.label, `Incomplete ${langCode} infographic_copy.compare_items entry in ${slug}`);
      }
      assert.ok(Array.isArray(ig.concepts) && ig.concepts.length === 3, `Expected 3 ${langCode} infographic_copy.concepts for ${slug}`);
      for (const c of ig.concepts) {
        assert.ok(c.term && c.analogy && c.one_liner, `Incomplete ${langCode} infographic_copy.concepts item in ${slug}`);
      }
      assertZeroDigitsDeep(ig, `${langCode}.${slug}.infographic_copy`);
    }
  }

  // Zero B.Sc. / Bachelor of Mathematics degree labels across public web/bundle/README deliverables.
  const forbiddenDegreeRegex = /B\.Sc\.|Bachelor of Mathematics/i;
  for (const relPath of [
    "index.html",
    "case-study.html",
    "README.md",
    "data/portfolio_data.json",
    "data/portfolio_data.js",
    "js/i18n.js",
    "js/i18n-cases-a.js",
    "js/i18n-cases-b.js",
    "js/dashboard.js",
    "js/infographic.js",
    "js/app.js",
    "js/case-viewer.js",
  ]) {
    const content = fs.readFileSync(path.join(REPO_ROOT, relPath), "utf8");
    assert.equal(
      forbiddenDegreeRegex.test(content),
      false,
      `Forbidden B.Sc./Bachelor degree label detected in ${relPath}`
    );
  }

  // Interactive BI Dashboard Studio, Visual Infographic Summary, 7-part storytelling markers, and collapsed Technical Appendix.
  const dashScriptIdx = caseHtml.search(/<script[^>]+src\s*=\s*["']js\/dashboard\.js["'][^>]*>/i);
  const infographicScriptIdx = caseHtml.search(/<script[^>]+src\s*=\s*["']js\/infographic\.js["'][^>]*>/i);
  const viewerScriptIdx = caseHtml.search(/<script[^>]+src\s*=\s*["']js\/case-viewer\.js["'][^>]*>/i);
  assert.ok(dashScriptIdx !== -1, "case-study.html must load js/dashboard.js");
  assert.ok(infographicScriptIdx !== -1, "case-study.html must load js/infographic.js");
  assert.ok(viewerScriptIdx !== -1, "case-study.html must load js/case-viewer.js");
  assert.ok(
    dashScriptIdx < infographicScriptIdx && infographicScriptIdx < viewerScriptIdx,
    "case-study.html must load js/infographic.js strictly between js/dashboard.js and js/case-viewer.js"
  );
  assert.match(caseHtml, /id\s*=\s*["']sec-infographic["']/, "case-study.html missing #sec-infographic");
  assert.match(caseHtml, /id\s*=\s*["']case-infographic-mount["']/, "case-study.html missing #case-infographic-mount");
  assert.match(caseHtml, /href\s*=\s*["']#sec-infographic["']/, 'case-study.html missing jump link href="#sec-infographic"');
  assert.match(caseHtml, /id\s*=\s*["']bi-dashboard-mount["']/, "case-study.html missing #bi-dashboard-mount");
  assert.match(caseHtml, /id\s*=\s*["']case-jump-bar["']/, "case-study.html missing #case-jump-bar");
  for (const secId of [
    "sec-overview",
    "sec-infographic",
    "sec-background",
    "sec-data",
    "sec-dashboard",
    "sec-findings",
    "sec-recommendations",
    "sec-technical",
  ]) {
    assert.match(
      caseHtml,
      new RegExp(`id\\s*=\\s*["']${secId}["']`),
      `case-study.html missing section #${secId}`
    );
  }
  const techDetailsMatch = caseHtml.match(/<details\b[^>]*id\s*=\s*["']tech-appendix["'][^>]*>/i);
  assert.ok(techDetailsMatch, 'case-study.html missing <details id="tech-appendix">');
  assert.equal(
    /\bopen(?:\s*=|\s|>)/i.test(techDetailsMatch[0]),
    false,
    '<details id="tech-appendix"> must be collapsed by default (no open attribute)'
  );
  assert.match(caseViewerJs, /PortfolioDashboard\.mount\s*\(/, "js/case-viewer.js missing PortfolioDashboard.mount wiring");
  assert.match(caseViewerJs, /PortfolioInfographic\.render\s*\(/, "js/case-viewer.js missing PortfolioInfographic.render wiring");
  assert.match(dashboardJs, /id\s*:\s*["']bi-cutoff-slider["']/, "js/dashboard.js missing Case 3 #bi-cutoff-slider control");

  // Case 3 underwriting PD cutoff slider wired in case-study.html + js/case-viewer.js.
  assert.match(caseHtml, /id\s*=\s*["']explorer-container["']/, "case-study.html missing #explorer-container");
  assert.match(caseHtml, /js\/case-viewer\.js/, "case-study.html must load js/case-viewer.js");
  assert.match(caseViewerJs, /fintech-credit-risk-cutoff/, "js/case-viewer.js missing Case 3 slug handler");
  assert.match(caseViewerJs, /id\s*:\s*["']cutoff-slider["']/, "js/case-viewer.js missing #cutoff-slider control");
  assert.match(caseViewerJs, /for\s*:\s*["']cutoff-slider["']/, "js/case-viewer.js missing label for #cutoff-slider");
  assert.match(caseViewerJs, /sliderInput\.addEventListener\(\s*["']input["']/, "js/case-viewer.js missing input listener on cutoff slider");

  // Query string routing supports both ?id= and ?case= alias.
  assert.match(
    caseViewerJs,
    /params\.get\(\s*["']id["']\s*\)\s*\|\|\s*params\.get\(\s*["']case["']\s*\)/,
    "js/case-viewer.js must resolve ?id= and ?case= query aliases"
  );

  // Chart.js immediate resize snap and Case 3 profit headroom + theme-aware pill marker.
  assert.match(
    chartsJs,
    /transitions\s*:\s*\{\s*resize\s*:\s*\{\s*animation\s*:\s*\{\s*duration\s*:\s*0\s*\}\s*\}\s*\}/,
    "js/charts.js baseOptions missing instant resize transition"
  );
  assert.match(
    chartsJs,
    /grace\s*:\s*["']16%["']/,
    "js/charts.js renderCase3ProfitCurve missing y-axis 16% grace headroom"
  );
  assert.match(
    chartsJs,
    /withAlpha\(\s*palette\.bgSurface\s*,\s*0\.94\s*\)/,
    "js/charts.js renderCase3ProfitCurve missing surface-backed cutoff pill"
  );
}

function main() {
  checkRequiredFilesExist();
  checkHtmlAssetLinks();
  const bundle = checkJsonAndJsBundleParity();
  checkPortfolioAssetsAndCertificates(bundle);
  checkZeroExternalCdns();
  checkPrivacyAcrossRepo();
  checkInteractiveMarkersAndJsSyntax();
  console.log("ALL WEB SMOKE CHECKS PASSED");
}

main();
