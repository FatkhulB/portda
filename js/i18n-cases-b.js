/* Localized (EN / ID) case-study content for Case 3 (credit risk) and Case 4 (IDX portfolio risk).
 * Shape: PortfolioI18nCases[slug][lang] = CaseContent (see .superpowers/sdd/ui-contract.md).
 * No analytical numbers are hardcoded here beyond text copied from data/portfolio_data.json;
 * KPI values/deltas stay data-driven and only labels/details are localized.
 */
(function (global) {
  "use strict";

  global.PortfolioI18nCases = global.PortfolioI18nCases || {};

  /* ------------------------------------------------------------------ */
  /* Case 3 - Fintech credit risk scorecard & expected-profit cutoff     */
  /* ------------------------------------------------------------------ */
  global.PortfolioI18nCases["fintech-credit-risk-cutoff"] = {
    en: {
      title: "Fintech Credit Risk Scorecard & Expected Profit Cutoff Optimization",
      subtitle: "Zero-Leakage Laplace WoE/IV, BFGS Logistic PD & Economic Underwriting Thresholds",
      domain: "Fintech Credit Risk & Decision Science",
      business_problem:
        "A digital consumer lender needed to replace rigid rule-based rejections with an auditable Probability of Default (PD) scorecard and a profit-maximizing approval policy. Naive scorecards often leak information by binning or scaling before the train/test split, and they optimize AUC without tying decisions to loan-level interest margin and Loss Given Default (LGD). This pipeline fits WoE/IV on training data only and optimizes the economic cutoff on untouched holdout loans.",
      executive_summary:
        "Using a strictly zero-leakage 75/25 stratified split on 8,000 synthetic fintech applications, a Laplace-smoothed WoE/IV Logistic Regression scorecard reaches a holdout ROC-AUC of 0.809 (KS 46.0%, Gini 0.619). Setting the approval cutoff at PD <= 20.00% under an 18% margin and 70% LGD lifts expected holdout profit from Rp 3.26B to Rp 3.91B (+20.2%) while cutting realized NPL to 6.88%.",
      methodology_steps: [
        "Run a deterministic, seeded 75/25 stratified train/holdout split before any feature transformation, so no holdout information can leak into the model.",
        "Fit 5-bin quantile edges on continuous predictors and domain bins ('0', '1', '2+') on past_due_count using training data only, then compute Laplace-smoothed (+0.5) Weight of Evidence with a 'missing' fallback of 0.0, plus Information Value.",
        "Standardize the training WoE features with training-only mean/std and fit an L2-regularized Logistic Regression (lambda = 1.0) with SciPy BFGS and exact analytical gradients.",
        "Score the frozen pipeline on the untouched holdout set to measure Mann-Whitney ROC-AUC, the KS statistic, and 10-decile default-capture lift.",
        "Sweep 25 PD cutoffs between 5% and 45% under unit economics (margin r = 18%, LGD = 70%) to maximize Expected Profit versus the approve-all baseline."
      ],
      business_recommendations: [
        "Deploy the PD <= 20.00% automated underwriting cutoff: expected net profit rises from Rp 3.26B (approve-all) to Rp 3.91B (+Rp 658.07M, +20.2%) while still approving 80.0% of applicants.",
        "Auto-decline, or route the top risk decile (Decile 1 lift 3.94x, capturing 39.4% of defaults in 10% of volume) to collateralized micro-limits or manual verification instead of unsecured lending.",
        "Prioritize dti_ratio (IV = 0.533) and credit_utilization (IV = 0.462) in credit-bureau data ingestion, and enforce monthly PSI/IV drift checks against the frozen training WoE dictionary.",
        "Keep strict pre-split WoE governance, and recalibrate the break-even cutoff whenever funding-cost changes shift the interest margin (18%) or LGD (70%)."
      ],
      kpi_labels: [
        "Holdout ROC-AUC / KS",
        "Optimal PD Approval Cutoff",
        "Expected Holdout Portfolio Profit",
        "Top Information Value Feature"
      ],
      kpi_details: [
        "Evaluated only on untouched holdout loans; the two riskiest deciles capture over half of all defaults.",
        "Aligned with the unit-economics break-even PD; the cutoff sharply lowers the NPL ratio compared with approving everyone.",
        "Profit gain versus the approve-all baseline, measured on the holdout set under fixed margin and LGD assumptions.",
        "Laplace-smoothed WoE & IV fitted only on the training split, with a 0.0 fallback for unseen categories."
      ],
      tldr: {
        problem:
          "A digital lender was turning applicants away using rigid rules, without knowing which loans actually make money after defaults.",
        finding:
          "A transparent risk score ranks borrowers well on loans it never saw during training, and the profit-maximizing approval line sits close to the theoretical break-even point.",
        action:
          "Adopt the score-based approval cutoff, send the riskiest decile to manual or collateralized review, and recheck the cutoff whenever funding cost or loss assumptions change."
      },
      pipeline_flow: [
        {
          step: "01",
          title: "Data & Governance",
          detail: "Generate seeded synthetic applications and split train/holdout before any modeling to prevent leakage.",
          icon: "database"
        },
        {
          step: "02",
          title: "WoE/IV Scorecard",
          detail: "Bin features, compute Weight of Evidence on train only, and fit a regularized logistic PD model.",
          icon: "sigma"
        },
        {
          step: "03",
          title: "Holdout Validation",
          detail: "Measure ROC-AUC, KS, Gini and decile default capture on loans the model has never seen.",
          icon: "chart"
        },
        {
          step: "04",
          title: "Profit Cutoff",
          detail: "Sweep PD cutoffs under margin and LGD to pick the approval line that maximizes expected profit.",
          icon: "target"
        }
      ],
      dataset_profile: {
        summary:
          "Statistically calibrated synthetic benchmark, not real lender data. Applications are generated deterministically with a fixed random seed from distributions and default log-odds calibrated to typical Indonesian consumer-fintech underwriting attributes, so the results are fully reproducible but illustrate method rather than any real portfolio.",
        rows_label: "Synthetic loan applications",
        window_label: "Train / holdout split",
        source_note:
          "Source: pipelines/case3_credit_risk/generate_data.py (NumPy, fixed seed). Train/holdout assignment is stratified on default_flag and fixed before any modeling.",
        columns: [
          { name: "loan_id", type: "string", unit: "ID", meaning: "Unique synthetic application identifier." },
          { name: "dti_ratio", type: "float", unit: "ratio", meaning: "Monthly debt-to-income ratio of the applicant." },
          { name: "credit_utilization", type: "float", unit: "ratio", meaning: "Share of revolving credit limit currently in use." },
          { name: "income_monthly_idr", type: "float", unit: "IDR", meaning: "Monthly net income, log-normally distributed." },
          { name: "tenure_months", type: "integer", unit: "months", meaning: "Employment or platform tenure." },
          { name: "past_due_count", type: "integer", unit: "count", meaning: "Prior 12-month delinquency count (binned 0, 1, 2+)." },
          { name: "loan_amount_idr", type: "float", unit: "IDR", meaning: "Loan principal scaled to borrower income; used to weight profit." },
          { name: "default_flag", type: "binary", unit: "0 / 1", meaning: "Target: 1 if the loan defaulted within 12 months." },
          { name: "predicted_pd", type: "float", unit: "probability", meaning: "Model output on holdout loans: estimated Probability of Default." }
        ]
      },
      chart_guides: {
        profit_curve: {
          title: "Expected Profit vs PD Cutoff",
          caption: "Expected and realized holdout profit, approval rate and NPL across candidate PD approval cutoffs.",
          how_to_read:
            "Drag the PD cutoff slider to choose the maximum risk you accept. Loans with predicted PD at or below the cutoff are approved. Raising the cutoff approves more people but also admits riskier ones, so profit first climbs and then falls.",
          takeaway:
            "Profit peaks near the break-even idea: a loan is worth approving only while its expected interest income outweighs its expected loss given default. Beyond that point, extra approvals destroy value."
        },
        roc_curve: {
          title: "ROC Curve (Holdout)",
          caption: "True-positive vs false-positive rate on the untouched holdout set, with AUC and KS summarizing separation.",
          how_to_read:
            "Each point is a possible PD threshold. A curve that bows toward the top-left corner means the model catches many defaulters while wrongly flagging few good borrowers. The diagonal represents random guessing.",
          takeaway:
            "The curve sits well above the diagonal on data the model never trained on, which shows the scorecard ranks risk meaningfully rather than memorizing the training set."
        },
        feature_iv: {
          title: "Information Value by Feature",
          caption: "Train-only Information Value (IV) showing how strongly each predictor separates good from bad borrowers.",
          how_to_read:
            "Longer bars mean the feature separates defaulters from non-defaulters better. Higher IV indicates a stronger predictor, which is why leverage and utilization features are prioritized.",
          takeaway:
            "Debt burden and credit usage dominate the ranking, so data-quality monitoring and bureau ingestion should focus on them first."
        }
      },
      equation_guides: [
        {
          name: "Weight of Evidence & Information Value",
          intuition:
            "In business terms: WoE shows how much better or worse a group of borrowers repays than average, and IV adds this up to say how useful a feature is for ranking risk."
        },
        {
          name: "Regularized Logistic PD Model",
          intuition:
            "In business terms: the model converts a borrower's scored features into a default probability, with a penalty that keeps the scorecard stable and avoids overfitting."
        },
        {
          name: "AUC, KS & Gini",
          intuition:
            "In business terms: these metrics tell us how reliably the score puts risky borrowers above safe ones, independent of any single approval threshold."
        },
        {
          name: "Expected Profit & Break-Even PD",
          intuition:
            "In business terms: each approved loan earns interest if it repays and loses a share of principal if it defaults, so approval only makes sense while the default probability stays below the break-even point."
        }
      ],
      sql_guides: [
        {
          title: "Split Balance Audit",
          purpose: "Confirms train and holdout have similar default rates and sizes, proving the stratified split is fair."
        },
        {
          title: "Past-Due Bin Counts (WoE Inputs)",
          purpose: "Counts events and non-events per past-due bin on the train split only, the raw ingredients of WoE and IV."
        },
        {
          title: "Decile Default Capture",
          purpose: "Ranks holdout loans by predicted PD into ten buckets and shows how many defaults each bucket captures."
        }
      ],
      glossary: [
        { term: "PD (Probability of Default)", definition: "The model's estimate of how likely a borrower is to stop repaying within 12 months." },
        { term: "LGD (Loss Given Default)", definition: "The share of a loan that the lender loses when a borrower defaults." },
        { term: "WoE / IV", definition: "WoE measures how risky a group of borrowers is compared with average; IV sums this up to rate how useful a feature is." },
        { term: "ROC-AUC / KS / Gini", definition: "Scores of how well the model separates good from bad borrowers; higher means better ranking." },
        { term: "NPL (Non-Performing Loan)", definition: "The share of approved loans that end up in default." }
      ],
      limitations: [
        {
          title: "Synthetic calibration",
          detail: "Data is a seeded, statistically calibrated benchmark. Metrics demonstrate the method and do not describe any real lender's portfolio."
        },
        {
          title: "Static unit economics",
          detail: "Interest margin and LGD are fixed assumptions, and profit ignores funding cost shifts, fees, prepayment and recovery timing."
        },
        {
          title: "Single holdout snapshot",
          detail: "Results come from one stratified split without out-of-time validation, so stability across vintages is not yet demonstrated."
        },
        {
          title: "Production next steps",
          detail: "Add out-of-time testing, calibration checks, PSI drift monitoring, fairness review and challenger models before any live deployment."
        }
      ]
    },

    id: {
      title: "Scorecard Risiko Kredit Fintech & Optimasi Cutoff Profit Ekspektasi",
      subtitle: "Laplace WoE/IV Tanpa Kebocoran Data, PD Logistik BFGS & Ambang Underwriting Berbasis Ekonomi",
      domain: "Risiko Kredit Fintech & Ilmu Keputusan",
      business_problem:
        "Sebuah lender konsumer digital perlu mengganti penolakan berbasis aturan kaku dengan scorecard Probability of Default (PD, probabilitas gagal bayar) yang dapat diaudit, serta kebijakan persetujuan yang memaksimalkan profit. Scorecard yang naif sering mengalami kebocoran data karena binning atau penskalaan dilakukan sebelum pemisahan train/test, dan hanya mengoptimalkan AUC tanpa mengaitkan keputusan dengan margin bunga per pinjaman dan Loss Given Default (LGD, porsi pinjaman yang hilang saat gagal bayar). Pipeline ini mencocokkan WoE/IV hanya pada data latih dan mengoptimalkan cutoff ekonomi pada pinjaman holdout yang tidak tersentuh.",
      executive_summary:
        "Dengan pemisahan stratified 75/25 tanpa kebocoran data pada 8.000 aplikasi fintech sintetis, scorecard Logistic Regression berbasis WoE/IV dengan Laplace smoothing mencapai ROC-AUC holdout 0,809 (KS 46,0%, Gini 0,619). Menetapkan cutoff persetujuan pada PD <= 20,00% dengan margin 18% dan LGD 70% menaikkan ekspektasi profit holdout dari Rp 3,26 M menjadi Rp 3,91 M (+20,2%) sekaligus menekan NPL realisasi menjadi 6,88%.",
      methodology_steps: [
        "Lakukan pemisahan train/holdout stratified 75/25 yang deterministik (berbasis seed) sebelum transformasi fitur apa pun, sehingga tidak ada informasi holdout yang bocor ke model.",
        "Tentukan batas kuantil 5 bin untuk prediktor kontinu dan bin domain ('0', '1', '2+') untuk past_due_count hanya dari data latih, lalu hitung Weight of Evidence (WoE) dengan Laplace smoothing (+0,5) dan nilai cadangan 'missing' 0,0, beserta Information Value (IV).",
        "Standarisasi fitur WoE data latih memakai mean/std data latih saja, lalu latih Logistic Regression dengan regularisasi L2 (lambda = 1,0) menggunakan SciPy BFGS dengan gradien analitik eksak.",
        "Skor pipeline yang sudah dibekukan pada holdout yang tidak tersentuh untuk mengukur ROC-AUC Mann-Whitney, statistik KS, dan lift penangkapan gagal bayar per 10 desil.",
        "Telusuri 25 cutoff PD antara 5% dan 45% dengan unit economics (margin r = 18%, LGD = 70%) untuk memaksimalkan Expected Profit dibandingkan baseline setujui-semua."
      ],
      business_recommendations: [
        "Terapkan cutoff underwriting otomatis PD <= 20,00%: ekspektasi laba bersih naik dari Rp 3,26 M (setujui semua) menjadi Rp 3,91 M (+Rp 658,07 Jt, +20,2%) dengan tetap menyetujui 80,0% pemohon.",
        "Tolak otomatis, atau arahkan desil risiko tertinggi (lift Desil 1 3,94x, menangkap 39,4% gagal bayar hanya dalam 10% volume) ke limit mikro berjaminan atau verifikasi manual, bukan pinjaman tanpa jaminan.",
        "Prioritaskan dti_ratio (IV = 0,533) dan credit_utilization (IV = 0,462) dalam ingesti data biro kredit, serta terapkan pemeriksaan drift PSI/IV bulanan terhadap kamus WoE data latih yang dibekukan.",
        "Pertahankan tata kelola WoE pra-split yang ketat, dan kalibrasi ulang cutoff titik impas setiap kali perubahan biaya dana menggeser margin bunga (18%) atau LGD (70%)."
      ],
      kpi_labels: [
        "ROC-AUC / KS Holdout",
        "Cutoff Persetujuan PD Optimal",
        "Ekspektasi Profit Portofolio Holdout",
        "Fitur dengan Information Value Tertinggi"
      ],
      kpi_details: [
        "Dievaluasi hanya pada pinjaman holdout yang tidak tersentuh; dua desil paling berisiko menangkap lebih dari separuh seluruh gagal bayar.",
        "Selaras dengan PD titik impas unit economics; cutoff ini menurunkan rasio NPL secara tajam dibandingkan menyetujui semua pemohon.",
        "Selisih profit terhadap baseline setujui-semua, diukur pada holdout dengan asumsi margin dan LGD tetap.",
        "WoE & IV dengan Laplace smoothing yang dicocokkan hanya pada data latih, dengan nilai cadangan 0,0 untuk kategori yang belum pernah terlihat."
      ],
      tldr: {
        problem:
          "Sebuah lender digital menolak pemohon dengan aturan kaku, tanpa tahu pinjaman mana yang sebenarnya menguntungkan setelah memperhitungkan gagal bayar.",
        finding:
          "Skor risiko yang transparan mampu mengurutkan peminjam dengan baik pada pinjaman yang tidak pernah dilihat saat pelatihan, dan batas persetujuan paling menguntungkan berada dekat titik impas teoretis.",
        action:
          "Gunakan cutoff persetujuan berbasis skor, arahkan desil paling berisiko ke tinjauan manual atau berjaminan, dan tinjau ulang cutoff saat biaya dana atau asumsi kerugian berubah."
      },
      pipeline_flow: [
        {
          step: "01",
          title: "Data & Tata Kelola",
          detail: "Bangkitkan aplikasi sintetis berbasis seed dan pisahkan train/holdout sebelum pemodelan untuk mencegah kebocoran data.",
          icon: "database"
        },
        {
          step: "02",
          title: "Scorecard WoE/IV",
          detail: "Bagi fitur ke dalam bin, hitung Weight of Evidence hanya dari data latih, lalu latih model PD logistik berregularisasi.",
          icon: "sigma"
        },
        {
          step: "03",
          title: "Validasi Holdout",
          detail: "Ukur ROC-AUC, KS, Gini, dan penangkapan gagal bayar per desil pada pinjaman yang belum pernah dilihat model.",
          icon: "chart"
        },
        {
          step: "04",
          title: "Cutoff Profit",
          detail: "Telusuri cutoff PD dengan margin dan LGD untuk memilih batas persetujuan yang memaksimalkan ekspektasi profit.",
          icon: "target"
        }
      ],
      dataset_profile: {
        summary:
          "Benchmark sintetis yang dikalibrasi secara statistik, bukan data lender sungguhan. Aplikasi dibangkitkan secara deterministik dengan seed acak tetap dari distribusi dan log-odds gagal bayar yang dikalibrasi mengikuti atribut underwriting fintech konsumer Indonesia, sehingga hasilnya dapat direproduksi penuh namun hanya menggambarkan metode, bukan portofolio nyata.",
        rows_label: "Aplikasi pinjaman sintetis",
        window_label: "Pemisahan train / holdout",
        source_note:
          "Sumber: pipelines/case3_credit_risk/generate_data.py (NumPy, seed tetap). Pembagian train/holdout bersifat stratified terhadap default_flag dan ditetapkan sebelum pemodelan apa pun.",
        columns: [
          { name: "loan_id", type: "string", unit: "ID", meaning: "Pengenal unik aplikasi sintetis." },
          { name: "dti_ratio", type: "float", unit: "rasio", meaning: "Rasio cicilan utang bulanan terhadap pendapatan pemohon." },
          { name: "credit_utilization", type: "float", unit: "rasio", meaning: "Porsi limit kredit revolving yang sedang terpakai." },
          { name: "income_monthly_idr", type: "float", unit: "IDR", meaning: "Pendapatan bersih bulanan, berdistribusi log-normal." },
          { name: "tenure_months", type: "integer", unit: "bulan", meaning: "Lama bekerja atau lama menjadi pengguna platform." },
          { name: "past_due_count", type: "integer", unit: "jumlah", meaning: "Jumlah tunggakan 12 bulan terakhir (di-bin 0, 1, 2+)." },
          { name: "loan_amount_idr", type: "float", unit: "IDR", meaning: "Pokok pinjaman yang diskalakan terhadap pendapatan; dipakai sebagai bobot profit." },
          { name: "default_flag", type: "biner", unit: "0 / 1", meaning: "Target: 1 jika pinjaman gagal bayar dalam 12 bulan." },
          { name: "predicted_pd", type: "float", unit: "probabilitas", meaning: "Keluaran model pada pinjaman holdout: estimasi Probability of Default." }
        ]
      },
      chart_guides: {
        profit_curve: {
          title: "Ekspektasi Profit vs Cutoff PD",
          caption: "Profit holdout ekspektasi dan realisasi, tingkat persetujuan, serta NPL pada berbagai kandidat cutoff persetujuan PD.",
          how_to_read:
            "Geser slider cutoff PD untuk menentukan batas risiko maksimum yang diterima. Pinjaman dengan PD prediksi sama dengan atau di bawah cutoff disetujui. Menaikkan cutoff menyetujui lebih banyak pemohon, tetapi juga yang lebih berisiko, sehingga profit naik dulu lalu turun.",
          takeaway:
            "Profit memuncak di sekitar konsep titik impas: sebuah pinjaman layak disetujui hanya selama ekspektasi pendapatan bunganya lebih besar daripada ekspektasi kerugian saat gagal bayar. Di luar titik itu, persetujuan tambahan justru menggerus nilai."
        },
        roc_curve: {
          title: "Kurva ROC (Holdout)",
          caption: "True-positive rate terhadap false-positive rate pada holdout yang tidak tersentuh, dengan AUC dan KS sebagai ringkasan kemampuan memisahkan.",
          how_to_read:
            "Setiap titik adalah satu kemungkinan ambang PD. Kurva yang melengkung ke pojok kiri atas berarti model menangkap banyak peminjam gagal bayar dengan sedikit salah menandai peminjam baik. Garis diagonal mewakili tebakan acak.",
          takeaway:
            "Kurva berada jauh di atas diagonal pada data yang tidak pernah dipakai melatih model, menandakan scorecard mengurutkan risiko dengan bermakna dan tidak sekadar menghafal data latih."
        },
        feature_iv: {
          title: "Information Value per Fitur",
          caption: "Information Value (IV) dari data latih yang menunjukkan seberapa kuat tiap prediktor memisahkan peminjam baik dan buruk.",
          how_to_read:
            "Batang yang lebih panjang berarti fitur lebih baik membedakan peminjam gagal bayar dari yang tidak. IV yang lebih tinggi menandakan prediktor lebih kuat, sehingga fitur beban utang dan pemakaian kredit diprioritaskan.",
          takeaway:
            "Beban utang dan pemakaian kredit mendominasi peringkat, sehingga pemantauan kualitas data dan ingesti data biro sebaiknya difokuskan pada keduanya terlebih dahulu."
        }
      },
      equation_guides: [
        {
          name: "Weight of Evidence & Information Value",
          intuition:
            "Secara bisnis: WoE menunjukkan seberapa lebih baik atau lebih buruk suatu kelompok peminjam melunasi dibanding rata-rata, dan IV menjumlahkannya untuk menilai seberapa berguna sebuah fitur dalam mengurutkan risiko."
        },
        {
          name: "Model PD Logistik Berregularisasi",
          intuition:
            "Secara bisnis: model mengubah fitur peminjam yang sudah diskor menjadi probabilitas gagal bayar, dengan penalti yang menjaga scorecard tetap stabil dan tidak overfitting."
        },
        {
          name: "AUC, KS & Gini",
          intuition:
            "Secara bisnis: metrik ini menunjukkan seberapa andal skor menempatkan peminjam berisiko di atas peminjam aman, terlepas dari satu ambang persetujuan tertentu."
        },
        {
          name: "Expected Profit & PD Titik Impas",
          intuition:
            "Secara bisnis: setiap pinjaman yang disetujui menghasilkan bunga jika lunas dan kehilangan sebagian pokok jika gagal bayar, sehingga persetujuan masuk akal hanya selama probabilitas gagal bayar berada di bawah titik impas."
        }
      ],
      sql_guides: [
        {
          title: "Audit Keseimbangan Split",
          purpose: "Memastikan train dan holdout memiliki tingkat gagal bayar dan ukuran yang mirip, membuktikan pemisahan stratified berjalan adil."
        },
        {
          title: "Hitungan Bin Tunggakan (Input WoE)",
          purpose: "Menghitung event dan non-event per bin tunggakan hanya pada split train, bahan mentah untuk WoE dan IV."
        },
        {
          title: "Penangkapan Gagal Bayar per Desil",
          purpose: "Mengurutkan pinjaman holdout berdasarkan PD prediksi ke sepuluh kelompok dan menunjukkan berapa gagal bayar yang ditangkap tiap kelompok."
        }
      ],
      glossary: [
        { term: "PD (Probability of Default)", definition: "Estimasi model tentang seberapa besar kemungkinan peminjam berhenti membayar dalam 12 bulan." },
        { term: "LGD (Loss Given Default)", definition: "Porsi pinjaman yang hilang bagi pemberi pinjaman ketika peminjam gagal bayar." },
        { term: "WoE / IV", definition: "WoE mengukur seberapa berisiko suatu kelompok peminjam dibanding rata-rata; IV menjumlahkannya untuk menilai seberapa berguna sebuah fitur." },
        { term: "ROC-AUC / KS / Gini", definition: "Skor yang menilai seberapa baik model memisahkan peminjam baik dan buruk; makin tinggi, makin baik pengurutannya." },
        { term: "NPL (Non-Performing Loan)", definition: "Porsi pinjaman yang disetujui yang akhirnya gagal bayar (kredit bermasalah)." }
      ],
      limitations: [
        {
          title: "Kalibrasi sintetis",
          detail: "Data adalah benchmark sintetis berbasis seed yang dikalibrasi secara statistik. Metrik mendemonstrasikan metode dan tidak menggambarkan portofolio lender sungguhan."
        },
        {
          title: "Unit economics statis",
          detail: "Margin bunga dan LGD adalah asumsi tetap, dan profit belum memperhitungkan pergeseran biaya dana, biaya lain, pelunasan dini, serta waktu pemulihan."
        },
        {
          title: "Satu snapshot holdout",
          detail: "Hasil berasal dari satu pemisahan stratified tanpa validasi out-of-time, sehingga kestabilan antar vintage belum terbukti."
        },
        {
          title: "Langkah lanjut ke produksi",
          detail: "Tambahkan pengujian out-of-time, pemeriksaan kalibrasi, pemantauan drift PSI, tinjauan fairness, dan model penantang sebelum penerapan langsung."
        }
      ]
    }
  };

  /* ------------------------------------------------------------------ */
  /* Case 4 - IDX equity portfolio risk & Markowitz frontier             */
  /* ------------------------------------------------------------------ */
  global.PortfolioI18nCases["idx-markowitz-portfolio-risk"] = {
    en: {
      title: "Indonesian Equity (IDX) Portfolio Risk & Markowitz Frontier",
      subtitle: "Long-Only Mean-Variance Optimization, 10,000-Path Monte Carlo VaR/CVaR & EWMA Risk Monitoring",
      domain: "Quantitative Finance & Portfolio Risk",
      business_problem:
        "An Indonesian equity treasury desk managing IDR 100,000,000 across six bellwether IDX blue chips must allocate capital under a long-only mandate while competing against a 6.0% BI-Rate risk-free hurdle. Because Indonesian financials, telecom, automotive and consumer staples show elevated cross-correlation during macro drawdowns, equal-weight allocations inherit avoidable tail risk. Quantitative portfolio optimization and 1-month Monte Carlo CVaR budgeting are needed to separate genuine volatility reduction from single-name return chasing.",
      executive_summary:
        "Across 714 aligned trading days (2023-11-27 to 2026-11-27) for 6 liquid IDX blue-chip equities (BBCA.JK, BBRI.JK, BMRI.JK, TLKM.JK, ASII.JK, ICBP.JK), long-only Markowitz optimization reveals a sharp risk-return trade-off against the 6.0% BI-Rate benchmark. Min-Variance reduces portfolio volatility to 23.37% (24.79% Equal-Weight) and limits the 1-month 95% CVaR on IDR 100M to Rp 13.00M (13.00%), whereas Max-Sharpe (+0.113) concentrates into ASII.JK (100.0%) with a 17.62% 1M 95% CVaR (latest EWMA vol 44.67% vs 33.86% for Min-Var).",
      methodology_steps: [
        "Ingest 3-year daily adjusted-close prices for BBCA.JK, BBRI.JK, BMRI.JK, TLKM.JK, ASII.JK and ICBP.JK, inner-join common trading dates, and cache a clean CSV snapshot for deterministic offline reproducibility.",
        "Load the aligned prices into SQLite and run CTE + window-function audits for 21-day momentum, running historical-peak drawdowns, and 20d/60d moving-average trend regimes.",
        "Compute daily log returns, annualized drift mu and covariance Sigma (252 trading days), then solve long-only SLSQP Min-Variance, Max-Sharpe (rf = 6.0%) and 25-point Efficient Frontier portfolios.",
        "Run 10,000-path Cholesky-correlated multivariate normal Monte Carlo simulations over a 21-trading-day horizon to quantify 95% and 99% VaR/CVaR in both % and IDR.",
        "Track daily RiskMetrics EWMA annualized volatility (lambda = 0.94) and underwater drawdown trajectories across the Min-Variance, Max-Sharpe and Equal-Weight strategies."
      ],
      business_recommendations: [
        "Deploy the Min-Variance allocation (ICBP.JK 38.4%, ASII.JK 20.1%, BBCA.JK 19.8%) as the defensive IDR 100M core sleeve: it cuts annualized volatility by 1.42 pp versus Equal-Weight (23.37% vs 24.79%) and saves Rp 788,252 in 1-month 95% CVaR tail exposure.",
        "Gate unconstrained Max-Sharpe (ASII.JK at 100.0% weight, Sharpe +0.113) with a single-issuer risk budget: although ASII.JK is the only constituent above the 6.0% BI-Rate hurdle, its 1M 95% CVaR reaches 17.62% (Rp 17.62M) with a 40.15% max drawdown.",
        "Use EWMA volatility (lambda = 0.94) as a dynamic rebalancing trigger instead of calendar rebalancing: scale equity exposure down whenever EWMA annualized volatility (currently 33.86% Min-Var / 44.67% Max-Sharpe) exceeds the Min-Variance baseline (23.37%), and park excess cash in 6.0% BI-Rate money-market instruments.",
        "Enforce a hard 1-month 99% CVaR desk limit of Rp 16.57M (16.57% of capital), verified with 10,000 Cholesky Monte Carlo paths, so correlated banking/telecom sell-offs across IDX blue chips stay within risk capital."
      ],
      kpi_labels: [
        "Min-Variance Volatility",
        "Max-Sharpe Portfolio",
        "Min-Var 1M 95% CVaR",
        "Aligned IDX Trading Window"
      ],
      kpi_details: [
        "Diversified core allocation with a lower 1-month tail loss than Equal-Weight.",
        "Sharpe measured against the BI-Rate proxy; the optimizer puts the whole portfolio into a single stock.",
        "Average loss in the worst 5% of simulated 1-month outcomes on the reference capital, with VaR and 99% CVaR shown for context.",
        "Common trading-date window shared by all six tickers (real IDX market data from Yahoo Finance)."
      ],
      tldr: {
        problem:
          "A treasury desk must invest a fixed amount in Indonesian blue-chip stocks without taking more risk than necessary, while beating a safe interest-rate benchmark.",
        finding:
          "Spreading money across stocks in a risk-minimizing way clearly lowers volatility and worst-case losses, whereas chasing the single best performer looks attractive on paper but concentrates risk in one company.",
        action:
          "Use the diversified minimum-risk mix as the core holding, cap any single stock, and let rising short-term volatility trigger de-risking within a hard loss limit."
      },
      pipeline_flow: [
        {
          step: "01",
          title: "Market Data",
          detail: "Pull 3 years of daily IDX prices, align trading dates and audit trends and drawdowns with SQL window functions.",
          icon: "database"
        },
        {
          step: "02",
          title: "Markowitz Optimization",
          detail: "Estimate returns and covariance, then solve long-only Min-Variance, Max-Sharpe and efficient-frontier portfolios.",
          icon: "sigma"
        },
        {
          step: "03",
          title: "Tail-Risk Simulation",
          detail: "Simulate thousands of correlated 1-month outcomes with Cholesky Monte Carlo to estimate VaR and CVaR.",
          icon: "layers"
        },
        {
          step: "04",
          title: "Risk Monitoring",
          detail: "Track EWMA volatility and drawdowns to set rebalancing triggers and desk loss limits.",
          icon: "target"
        }
      ],
      dataset_profile: {
        summary:
          "Real daily adjusted-close prices for 6 IDX blue-chip tickers, fetched from the Yahoo Finance chart API over a 3-year window and inner-joined on common trading dates. If the live request fails, the pipeline falls back to a committed offline CSV snapshot so results stay reproducible. Educational analysis only, not investment advice.",
        rows_label: "Aligned trading days",
        window_label: "Observation window",
        source_note:
          "Source: Yahoo Finance chart API via pipelines/case4_idx_markowitz/fetch_idx.py, with a cached CSV snapshot as offline fallback. Past performance does not predict future returns.",
        columns: [
          { name: "trade_date", type: "date", unit: "YYYY-MM-DD", meaning: "Common IDX trading date shared by all six tickers." },
          { name: "ticker", type: "string", unit: "ticker.JK", meaning: "IDX blue-chip symbol (BBCA, BBRI, BMRI, TLKM, ASII, ICBP)." },
          { name: "adj_close", type: "float", unit: "IDR", meaning: "Adjusted closing price per share." },
          { name: "log_return", type: "float", unit: "daily, unitless", meaning: "Daily log return ln(P_t / P_t-1), derived from adj_close." },
          { name: "ann_return_pct", type: "float", unit: "% / year", meaning: "Annualized expected return (mu) per asset or portfolio." },
          { name: "ann_vol_pct", type: "float", unit: "% / year", meaning: "Annualized volatility from the covariance matrix." },
          { name: "weight_pct", type: "float", unit: "% of capital", meaning: "Long-only portfolio weight per ticker (non-negative, sums to 100%)." },
          { name: "drawdown_pct", type: "float", unit: "%", meaning: "Decline of portfolio value from its running historical peak." }
        ]
      },
      chart_guides: {
        efficient_frontier: {
          title: "Efficient Frontier",
          caption: "Long-only risk-return frontier with the individual stocks and the Min-Variance, Max-Sharpe and Equal-Weight portfolios.",
          how_to_read:
            "The x-axis is risk (annualized volatility) and the y-axis is expected return. The curve shows the best return available for each level of risk. Points further left carry less risk, and points higher up earn more.",
          takeaway:
            "Diversified portfolios sit on or near the frontier while single stocks lie inside it, so combining stocks reduces risk for the same return. The Min-Variance portfolio is the left-most point of the frontier."
        },
        portfolio_weights: {
          title: "Portfolio Weights",
          caption: "Capital allocation per ticker for the Min-Variance, Max-Sharpe and Equal-Weight strategies.",
          how_to_read:
            "Each group of bars is one strategy, and each bar is the share of capital in a ticker. A balanced spread means diversification, while one tall bar means a concentrated bet.",
          takeaway:
            "Min-Variance spreads capital across several names, whereas Max-Sharpe collapses into one stock, which shows why unconstrained optimizers need concentration limits."
        },
        ewma_volatility: {
          title: "EWMA Volatility Monitor",
          caption: "RiskMetrics exponentially weighted annualized volatility over time for the three strategies.",
          how_to_read:
            "EWMA gives more weight to recent days, so the line reacts quickly when markets turn turbulent. Spikes mean risk is rising right now, and calm periods show as flat, low stretches.",
          takeaway:
            "Volatility changes through time, so a static allocation can quietly become riskier. Using EWMA as a trigger allows de-risking before losses accumulate."
        },
        drawdown_curve: {
          title: "Underwater Drawdown",
          caption: "Decline from the running peak portfolio value for the three strategies across the window.",
          how_to_read:
            "Zero means the portfolio is at a new high. Dips below zero show how far it has fallen from its best value so far, and how long it stays underwater before recovering.",
          takeaway:
            "Drawdown captures the pain an investor actually feels. Lower volatility does not remove deep drawdowns in a falling market, so loss limits are still needed."
        }
      },
      equation_guides: [
        {
          name: "Log Returns, Drift & Covariance",
          intuition:
            "In business terms: this step turns raw prices into annualized average return and a risk map showing how stocks move together, the inputs of every portfolio decision."
        },
        {
          name: "Min-Variance & Max-Sharpe Optimization",
          intuition:
            "In business terms: Min-Variance finds the mix with the smallest swings, while Max-Sharpe finds the mix with the most excess return per unit of risk, with no short selling and capital fully invested."
        },
        {
          name: "Monte Carlo VaR & CVaR",
          intuition:
            "In business terms: simulating thousands of correlated future months tells us the loss we would rarely exceed (VaR) and the average loss when that threshold is breached (CVaR)."
        },
        {
          name: "EWMA Volatility & Drawdown",
          intuition:
            "In business terms: EWMA is a risk gauge that reacts quickly to recent turbulence, and drawdown measures how far the portfolio has fallen from its best value."
        }
      ],
      sql_guides: [
        {
          title: "Rolling Return Screen",
          purpose: "Uses window functions to compare each ticker's latest price with 21 trading days ago and with the start of the window."
        },
        {
          title: "Peak & Max Drawdown Audit",
          purpose: "Tracks the running historical peak per ticker and reports the deepest fall from it."
        },
        {
          title: "Moving-Average Trend Regime",
          purpose: "Compares short and long moving averages to label each ticker as in an uptrend or a defensive regime."
        }
      ],
      glossary: [
        { term: "Efficient Frontier", definition: "The set of portfolios that give the highest expected return for each level of risk." },
        { term: "Sharpe Ratio", definition: "Return earned above the risk-free rate per unit of risk; higher is better." },
        { term: "VaR / CVaR", definition: "VaR is the loss you would rarely exceed over a period; CVaR is the average loss when that line is crossed." },
        { term: "EWMA Volatility", definition: "A volatility estimate that weights recent days more heavily, so it reacts quickly to market stress." },
        { term: "Drawdown", definition: "How far a portfolio has fallen from its previous highest value." }
      ],
      limitations: [
        {
          title: "Normality & stationarity",
          detail: "Monte Carlo assumes multivariate normal returns with stable covariance, which understates fat tails and crisis correlation spikes."
        },
        {
          title: "Historical window sensitivity",
          detail: "Expected returns come from one 3-year window, so Max-Sharpe and the frontier are very sensitive to that period and can reflect noise rather than skill."
        },
        {
          title: "Concentration and constraints",
          detail: "Unconstrained Max-Sharpe concentrates in one stock, and the long-only, fully-invested setup ignores transaction costs, liquidity and position limits."
        },
        {
          title: "Production next steps",
          detail: "Add weight caps, robust or shrinkage covariance estimates, out-of-sample backtests and stress scenarios. This is educational analysis, not investment advice."
        }
      ]
    },

    id: {
      title: "Risiko Portofolio Saham Indonesia (IDX) & Frontier Markowitz",
      subtitle: "Optimasi Mean-Variance Long-Only, Monte Carlo VaR/CVaR 10.000 Lintasan & Pemantauan Risiko EWMA",
      domain: "Keuangan Kuantitatif & Risiko Portofolio",
      business_problem:
        "Sebuah desk treasury saham Indonesia yang mengelola dana IDR 100.000.000 pada enam saham blue chip IDX harus mengalokasikan modal dengan mandat long-only sambil bersaing dengan hurdle bebas risiko BI-Rate 6,0%. Karena sektor keuangan, telekomunikasi, otomotif, dan konsumer Indonesia cenderung bergerak searah (korelasi silang tinggi) saat tekanan makro, alokasi bobot merata menanggung tail risk yang sebenarnya dapat dihindari. Optimasi portofolio kuantitatif dan penganggaran CVaR Monte Carlo 1 bulan diperlukan untuk memisahkan penurunan volatilitas yang sesungguhnya dari sekadar mengejar imbal hasil satu saham.",
      executive_summary:
        "Pada 714 hari perdagangan yang selaras (2023-11-27 s.d. 2026-11-27) untuk 6 saham blue chip IDX yang likuid (BBCA.JK, BBRI.JK, BMRI.JK, TLKM.JK, ASII.JK, ICBP.JK), optimasi Markowitz long-only menunjukkan trade-off risiko-imbal hasil yang tajam terhadap acuan BI-Rate 6,0%. Min-Variance menurunkan volatilitas portofolio menjadi 23,37% (24,79% pada Bobot Merata) dan membatasi CVaR 95% 1 bulan atas dana IDR 100 Jt menjadi Rp 13,00 Jt (13,00%), sedangkan Max-Sharpe (+0,113) terkonsentrasi pada ASII.JK (100,0%) dengan CVaR 95% 1 bulan 17,62% (EWMA vol terbaru 44,67% vs 33,86% pada Min-Var).",
      methodology_steps: [
        "Ambil harga penutupan disesuaikan (adjusted close) harian 3 tahun untuk BBCA.JK, BBRI.JK, BMRI.JK, TLKM.JK, ASII.JK, dan ICBP.JK, gabungkan (inner join) tanggal perdagangan yang sama, dan simpan snapshot CSV bersih agar dapat direproduksi secara deterministik secara offline.",
        "Muat harga yang telah diselaraskan ke SQLite dan jalankan audit CTE + window function untuk momentum 21 hari, drawdown dari puncak historis berjalan, serta rezim tren moving average 20h/60h.",
        "Hitung log return harian, drift tahunan mu dan kovarians Sigma (252 hari perdagangan), lalu selesaikan portofolio Min-Variance long-only dengan SLSQP, Max-Sharpe (rf = 6,0%), dan Efficient Frontier 25 titik.",
        "Jalankan simulasi Monte Carlo multivariat normal berkorelasi Cholesky 10.000 lintasan pada horizon 21 hari perdagangan untuk mengukur VaR/CVaR 95% dan 99% dalam persen maupun IDR.",
        "Pantau volatilitas tahunan EWMA RiskMetrics harian (lambda = 0,94) dan lintasan drawdown (underwater) pada strategi Min-Variance, Max-Sharpe, dan Bobot Merata."
      ],
      business_recommendations: [
        "Terapkan alokasi Min-Variance (ICBP.JK 38,4%, ASII.JK 20,1%, BBCA.JK 19,8%) sebagai inti defensif dana IDR 100 Jt: menurunkan volatilitas tahunan sebesar 1,42 pp dibanding Bobot Merata (23,37% vs 24,79%) dan menghemat Rp 788.252 pada eksposur tail CVaR 95% 1 bulan.",
        "Batasi Max-Sharpe tanpa batasan (ASII.JK berbobot 100,0%, Sharpe +0,113) dengan anggaran risiko satu emiten: meski ASII.JK satu-satunya saham di atas hurdle BI-Rate 6,0%, CVaR 95% 1 bulannya mencapai 17,62% (Rp 17,62 Jt) dengan maximum drawdown 40,15%.",
        "Gunakan volatilitas EWMA (lambda = 0,94) sebagai pemicu rebalancing dinamis, bukan rebalancing kalender: kurangi eksposur saham saat volatilitas tahunan EWMA (saat ini 33,86% Min-Var / 44,67% Max-Sharpe) melampaui baseline Min-Variance (23,37%), dan parkir kas berlebih pada instrumen pasar uang berimbal BI-Rate 6,0%.",
        "Tetapkan batas desk CVaR 99% 1 bulan yang ketat sebesar Rp 16,57 Jt (16,57% dari modal), diverifikasi dengan 10.000 lintasan Monte Carlo Cholesky, agar aksi jual serempak saham perbankan/telekomunikasi blue chip IDX tetap berada dalam modal risiko."
      ],
      kpi_labels: [
        "Volatilitas Min-Variance",
        "Portofolio Max-Sharpe",
        "CVaR 95% 1 Bulan Min-Var",
        "Jendela Perdagangan IDX Selaras"
      ],
      kpi_details: [
        "Alokasi inti yang terdiversifikasi dengan potensi kerugian tail 1 bulan lebih rendah daripada Bobot Merata.",
        "Sharpe diukur terhadap proksi BI-Rate; optimizer menaruh seluruh portofolio pada satu saham.",
        "Rata-rata kerugian pada 5% hasil simulasi 1 bulan terburuk atas modal acuan, dengan VaR dan CVaR 99% sebagai konteks.",
        "Jendela tanggal perdagangan bersama untuk keenam ticker (data pasar IDX nyata dari Yahoo Finance)."
      ],
      tldr: {
        problem:
          "Sebuah desk treasury harus menginvestasikan dana tetap pada saham blue chip Indonesia tanpa mengambil risiko lebih dari yang diperlukan, sambil mengungguli acuan suku bunga yang aman.",
        finding:
          "Menyebar dana ke beberapa saham dengan cara yang meminimalkan risiko jelas menurunkan volatilitas dan kerugian terburuk, sedangkan mengejar satu saham berkinerja terbaik tampak menarik di atas kertas tetapi memusatkan risiko pada satu perusahaan.",
        action:
          "Gunakan campuran risiko-minimum yang terdiversifikasi sebagai holding inti, batasi porsi satu saham, dan biarkan kenaikan volatilitas jangka pendek memicu pengurangan risiko dalam batas kerugian yang tegas."
      },
      pipeline_flow: [
        {
          step: "01",
          title: "Data Pasar",
          detail: "Ambil harga harian IDX 3 tahun, selaraskan tanggal perdagangan, dan audit tren serta drawdown dengan window function SQL.",
          icon: "database"
        },
        {
          step: "02",
          title: "Optimasi Markowitz",
          detail: "Estimasi imbal hasil dan kovarians, lalu selesaikan portofolio Min-Variance, Max-Sharpe, dan efficient frontier long-only.",
          icon: "sigma"
        },
        {
          step: "03",
          title: "Simulasi Tail Risk",
          detail: "Simulasikan ribuan hasil 1 bulan yang saling berkorelasi dengan Monte Carlo Cholesky untuk mengestimasi VaR dan CVaR.",
          icon: "layers"
        },
        {
          step: "04",
          title: "Pemantauan Risiko",
          detail: "Lacak volatilitas EWMA dan drawdown untuk menetapkan pemicu rebalancing dan batas kerugian desk.",
          icon: "target"
        }
      ],
      dataset_profile: {
        summary:
          "Harga penutupan disesuaikan (adjusted close) harian nyata untuk 6 ticker blue chip IDX, diambil dari API chart Yahoo Finance pada jendela 3 tahun dan digabung (inner join) pada tanggal perdagangan yang sama. Jika permintaan langsung gagal, pipeline beralih ke snapshot CSV offline yang sudah di-commit agar hasil tetap dapat direproduksi. Hanya analisis edukatif, bukan nasihat investasi.",
        rows_label: "Hari perdagangan selaras",
        window_label: "Jendela observasi",
        source_note:
          "Sumber: API chart Yahoo Finance melalui pipelines/case4_idx_markowitz/fetch_idx.py, dengan snapshot CSV tersimpan sebagai cadangan offline. Kinerja masa lalu tidak menjamin imbal hasil di masa depan.",
        columns: [
          { name: "trade_date", type: "date", unit: "YYYY-MM-DD", meaning: "Tanggal perdagangan IDX bersama untuk keenam ticker." },
          { name: "ticker", type: "string", unit: "ticker.JK", meaning: "Kode saham blue chip IDX (BBCA, BBRI, BMRI, TLKM, ASII, ICBP)." },
          { name: "adj_close", type: "float", unit: "IDR", meaning: "Harga penutupan disesuaikan per saham." },
          { name: "log_return", type: "float", unit: "harian, tanpa satuan", meaning: "Log return harian ln(P_t / P_t-1), diturunkan dari adj_close." },
          { name: "ann_return_pct", type: "float", unit: "% / tahun", meaning: "Imbal hasil ekspektasi tahunan (mu) per aset atau portofolio." },
          { name: "ann_vol_pct", type: "float", unit: "% / tahun", meaning: "Volatilitas tahunan dari matriks kovarians." },
          { name: "weight_pct", type: "float", unit: "% dari modal", meaning: "Bobot portofolio long-only per ticker (tidak negatif, total 100%)." },
          { name: "drawdown_pct", type: "float", unit: "%", meaning: "Penurunan nilai portofolio dari puncak historis berjalan." }
        ]
      },
      chart_guides: {
        efficient_frontier: {
          title: "Efficient Frontier",
          caption: "Frontier risiko-imbal hasil long-only beserta saham individual dan portofolio Min-Variance, Max-Sharpe, serta Bobot Merata.",
          how_to_read:
            "Sumbu x adalah risiko (volatilitas tahunan) dan sumbu y adalah imbal hasil ekspektasi. Kurva menunjukkan imbal hasil terbaik yang tersedia untuk setiap tingkat risiko. Titik yang lebih ke kiri berisiko lebih rendah, dan titik yang lebih tinggi menghasilkan lebih banyak.",
          takeaway:
            "Portofolio terdiversifikasi berada di atau dekat frontier, sedangkan saham individual berada di dalamnya, sehingga menggabungkan saham menurunkan risiko pada imbal hasil yang sama. Portofolio Min-Variance adalah titik paling kiri pada frontier."
        },
        portfolio_weights: {
          title: "Bobot Portofolio",
          caption: "Alokasi modal per ticker untuk strategi Min-Variance, Max-Sharpe, dan Bobot Merata.",
          how_to_read:
            "Setiap kelompok batang adalah satu strategi, dan setiap batang adalah porsi modal pada satu ticker. Sebaran yang seimbang berarti diversifikasi, sedangkan satu batang yang tinggi berarti taruhan terkonsentrasi.",
          takeaway:
            "Min-Variance menyebar modal ke beberapa saham, sedangkan Max-Sharpe runtuh ke satu saham, yang menunjukkan mengapa optimizer tanpa batasan memerlukan batas konsentrasi."
        },
        ewma_volatility: {
          title: "Pemantau Volatilitas EWMA",
          caption: "Volatilitas tahunan berbobot eksponensial RiskMetrics dari waktu ke waktu untuk ketiga strategi.",
          how_to_read:
            "EWMA memberi bobot lebih besar pada hari-hari terbaru, sehingga garisnya cepat bereaksi saat pasar bergejolak. Lonjakan berarti risiko sedang naik saat ini, dan periode tenang tampak sebagai bagian yang datar dan rendah.",
          takeaway:
            "Volatilitas berubah seiring waktu, sehingga alokasi statis dapat diam-diam menjadi lebih berisiko. Memakai EWMA sebagai pemicu memungkinkan pengurangan risiko sebelum kerugian menumpuk."
        },
        drawdown_curve: {
          title: "Drawdown (Underwater)",
          caption: "Penurunan dari puncak nilai portofolio berjalan untuk ketiga strategi sepanjang jendela observasi.",
          how_to_read:
            "Nol berarti portofolio berada di titik tertinggi baru. Penurunan di bawah nol menunjukkan seberapa jauh nilainya turun dari nilai terbaik sejauh ini, dan berapa lama ia bertahan di bawah air sebelum pulih.",
          takeaway:
            "Drawdown menggambarkan kerugian yang benar-benar dirasakan investor. Volatilitas yang lebih rendah tidak menghilangkan drawdown yang dalam saat pasar turun, sehingga batas kerugian tetap diperlukan."
        }
      },
      equation_guides: [
        {
          name: "Log Return, Drift & Kovarians",
          intuition:
            "Secara bisnis: langkah ini mengubah harga mentah menjadi rata-rata imbal hasil tahunan dan peta risiko yang menunjukkan bagaimana saham bergerak bersama, yaitu masukan bagi setiap keputusan portofolio."
        },
        {
          name: "Optimasi Min-Variance & Max-Sharpe",
          intuition:
            "Secara bisnis: Min-Variance mencari campuran dengan fluktuasi terkecil, sedangkan Max-Sharpe mencari campuran dengan kelebihan imbal hasil terbesar per unit risiko, tanpa short selling dan dengan modal terinvestasi penuh."
        },
        {
          name: "Monte Carlo VaR & CVaR",
          intuition:
            "Secara bisnis: menyimulasikan ribuan bulan masa depan yang saling berkorelasi menunjukkan kerugian yang jarang terlampaui (VaR) dan rata-rata kerugian ketika batas itu terlewati (CVaR)."
        },
        {
          name: "Volatilitas EWMA & Drawdown",
          intuition:
            "Secara bisnis: EWMA adalah pengukur risiko yang cepat bereaksi terhadap gejolak terbaru, dan drawdown mengukur seberapa jauh portofolio turun dari nilai terbaiknya."
        }
      ],
      sql_guides: [
        {
          title: "Penyaring Return Bergulir",
          purpose: "Memakai window function untuk membandingkan harga terbaru tiap ticker dengan 21 hari perdagangan lalu dan dengan awal jendela."
        },
        {
          title: "Audit Puncak & Max Drawdown",
          purpose: "Melacak puncak historis berjalan per ticker dan melaporkan penurunan terdalam dari puncak tersebut."
        },
        {
          title: "Rezim Tren Moving Average",
          purpose: "Membandingkan moving average pendek dan panjang untuk melabeli tiap ticker sedang dalam tren naik atau rezim defensif."
        }
      ],
      glossary: [
        { term: "Efficient Frontier", definition: "Kumpulan portofolio yang memberi imbal hasil ekspektasi tertinggi untuk setiap tingkat risiko." },
        { term: "Sharpe Ratio", definition: "Imbal hasil di atas suku bunga bebas risiko per unit risiko; makin tinggi makin baik." },
        { term: "VaR / CVaR", definition: "VaR adalah kerugian yang jarang terlampaui dalam suatu periode; CVaR adalah rata-rata kerugian ketika batas itu terlewati." },
        { term: "Volatilitas EWMA", definition: "Estimasi volatilitas yang memberi bobot lebih besar pada hari-hari terbaru, sehingga cepat bereaksi terhadap tekanan pasar." },
        { term: "Drawdown", definition: "Seberapa jauh nilai portofolio turun dari titik tertingginya sebelumnya." }
      ],
      limitations: [
        {
          title: "Normalitas & stasioneritas",
          detail: "Monte Carlo mengasumsikan return multivariat normal dengan kovarians stabil, sehingga meremehkan fat tail dan lonjakan korelasi saat krisis."
        },
        {
          title: "Sensitivitas jendela historis",
          detail: "Imbal hasil ekspektasi berasal dari satu jendela 3 tahun, sehingga Max-Sharpe dan frontier sangat sensitif terhadap periode tersebut dan dapat mencerminkan noise, bukan keahlian."
        },
        {
          title: "Konsentrasi & batasan",
          detail: "Max-Sharpe tanpa batasan terkonsentrasi pada satu saham, dan skema long-only dengan modal terinvestasi penuh mengabaikan biaya transaksi, likuiditas, dan batas posisi."
        },
        {
          title: "Langkah lanjut ke produksi",
          detail: "Tambahkan batas bobot, estimasi kovarians robust atau shrinkage, backtest out-of-sample, dan skenario stres. Ini analisis edukatif, bukan nasihat investasi."
        }
      ]
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
