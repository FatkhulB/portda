/*
 * Case study copy (EN / ID) for cases 1 & 2.
 * Shape: see .superpowers/sdd/ui-contract.md -> CaseContent.
 * Numbers quoted in executive_summary / kpi_details / business_recommendations are copied
 * verbatim from data/portfolio_data.json; every other string is qualitative by design.
 */
(function (global) {
  "use strict";

  global.PortfolioI18nCases = global.PortfolioI18nCases || {};

  /* ------------------------------------------------------------------ */
  /* CASE 1 - E-Commerce Cohort Retention, RFM & Kaplan-Meier Survival   */
  /* ------------------------------------------------------------------ */
  global.PortfolioI18nCases["ecommerce-cohort-survival"] = {
    en: {
      title: "E-Commerce Cohort Retention, RFM & Kaplan-Meier Survival LTV",
      subtitle: "SQLite CTE/Window Diagnostics, Right-Censored Survival Curves & Channel Payback Economics",
      domain: "E-Commerce Retention & Revenue Analytics",
      business_problem:
        "Growth and CRM leadership saw paid acquisition volume rising while repeat GMV stagnated, and naive retention averages were distorted because recent cohorts have been observed for a shorter time. This study isolates true channel survival under right-censoring, quantifies discount leakage, and links RFM behavioral tiers to 12-month discounted LTV:CAC unit economics.",
      executive_summary:
        "Analysis of 2,500 customers and 11,086 completed orders (Rp 3.65B net revenue across 12 cohorts) reveals a 34.7 pp M6 survival advantage for Referral (46.3%) over Paid Social (11.6%). Top-2 RFM segments generate 62.3% of net revenue from 42.0% of buyers, while discounted 12M Survival LTV reaches Rp 2.21M (8.77x blended LTV:CAC).",
      methodology_steps: [
        "Ingest the relational customers, orders and order_items tables in SQLite and exclude cancelled/refunded transactions.",
        "Compute M0-M11 cohort retention matrices with SQL CTEs and FIRST_VALUE window normalization.",
        "Segment active buyers into Champions, Loyal, At Risk and Hibernating tiers with SQL NTILE(4) RFM scoring.",
        "Estimate right-censored Kaplan-Meier survival curves and Greenwood 95% confidence bounds for each acquisition channel.",
        "Combine survival probabilities with active monthly ARPU at r=1.0%/mo to benchmark 12M LTV against channel CAC."
      ],
      business_recommendations: [
        "Reallocate 25-30% of Paid Social acquisition spend (LTV:CAC 2.21x, M6 survival 11.6%, discount rate 16.5%) toward Referral incentives (31.29x LTV:CAC, M6 survival 46.3%).",
        "Deploy automated Day-14 and Day-28 onboarding triggers for Paid Social first-time buyers to curb the M1 churn cliff (47.7% drop before M1) using bundle-value perks instead of margin-eroding flat vouchers.",
        "Launch a targeted CRM win-back sequence for 499 At-Risk customers (avg historical spend Rp 2.01M); reactivating 15% recovers ~Rp 60.18M in high-probability repeat GMV.",
        "Evaluate channel expansion strictly via censored Kaplan-Meier LTV rather than raw cohort M1/M3 averages so newly acquired cohorts do not bias payback forecasts downward."
      ],
      kpi_labels: [
        "Completed Net Revenue",
        "M6 Survival: Referral vs Paid Social",
        "Top-2 RFM Revenue Share",
        "Blended 12M Survival LTV"
      ],
      kpi_details: [
        "2,500 customers across 12 cohorts; SQL WHERE status='completed' filtered 688 cancelled/refunded orders",
        "Kaplan-Meier right-censored survival at month 6; Paid Social loses 47.7% by M1 vs 13.3% for Referral",
        "Champions + Loyal segments drive concentrated net revenue via NTILE(4) RFM scoring",
        "Discounted at r=1.0%/mo; Referral reaches 31.29x vs Paid Social at 2.21x"
      ],
      tldr: {
        problem:
          "The business was spending more on paid ads, but repeat purchases were not growing, and simple retention averages made newer customers look worse than they really are.",
        finding:
          "Customers who arrive through referrals keep buying far longer than those from paid social, and a small group of top customers produces most of the revenue.",
        action:
          "Shift part of the paid social budget to referral incentives, nudge new paid-social buyers early, and run a win-back campaign for customers who are slipping away."
      },
      pipeline_flow: [
        {
          step: "01",
          title: "Raw tables",
          detail: "Customers, orders and order items in SQLite, with cancelled and refunded orders removed.",
          icon: "database"
        },
        {
          step: "02",
          title: "SQL CTE & window functions",
          detail: "Cohort retention matrix, RFM quartiles and monthly revenue bridge computed in SQL.",
          icon: "code"
        },
        {
          step: "03",
          title: "Survival model",
          detail: "Kaplan-Meier curves with Greenwood bounds feed a discounted 12-month LTV per channel.",
          icon: "sigma"
        },
        {
          step: "04",
          title: "Budget decision",
          detail: "LTV:CAC by channel guides where acquisition spend and CRM effort should go.",
          icon: "target"
        }
      ],
      dataset_profile: {
        summary:
          "Three linked tables describing customers, their orders and the items in each order, for one year of monthly signup cohorts. This is a statistically calibrated synthetic benchmark generated deterministically with a fixed random seed. It is not real company data, but it reproduces realistic channel, basket and discount behaviour so the methods can be shown end to end.",
        rows_label: "Customers / completed orders",
        window_label: "Observation window (monthly cohorts)",
        source_note:
          "Generated by pipelines/case1_ecommerce_cohort/generate_db.py into SQLite and analysed by analyze.py. Channel CAC values are fixed modelling assumptions, not measured spend.",
        columns: [
          { name: "customers.customer_id", type: "INTEGER", unit: "id", meaning: "Unique customer key, one row per customer." },
          { name: "customers.cohort_month", type: "TEXT (YYYY-MM)", unit: "month", meaning: "Month of signup; defines the cohort the customer belongs to." },
          { name: "customers.channel", type: "TEXT", unit: "category", meaning: "Acquisition channel: Referral, Organic, Paid Search or Paid Social." },
          { name: "orders.order_month", type: "TEXT (YYYY-MM)", unit: "month", meaning: "Calendar month of the order; used to compute months since signup." },
          { name: "orders.status", type: "TEXT", unit: "category", meaning: "completed, cancelled or refunded; only completed orders count as revenue." },
          { name: "orders.revenue_idr", type: "REAL", unit: "IDR", meaning: "Net order value after discount." },
          { name: "orders.discount_idr", type: "REAL", unit: "IDR", meaning: "Discount given on the order; used to measure discount leakage by channel." },
          { name: "order_items.category", type: "TEXT", unit: "category", meaning: "Product category of the line item (e.g. Skincare, Electronics)." },
          { name: "order_items.unit_price_idr", type: "REAL", unit: "IDR", meaning: "Price per unit of the line item, before discount." }
        ]
      },
      chart_guides: {
        survival_curves: {
          title: "Kaplan-Meier survival by acquisition channel",
          caption: "Share of customers in each channel who are still buying, month by month after their first order, with a shaded 95% confidence band.",
          how_to_read:
            "The horizontal axis is months since signup and the vertical axis is the probability a customer is still active. Each line is one channel; a line that stays high means customers keep returning. The shaded band is the uncertainty range, so wide bands mean less data.",
          takeaway:
            "Referral customers stay active much longer, while Paid Social drops sharply within the first month. This gap is the main reason channel LTV:CAC differs so much."
        },
        rfm_pareto: {
          title: "RFM segments: customers vs revenue",
          caption: "For each behavioural segment, the share of customers next to the share of net revenue they generate.",
          how_to_read:
            "Each segment has two bars. Blue shows how many customers it holds, the second colour shows how much revenue it brings. When the revenue bar is taller than the customer bar, the segment earns more than its headcount.",
          takeaway:
            "Revenue is concentrated: the Champions and Loyal segments earn a share well above their share of buyers, which is why they deserve retention priority (see Top-2 RFM Revenue Share)."
        },
        monthly_revenue: {
          title: "Monthly net revenue and order volume",
          caption: "Net revenue from completed orders each month, with the number of completed orders on top.",
          how_to_read:
            "Bars show net revenue in millions of rupiah (left axis). The line shows completed orders (right axis). If bars and line move together, growth comes from volume rather than bigger baskets.",
          takeaway:
            "Revenue follows order volume closely, and the base keeps building as new cohorts join. It shows why growth must be judged by cohort quality, not total sales alone."
        },
        cohort_heatmap: {
          title: "Cohort retention heatmap",
          caption: "For each signup month (row), the share of customers still ordering in each month after signup (column).",
          how_to_read:
            "Rows are signup cohorts and columns are months since signup, from M0 (signup month, always full). Darker cells mean more customers remained. Empty cells are months that have not happened yet, so they are not zeros.",
          takeaway:
            "Retention fades from left to right in every cohort, and later cohorts have fewer observable columns. This is exactly the bias that the survival (censored) view corrects."
        }
      },
      equation_guides: [
        {
          name: "Kaplan-Meier survival estimate",
          intuition:
            "In business terms: the chance a customer is still active at month t is built by multiplying month-by-month 'did not leave' probabilities, using only customers we can still observe."
        },
        {
          name: "Greenwood variance & 95% confidence band",
          intuition:
            "In business terms: it tells us how far we can trust each survival point, so a difference between channels is not mistaken for noise."
        },
        {
          name: "Discounted survival LTV",
          intuition:
            "In business terms: customer lifetime value is the money an average acquired customer brings over 12 months, weighted by the chance they are still active and by the time value of money."
        },
        {
          name: "Cohort retention & RFM score",
          intuition:
            "In business terms: retention is the percentage of a signup cohort still buying, and RFM sorts buyers into four tiers by how recently, how often and how much they buy."
        }
      ],
      sql_guides: [
        {
          title: "Cohort retention matrix",
          purpose: "Counts how many customers of each signup month order again in each following month, then divides by cohort size using a window function."
        },
        {
          title: "RFM segmentation",
          purpose: "Scores each customer on recency, frequency and monetary value into quartiles and reports each segment's share of revenue."
        },
        {
          title: "Channel economics & discounts",
          purpose: "Summarizes customers, repeat rate, revenue and discount leakage per acquisition channel to support the LTV:CAC comparison."
        },
        {
          title: "Monthly GMV bridge",
          purpose: "Totals revenue per month and uses LAG to show the month-over-month change in revenue."
        }
      ],
      glossary: [
        { term: "Cohort", definition: "A group of customers who signed up in the same month, tracked together over time." },
        { term: "Right-censoring", definition: "Customers who joined recently have not been watched for long yet. They have not left; we just have not seen enough time, so the method must not treat them as lost." },
        { term: "Kaplan-Meier survival", definition: "A way to estimate how long customers stay active that fairly includes people who are still being observed." },
        { term: "RFM", definition: "Recency, Frequency, Monetary: a simple score of how recently, how often and how much a customer buys." },
        { term: "LTV:CAC", definition: "Lifetime value divided by acquisition cost. It says how many rupiah a customer returns for each rupiah spent to win them." }
      ],
      limitations: [
        {
          title: "Synthetic, calibrated data",
          detail: "The dataset is a deterministic synthetic benchmark, so channel gaps reflect the calibration chosen, not a real company's customers. Treat the findings as a demonstration of method."
        },
        {
          title: "Assumed acquisition costs",
          detail: "CAC per channel is a fixed assumption, so LTV:CAC ratios are only as reliable as those inputs. A real study would use actual marketing spend."
        },
        {
          title: "Censoring and independence assumptions",
          detail: "Kaplan-Meier assumes censoring is unrelated to the chance of leaving and that customers behave independently. The 12-month horizon also limits long-term LTV."
        },
        {
          title: "Production next steps",
          detail: "Validate on live order data, add margin-based LTV, test the win-back and onboarding actions with controlled experiments, and refresh the model on a schedule."
        }
      ]
    },

    id: {
      title: "Retensi Kohort E-Commerce, RFM & Survival LTV Kaplan-Meier",
      subtitle: "Diagnostik SQLite CTE/Window, Kurva Survival Right-Censored & Ekonomi Payback per Kanal",
      domain: "Analitik Retensi & Pendapatan E-Commerce",
      business_problem:
        "Pimpinan Growth dan CRM melihat volume akuisisi berbayar terus naik, sementara GMV repeat order stagnan. Rata-rata retensi biasa juga menyesatkan karena kohort terbaru baru diamati dalam waktu singkat. Studi ini memisahkan survival kanal yang sebenarnya dengan memperhitungkan right-censoring (data yang belum selesai diamati), mengukur kebocoran akibat diskon, dan menghubungkan segmen perilaku RFM dengan unit economics LTV:CAC terdiskonto 12 bulan.",
      executive_summary:
        "Analisis 2.500 pelanggan dan 11.086 pesanan selesai (pendapatan bersih Rp 3,65 M dari 12 kohort) menunjukkan keunggulan survival M6 sebesar 34,7 pp untuk Referral (46,3%) dibanding Paid Social (11,6%). Dua segmen RFM teratas menyumbang 62,3% pendapatan bersih dari 42,0% pembeli, sementara Survival LTV 12 bulan terdiskonto mencapai Rp 2,21 Jt (LTV:CAC blended 8,77x).",
      methodology_steps: [
        "Memuat tabel relasional customers, orders, dan order_items di SQLite, lalu mengecualikan transaksi yang dibatalkan/di-refund.",
        "Menghitung matriks retensi kohort M0-M11 dengan SQL CTE dan normalisasi window FIRST_VALUE.",
        "Mengelompokkan pembeli aktif ke tingkat Champions, Loyal, At Risk, dan Hibernating lewat skor RFM SQL NTILE(4).",
        "Mengestimasi kurva survival Kaplan-Meier right-censored beserta batas kepercayaan Greenwood 95% untuk tiap kanal akuisisi.",
        "Menggabungkan probabilitas survival dengan ARPU bulanan aktif pada r=1,0%/bln untuk membandingkan LTV 12 bulan terhadap CAC kanal."
      ],
      business_recommendations: [
        "Realokasikan 25-30% anggaran akuisisi Paid Social (LTV:CAC 2,21x, survival M6 11,6%, rasio diskon 16,5%) menuju program insentif Referral (LTV:CAC 31,29x, survival M6 46,3%).",
        "Aktifkan pemicu onboarding otomatis pada Hari-14 dan Hari-28 bagi pembeli perdana Paid Social untuk menahan lonjakan churn M1 (turun 47,7% sebelum M1) memakai paket bundle bernilai tambah alih-alih voucher datar yang menggerus margin.",
        "Jalankan kampanye CRM win-back terarah untuk 499 pelanggan segmen At Risk (rata-rata belanja historis Rp 2,01 Jt); mengaktifkan kembali 15% pelanggan memulihkan sekitar Rp 60,18 Jt repeat GMV berpeluang tinggi.",
        "Evaluasi ekspansi kanal secara ketat berbasis Kaplan-Meier LTV right-censored, bukan rata-rata mentah M1/M3, agar kohort terbaru tidak membiaskan proyeksi payback ke bawah."
      ],
      kpi_labels: [
        "Pendapatan Bersih Pesanan Selesai",
        "Survival M6: Referral vs Paid Social",
        "Porsi Pendapatan 2 Segmen RFM Teratas",
        "Survival LTV 12 Bulan (Blended)"
      ],
      kpi_details: [
        "2.500 pelanggan di 12 kohort; filter SQL WHERE status='completed' menyisihkan 688 pesanan batal/refund",
        "Survival Kaplan-Meier right-censored pada bulan ke-6; Paid Social kehilangan 47,7% pada M1 vs 13,3% untuk Referral",
        "Segmen Champions + Loyal menyumbang pendapatan bersih yang terkonsentrasi lewat skor RFM NTILE(4)",
        "Didiskon pada r=1,0%/bln; Referral mencapai 31,29x vs Paid Social 2,21x"
      ],
      tldr: {
        problem:
          "Bisnis mengeluarkan lebih banyak biaya iklan berbayar, tetapi pembelian ulang tidak ikut naik, dan rata-rata retensi sederhana membuat pelanggan baru tampak lebih buruk dari kenyataannya.",
        finding:
          "Pelanggan dari referral terus berbelanja jauh lebih lama dibanding pelanggan dari paid social, dan sekelompok kecil pelanggan teratas menghasilkan sebagian besar pendapatan.",
        action:
          "Pindahkan sebagian anggaran paid social ke insentif referral, dorong pembeli baru paid social sejak awal, dan jalankan kampanye win-back untuk pelanggan yang mulai menghilang."
      },
      pipeline_flow: [
        {
          step: "01",
          title: "Tabel mentah",
          detail: "Data customers, orders, dan order items di SQLite, dengan pesanan batal dan refund sudah dikeluarkan.",
          icon: "database"
        },
        {
          step: "02",
          title: "SQL CTE & window function",
          detail: "Matriks retensi kohort, kuartil RFM, dan jembatan pendapatan bulanan dihitung di SQL.",
          icon: "code"
        },
        {
          step: "03",
          title: "Model survival",
          detail: "Kurva Kaplan-Meier dengan batas Greenwood menjadi dasar LTV 12 bulan terdiskonto per kanal.",
          icon: "sigma"
        },
        {
          step: "04",
          title: "Keputusan anggaran",
          detail: "LTV:CAC per kanal menentukan ke mana biaya akuisisi dan upaya CRM sebaiknya diarahkan.",
          icon: "target"
        }
      ],
      dataset_profile: {
        summary:
          "Tiga tabel terhubung yang menggambarkan pelanggan, pesanan mereka, dan item di tiap pesanan, untuk satu tahun kohort pendaftaran bulanan. Ini adalah benchmark sintetis yang dikalibrasi secara statistik dan dibuat secara deterministik dengan seed acak tetap. Ini bukan data perusahaan sungguhan, tetapi meniru perilaku kanal, keranjang, dan diskon yang realistis agar metodenya dapat didemonstrasikan secara utuh.",
        rows_label: "Pelanggan / pesanan selesai",
        window_label: "Jendela observasi (kohort bulanan)",
        source_note:
          "Dibuat oleh pipelines/case1_ecommerce_cohort/generate_db.py ke SQLite dan dianalisis oleh analyze.py. Nilai CAC per kanal adalah asumsi pemodelan yang tetap, bukan biaya iklan yang terukur.",
        columns: [
          { name: "customers.customer_id", type: "INTEGER", unit: "id", meaning: "Kunci unik pelanggan, satu baris per pelanggan." },
          { name: "customers.cohort_month", type: "TEXT (YYYY-MM)", unit: "bulan", meaning: "Bulan pendaftaran; menentukan kohort tempat pelanggan berada." },
          { name: "customers.channel", type: "TEXT", unit: "kategori", meaning: "Kanal akuisisi: Referral, Organic, Paid Search, atau Paid Social." },
          { name: "orders.order_month", type: "TEXT (YYYY-MM)", unit: "bulan", meaning: "Bulan kalender pesanan; dipakai untuk menghitung bulan sejak pendaftaran." },
          { name: "orders.status", type: "TEXT", unit: "kategori", meaning: "completed, cancelled, atau refunded; hanya pesanan completed yang dihitung sebagai pendapatan." },
          { name: "orders.revenue_idr", type: "REAL", unit: "IDR", meaning: "Nilai bersih pesanan setelah diskon." },
          { name: "orders.discount_idr", type: "REAL", unit: "IDR", meaning: "Diskon pada pesanan; dipakai untuk mengukur kebocoran diskon per kanal." },
          { name: "order_items.category", type: "TEXT", unit: "kategori", meaning: "Kategori produk pada item pesanan (mis. Skincare, Electronics)." },
          { name: "order_items.unit_price_idr", type: "REAL", unit: "IDR", meaning: "Harga per unit pada item pesanan, sebelum diskon." }
        ]
      },
      chart_guides: {
        survival_curves: {
          title: "Survival Kaplan-Meier per kanal akuisisi",
          caption: "Porsi pelanggan tiap kanal yang masih berbelanja, bulan demi bulan setelah pesanan pertama, lengkap dengan pita kepercayaan 95%.",
          how_to_read:
            "Sumbu horizontal adalah bulan sejak pendaftaran dan sumbu vertikal adalah peluang pelanggan masih aktif. Tiap garis mewakili satu kanal; garis yang tetap tinggi berarti pelanggan terus kembali. Pita berwarna adalah rentang ketidakpastian, jadi pita lebar berarti data lebih sedikit.",
          takeaway:
            "Pelanggan Referral tetap aktif jauh lebih lama, sedangkan Paid Social turun tajam pada bulan pertama. Selisih inilah alasan utama LTV:CAC antar kanal berbeda jauh."
        },
        rfm_pareto: {
          title: "Segmen RFM: pelanggan vs pendapatan",
          caption: "Untuk tiap segmen perilaku, porsi pelanggan disandingkan dengan porsi pendapatan bersih yang dihasilkannya.",
          how_to_read:
            "Setiap segmen punya dua batang. Biru menunjukkan jumlah pelanggannya, warna kedua menunjukkan pendapatan yang dibawanya. Bila batang pendapatan lebih tinggi dari batang pelanggan, segmen itu menghasilkan lebih banyak dari porsi jumlahnya.",
          takeaway:
            "Pendapatan terkonsentrasi: segmen Champions dan Loyal menghasilkan porsi jauh di atas porsi pembelinya, sehingga layak diprioritaskan untuk retensi (lihat Porsi Pendapatan 2 Segmen RFM Teratas)."
        },
        monthly_revenue: {
          title: "Pendapatan bersih dan volume pesanan bulanan",
          caption: "Pendapatan bersih dari pesanan selesai tiap bulan, dengan jumlah pesanan selesai di atasnya.",
          how_to_read:
            "Batang menunjukkan pendapatan bersih dalam jutaan rupiah (sumbu kiri). Garis menunjukkan pesanan selesai (sumbu kanan). Jika batang dan garis bergerak bersama, pertumbuhan berasal dari volume, bukan dari keranjang yang lebih besar.",
          takeaway:
            "Pendapatan mengikuti volume pesanan dengan erat, dan basis pelanggan terus bertambah seiring kohort baru masuk. Ini menunjukkan pertumbuhan perlu dinilai dari kualitas kohort, bukan hanya total penjualan."
        },
        cohort_heatmap: {
          title: "Heatmap retensi kohort",
          caption: "Untuk tiap bulan pendaftaran (baris), porsi pelanggan yang masih memesan di tiap bulan setelah pendaftaran (kolom).",
          how_to_read:
            "Baris adalah kohort pendaftaran dan kolom adalah bulan sejak pendaftaran, mulai dari M0 (bulan daftar, selalu penuh). Sel lebih gelap berarti lebih banyak pelanggan bertahan. Sel kosong adalah bulan yang belum terjadi, jadi bukan nol.",
          takeaway:
            "Retensi memudar dari kiri ke kanan di setiap kohort, dan kohort yang lebih baru punya lebih sedikit kolom yang bisa diamati. Inilah bias yang dikoreksi oleh pendekatan survival (censored)."
        }
      },
      equation_guides: [
        {
          name: "Estimasi survival Kaplan-Meier",
          intuition:
            "Artinya dalam bisnis: peluang pelanggan masih aktif pada bulan t disusun dengan mengalikan peluang 'tidak pergi' tiap bulan, hanya dari pelanggan yang masih bisa kita amati."
        },
        {
          name: "Varians Greenwood & pita kepercayaan 95%",
          intuition:
            "Artinya dalam bisnis: ini menunjukkan seberapa jauh tiap titik survival dapat dipercaya, sehingga selisih antar kanal tidak keliru dianggap noise."
        },
        {
          name: "LTV survival terdiskonto",
          intuition:
            "Artinya dalam bisnis: nilai umur pelanggan adalah uang yang dibawa pelanggan rata-rata selama 12 bulan, dibobot oleh peluang ia masih aktif dan oleh nilai waktu uang."
        },
        {
          name: "Retensi kohort & skor RFM",
          intuition:
            "Artinya dalam bisnis: retensi adalah persentase satu kohort pendaftaran yang masih membeli, dan RFM membagi pembeli ke empat tingkat berdasarkan seberapa baru, sering, dan besar mereka berbelanja."
        }
      ],
      sql_guides: [
        {
          title: "Matriks retensi kohort",
          purpose: "Menghitung berapa pelanggan tiap bulan pendaftaran yang memesan lagi di bulan-bulan berikutnya, lalu membaginya dengan ukuran kohort memakai window function."
        },
        {
          title: "Segmentasi RFM",
          purpose: "Memberi skor kuartil recency, frequency, dan monetary tiap pelanggan, lalu melaporkan porsi pendapatan tiap segmen."
        },
        {
          title: "Ekonomi kanal & diskon",
          purpose: "Merangkum pelanggan, repeat rate, pendapatan, dan kebocoran diskon per kanal akuisisi untuk mendukung perbandingan LTV:CAC."
        },
        {
          title: "Jembatan GMV bulanan",
          purpose: "Menjumlahkan pendapatan per bulan dan memakai LAG untuk menunjukkan perubahan pendapatan dari bulan ke bulan."
        }
      ],
      glossary: [
        { term: "Kohort (Cohort)", definition: "Sekelompok pelanggan yang mendaftar pada bulan yang sama, dipantau bersama dari waktu ke waktu." },
        { term: "Right-censoring", definition: "Pelanggan yang baru bergabung belum lama diamati. Mereka belum pergi; kita hanya belum punya cukup waktu pengamatan, sehingga metode tidak boleh menganggap mereka hilang." },
        { term: "Survival Kaplan-Meier", definition: "Cara memperkirakan berapa lama pelanggan tetap aktif yang secara adil ikut memasukkan orang yang masih diamati." },
        { term: "RFM", definition: "Recency, Frequency, Monetary: skor sederhana tentang seberapa baru, sering, dan besar nilai belanja pelanggan." },
        { term: "LTV:CAC", definition: "Nilai umur pelanggan dibagi biaya akuisisi. Menunjukkan berapa rupiah yang dikembalikan pelanggan untuk setiap rupiah yang dikeluarkan demi mendapatkannya." }
      ],
      limitations: [
        {
          title: "Data sintetis terkalibrasi",
          detail: "Dataset adalah benchmark sintetis deterministik, sehingga selisih antar kanal mencerminkan kalibrasi yang dipilih, bukan pelanggan perusahaan nyata. Anggap temuan ini sebagai demonstrasi metode."
        },
        {
          title: "Biaya akuisisi berupa asumsi",
          detail: "CAC per kanal adalah asumsi tetap, sehingga rasio LTV:CAC hanya sehandal input tersebut. Studi nyata akan memakai biaya pemasaran aktual."
        },
        {
          title: "Asumsi censoring dan independensi",
          detail: "Kaplan-Meier mengasumsikan censoring tidak berkaitan dengan peluang pergi dan pelanggan berperilaku independen. Horizon 12 bulan juga membatasi LTV jangka panjang."
        },
        {
          title: "Langkah lanjutan ke produksi",
          detail: "Validasi pada data pesanan langsung, tambahkan LTV berbasis margin, uji aksi win-back dan onboarding lewat eksperimen terkontrol, dan perbarui model secara berkala."
        }
      ]
    }
  };

  /* ------------------------------------------------------------------ */
  /* CASE 2 - Checkout Pricing Experiment (SRM, CUPED & Bayesian A/B)    */
  /* ------------------------------------------------------------------ */
  global.PortfolioI18nCases["ab-testing-bayesian-cuped"] = {
    en: {
      title: "Product Growth & Checkout Pricing Experimentation (SRM, CUPED & Bayesian A/B)",
      subtitle: "Free-Shipping Threshold & Smart Bundle Nudge Evaluation with Variance Reduction & Expected Loss",
      domain: "Product Experimentation & Conversion Analytics",
      business_problem:
        "Product Growth wanted to test an adaptive IDR 120,000 free-shipping threshold paired with a smart cart-completion bundle nudge against the legacy IDR 150,000 threshold. Because e-commerce session revenue is heavily right-skewed and zero-inflated, naive A/B tests suffer wide confidence intervals and hidden Mobile vs Desktop mix shifts; this pipeline enforces SRM validity, CUPED variance reduction, stratified segment parity and Bayesian expected-loss decisioning.",
      executive_summary:
        "Across 24,000 randomized checkout sessions (SRM chi2=1.91, p=0.167), lowering the free-shipping threshold with a smart bundle nudge lifted conversion by +1.99 pp (11.36% -> 13.34%, p=2.88e-06) and CUPED-adjusted revenue per session by +Rp 7,765. Pre-30d spend covariate adjustment cut RPU estimator variance by 27.8%, while Bayesian Beta-Binomial modeling yields P(B > A) = 100.00% with 0.0000 pp expected loss (SHIP).",
      methodology_steps: [
        "Audit assignment integrity with a Pearson chi-square Sample Ratio Mismatch (SRM) check against the 50/50 split and verify the <5 ms page latency guardrail.",
        "Run in-memory SQLite CTE and window queries to verify variant share, device mix and pre-experiment covariate quartile balance.",
        "Compute the two-proportion Z-test, unpooled 95% confidence intervals and raw vs CUPED statistical power / MDE curves.",
        "Apply CUPED adjustment using pre_spend_30d (theta = Cov(Y,X)/Var(X)) to shrink RPU standard errors and remove pre-test noise.",
        "Stratify conversion and CUPED RPU lifts across Mobile and Desktop tiers (Simpson's Paradox check) and derive a Beta(1,1) Monte Carlo ship decision."
      ],
      business_recommendations: [
        "SHIP the IDR 120k free-shipping threshold + smart bundle nudge to 100% of traffic: Bayesian P(B > A) = 100.00% with negligible downside risk (expected loss 0.0000 pp vs 1.99 pp opportunity cost of holding).",
        "Capture ~Rp 186.37M/month in incremental checkout revenue (+7,765 IDR/session CUPED estimate across 24,000 monthly sessions, p=1.44e-06).",
        "Roll out uniformly across both Mobile (+1.34 pp CR lift, +Rp 5,513 RPU) and Desktop (+3.14 pp CR lift, +Rp 11,913 RPU) with zero Simpson's reversal and +1.10 ms latency impact.",
        "Standardize pre_spend_30d CUPED adjustment across the experimentation platform: variance fell by 27.8%, boosting n=4,000/arm conversion power from 77.1% to 83.4% and accelerating test velocity."
      ],
      kpi_labels: [
        "Conversion Rate Lift",
        "CUPED RPU Lift (IDR)",
        "Bayesian P(Treatment > Control)",
        "SRM & Latency Guardrails"
      ],
      kpi_details: [
        "Treatment 13.34% vs Control 11.36% (95% CI [+1.15, +2.82] pp, p=2.88e-06)",
        "CUPED SE Rp 1,611 vs Raw SE Rp 1,896 (r=0.53, 95% CI [Rp 4,607, Rp 10,923])",
        "Beta(1,1) posterior decision: SHIP; 95% credible lift [+1.16, +2.82] pp",
        "Traffic split 12,107 vs 11,893 (chi2=1.91); latency delta remains strictly below 5.0 ms threshold"
      ],
      tldr: {
        problem:
          "The product team wanted to know whether making free shipping easier to reach, plus a suggestion to complete the cart with a bundle, would really make more shoppers buy.",
        finding:
          "Yes. More visitors completed checkout and each session earned more revenue, the traffic split was fair, the page did not slow down, and the result held for both phone and desktop users.",
        action:
          "Roll out the new free-shipping threshold and bundle nudge to all traffic, and make the same noise-reduction technique a standard part of future experiments."
      },
      pipeline_flow: [
        {
          step: "01",
          title: "Raw experiment sessions",
          detail: "One row per checkout session with variant, device, past spend, conversion, revenue and latency.",
          icon: "database"
        },
        {
          step: "02",
          title: "SQL guardrail checks",
          detail: "CTE and window queries verify traffic split, device mix and balance of the pre-experiment covariate.",
          icon: "code"
        },
        {
          step: "03",
          title: "Statistical models",
          detail: "Z-test, CUPED variance reduction, power analysis and a Bayesian Beta-Binomial posterior.",
          icon: "sigma"
        },
        {
          step: "04",
          title: "Ship decision",
          detail: "Expected loss and segment parity turn the evidence into a clear ship or hold call.",
          icon: "target"
        }
      ],
      dataset_profile: {
        summary:
          "One row per checkout session in a randomized two-arm experiment (Control vs Treatment). This is a statistically calibrated synthetic benchmark generated deterministically with a fixed random seed. It is not real company data, but it is built so that past spend predicts revenue, as in real shops, which makes the CUPED technique meaningful.",
        rows_label: "Sessions (Control / Treatment)",
        window_label: "Experiment window",
        source_note:
          "Generated by pipelines/case2_ab_bayesian/generate_data.py into a CSV and analysed by analyze.py, with SQLite CTE guardrail queries run in memory.",
        columns: [
          { name: "session_id", type: "TEXT", unit: "id", meaning: "Unique checkout session identifier." },
          { name: "user_id", type: "TEXT", unit: "id", meaning: "Pseudonymous user identifier (shuffled, not linked to real people)." },
          { name: "variant", type: "TEXT", unit: "category", meaning: "Experiment arm: Control (legacy threshold) or Treatment (new threshold + bundle nudge)." },
          { name: "device_tier", type: "TEXT", unit: "category", meaning: "Mobile or Desktop; used for the segment (Simpson's Paradox) check." },
          { name: "pre_spend_30d", type: "REAL", unit: "IDR", meaning: "User spend in the 30 days before the experiment; the CUPED covariate, measured before treatment." },
          { name: "converted", type: "INTEGER (0/1)", unit: "flag", meaning: "1 if the session ended in a purchase, otherwise 0." },
          { name: "revenue_idr", type: "REAL", unit: "IDR", meaning: "Order revenue for the session; zero when there was no purchase." },
          { name: "page_latency_ms", type: "REAL", unit: "ms", meaning: "Page load time, used as a guardrail so the new design does not slow checkout." }
        ]
      },
      chart_guides: {
        bayesian_posterior: {
          title: "Bayesian posterior of conversion rate",
          caption: "Two bell-shaped curves showing which conversion rates are plausible for Control and for Treatment after seeing the data.",
          how_to_read:
            "The horizontal axis is the conversion rate and the vertical axis is how plausible each rate is. Each curve peaks at the most likely rate. The more the two curves overlap, the less certain it is that one arm is truly better.",
          takeaway:
            "The Treatment curve sits clearly to the right of Control with almost no overlap. That is why the probability that Treatment beats Control is near certain and the expected loss from shipping is negligible."
        },
        power_curve: {
          title: "Statistical power: raw vs CUPED",
          caption: "How likely the test is to detect a true effect as the number of sessions per arm grows, with and without CUPED.",
          how_to_read:
            "The horizontal axis is sample size per arm and the vertical axis is statistical power, the chance of catching a real effect. The dotted line is the common 80% target. A curve that reaches the target with fewer sessions means a faster test.",
          takeaway:
            "The CUPED curve sits above the raw curve at every sample size, so the same experiment reaches reliable conclusions with less traffic or detects smaller effects."
        },
        cuped_comparison: {
          title: "Raw vs CUPED revenue-per-session lift",
          caption: "Side-by-side comparison of the revenue lift, its standard error and its confidence half-width before and after CUPED.",
          how_to_read:
            "Each group of bars is one method (raw or CUPED). Compare the lift bar (the estimate) with the standard error and confidence half-width bars: shorter error bars mean a more precise estimate.",
          takeaway:
            "CUPED gives a slightly different lift with a smaller standard error and a tighter interval, which is the variance reduction shown in the CUPED RPU Lift KPI."
        },
        segment_breakdown: {
          title: "Conversion by device segment",
          caption: "Control vs Treatment conversion rate for Mobile and Desktop users separately.",
          how_to_read:
            "For each device, two bars compare Control and Treatment conversion rate. If Treatment is higher in both groups, the overall result is not an artefact of device mix.",
          takeaway:
            "Treatment wins on both Mobile and Desktop, so there is no Simpson's Paradox reversal and the rollout can be applied across devices."
        }
      },
      equation_guides: [
        {
          name: "SRM check & two-proportion Z-test",
          intuition:
            "In business terms: first confirm traffic was split fairly, then test whether the conversion difference is bigger than random chance would produce."
        },
        {
          name: "CUPED adjustment",
          intuition:
            "In business terms: use what customers spent before the test to remove predictable noise from revenue, so the true effect of the change is easier to see."
        },
        {
          name: "Power & minimum detectable effect",
          intuition:
            "In business terms: it tells how many sessions are needed to reliably spot an effect of a given size, so tests are neither too short nor wastefully long."
        },
        {
          name: "Bayesian posterior & expected loss",
          intuition:
            "In business terms: it expresses the chance one version is better and how many conversion points we would give up by choosing wrongly, which is a direct ship-or-hold risk."
        }
      ],
      sql_guides: [
        {
          title: "SRM & guardrail summary",
          purpose: "Counts sessions per variant, computes each arm's share of traffic and the latency guardrail so assignment problems show up before analysis."
        },
        {
          title: "Device stratification check",
          purpose: "Computes conversion rate and revenue per variant within each device tier to catch Simpson's Paradox reversals."
        },
        {
          title: "Covariate quartile balance",
          purpose: "Splits users into quartiles of past 30-day spend and checks both arms are balanced and that revenue rises with past spend."
        }
      ],
      glossary: [
        { term: "SRM (Sample Ratio Mismatch)", definition: "A check that the number of users in each arm matches the planned split. If not, the experiment setup may be broken and results cannot be trusted." },
        { term: "CUPED", definition: "A technique that uses each user's behaviour before the test to cancel out normal differences between users, giving a sharper estimate from the same data." },
        { term: "P-Value", definition: "How surprising the observed difference would be if the change had no effect at all. A very small value means chance alone is an unlikely explanation." },
        { term: "Expected Loss", definition: "The average amount of conversion we would give up if we picked a version and it turned out to be the worse one." },
        { term: "Simpson's Paradox", definition: "When a trend seen in the overall data reverses inside each subgroup. Checking Mobile and Desktop separately guards against this." }
      ],
      limitations: [
        {
          title: "Synthetic, calibrated data",
          detail: "The sessions are a deterministic synthetic benchmark with a built-in positive effect, so the size of the lift illustrates the method rather than a real business result."
        },
        {
          title: "Independence and novelty assumptions",
          detail: "Tests assume sessions are independent and that the effect is stable over time. In a live test, repeat users and novelty effects could change the result."
        },
        {
          title: "Revenue extrapolation",
          detail: "The monthly revenue estimate scales the per-session lift by assumed monthly traffic and does not account for seasonality or margin impact of the lower free-shipping threshold."
        },
        {
          title: "Production next steps",
          detail: "Run the experiment on live traffic with a pre-registered sample size, monitor guardrails continuously, track longer-term retention and add a holdout group after rollout."
        }
      ]
    },

    id: {
      title: "Product Growth & Eksperimen Harga Checkout (SRM, CUPED & Bayesian A/B)",
      subtitle: "Evaluasi Ambang Gratis Ongkir & Smart Bundle Nudge dengan Reduksi Varians & Expected Loss",
      domain: "Eksperimen Produk & Analitik Konversi",
      business_problem:
        "Tim Product Growth ingin menguji ambang gratis ongkir adaptif IDR 120.000 yang dipasangkan dengan smart bundle nudge pelengkap keranjang, dibandingkan ambang lama IDR 150.000. Karena pendapatan per sesi e-commerce sangat condong ke kanan (right-skewed) dan banyak bernilai nol (zero-inflated), A/B test biasa menghasilkan interval kepercayaan lebar dan pergeseran komposisi Mobile vs Desktop yang tersembunyi. Pipeline ini menerapkan validitas SRM, reduksi varians CUPED, paritas segmen terstratifikasi, dan keputusan berbasis Bayesian expected loss.",
      executive_summary:
        "Dari 24.000 sesi checkout yang diacak (SRM chi2=1,91, p=0,167), penurunan ambang gratis ongkir dengan smart bundle nudge menaikkan konversi sebesar +1,99 pp (11,36% -> 13,34%, p=2,88e-06) dan pendapatan per sesi terkoreksi CUPED sebesar +Rp 7.765. Penyesuaian kovariat pengeluaran 30 hari sebelumnya memangkas varians estimator RPU sebesar 27,8%, sementara model Bayesian Beta-Binomial menghasilkan P(B > A) = 100,00% dengan expected loss 0,0000 pp (SHIP).",
      methodology_steps: [
        "Mengaudit integritas pembagian traffic dengan uji Sample Ratio Mismatch (SRM) chi-square Pearson terhadap pembagian 50/50, serta memverifikasi guardrail latensi halaman <5 ms.",
        "Menjalankan query SQLite CTE dan window in-memory untuk memeriksa porsi varian, komposisi perangkat, dan keseimbangan kuartil kovariat pra-eksperimen.",
        "Menghitung uji Z dua proporsi, interval kepercayaan 95% unpooled, serta kurva power statistik / MDE mentah vs CUPED.",
        "Menerapkan penyesuaian CUPED memakai pre_spend_30d (theta = Cov(Y,X)/Var(X)) untuk mengecilkan standard error RPU dan menghilangkan noise pra-tes.",
        "Menstratifikasi lift konversi dan lift RPU CUPED pada tier Mobile dan Desktop (pemeriksaan Simpson's Paradox) serta menurunkan keputusan ship Monte Carlo Beta(1,1)."
      ],
      business_recommendations: [
        "RILIS (SHIP) ambang gratis ongkir Rp 120 ribu + smart bundle nudge ke 100% traffic: Bayesian P(B > A) = 100,00% dengan risiko kerugian nyaris nol (expected loss 0,0000 pp dibanding biaya peluang 1,99 pp bila menahan rilis).",
        "Raih potensi tambahan pendapatan checkout sekitar Rp 186,37 Jt/bulan (estimasi CUPED +Rp 7.765/sesi pada 24.000 sesi bulanan, p=1,44e-06).",
        "Terapkan serentak pada Mobile (lift konversi +1,34 pp, RPU +Rp 5.513) maupun Desktop (lift konversi +3,14 pp, RPU +Rp 11.913) tanpa pembalikan Simpson's Paradox dan dampak latensi hanya +1,10 ms.",
        "Standardisasi penyesuaian CUPED berbasis pre_spend_30d di seluruh platform eksperimen: varians turun 27,8%, meningkatkan statistical power pada n=4.000/varian dari 77,1% menjadi 83,4% sehingga kecepatan eksperimen meningkat."
      ],
      kpi_labels: [
        "Lift Conversion Rate",
        "Lift RPU CUPED (IDR)",
        "Bayesian P(Treatment > Control)",
        "Guardrail SRM & Latensi"
      ],
      kpi_details: [
        "Treatment 13,34% vs Control 11,36% (CI 95% [+1,15, +2,82] pp, p=2,88e-06)",
        "SE CUPED Rp 1.611 vs SE mentah Rp 1.896 (r=0,53, CI 95% [Rp 4.607, Rp 10.923])",
        "Keputusan posterior Beta(1,1): SHIP; lift kredibel 95% [+1,16, +2,82] pp",
        "Pembagian traffic 12.107 vs 11.893 (chi2=1,91); selisih latensi tetap jauh di bawah ambang 5,0 ms"
      ],
      tldr: {
        problem:
          "Tim produk ingin tahu apakah membuat gratis ongkir lebih mudah dicapai, ditambah saran bundel untuk melengkapi keranjang, benar-benar membuat lebih banyak pembeli menyelesaikan pembelian.",
        finding:
          "Ya. Lebih banyak pengunjung menyelesaikan checkout dan tiap sesi menghasilkan pendapatan lebih besar, pembagian traffic adil, halaman tidak melambat, dan hasilnya konsisten untuk pengguna ponsel maupun desktop.",
        action:
          "Luncurkan ambang gratis ongkir baru dan bundle nudge ke seluruh traffic, serta jadikan teknik pengurang noise yang sama sebagai standar eksperimen berikutnya."
      },
      pipeline_flow: [
        {
          step: "01",
          title: "Sesi eksperimen mentah",
          detail: "Satu baris per sesi checkout berisi varian, perangkat, pengeluaran sebelumnya, konversi, pendapatan, dan latensi.",
          icon: "database"
        },
        {
          step: "02",
          title: "Pemeriksaan guardrail SQL",
          detail: "Query CTE dan window memverifikasi pembagian traffic, komposisi perangkat, dan keseimbangan kovariat pra-eksperimen.",
          icon: "code"
        },
        {
          step: "03",
          title: "Model statistik",
          detail: "Uji Z, reduksi varians CUPED, analisis power, dan posterior Bayesian Beta-Binomial.",
          icon: "sigma"
        },
        {
          step: "04",
          title: "Keputusan ship",
          detail: "Expected loss dan paritas segmen mengubah bukti menjadi keputusan jelas: luncurkan atau tahan.",
          icon: "target"
        }
      ],
      dataset_profile: {
        summary:
          "Satu baris per sesi checkout dalam eksperimen terandomisasi dua kelompok (Control vs Treatment). Ini adalah benchmark sintetis yang dikalibrasi secara statistik dan dibuat secara deterministik dengan seed acak tetap. Ini bukan data perusahaan sungguhan, tetapi dirancang agar pengeluaran sebelumnya memprediksi pendapatan seperti di toko online sungguhan, sehingga teknik CUPED menjadi bermakna.",
        rows_label: "Sesi (Control / Treatment)",
        window_label: "Jendela eksperimen",
        source_note:
          "Dibuat oleh pipelines/case2_ab_bayesian/generate_data.py ke file CSV dan dianalisis oleh analyze.py, dengan query guardrail SQLite CTE dijalankan di memori.",
        columns: [
          { name: "session_id", type: "TEXT", unit: "id", meaning: "Pengenal unik sesi checkout." },
          { name: "user_id", type: "TEXT", unit: "id", meaning: "Pengenal pengguna berupa pseudonim (diacak, tidak terkait orang sungguhan)." },
          { name: "variant", type: "TEXT", unit: "kategori", meaning: "Kelompok eksperimen: Control (ambang lama) atau Treatment (ambang baru + bundle nudge)." },
          { name: "device_tier", type: "TEXT", unit: "kategori", meaning: "Mobile atau Desktop; dipakai untuk pemeriksaan segmen (Simpson's Paradox)." },
          { name: "pre_spend_30d", type: "REAL", unit: "IDR", meaning: "Pengeluaran pengguna 30 hari sebelum eksperimen; kovariat CUPED, diukur sebelum perlakuan." },
          { name: "converted", type: "INTEGER (0/1)", unit: "flag", meaning: "1 jika sesi berakhir dengan pembelian, selain itu 0." },
          { name: "revenue_idr", type: "REAL", unit: "IDR", meaning: "Pendapatan pesanan pada sesi tersebut; nol bila tidak ada pembelian." },
          { name: "page_latency_ms", type: "REAL", unit: "ms", meaning: "Waktu muat halaman, dipakai sebagai guardrail agar desain baru tidak memperlambat checkout." }
        ]
      },
      chart_guides: {
        bayesian_posterior: {
          title: "Posterior Bayesian conversion rate",
          caption: "Dua kurva lonceng yang menunjukkan conversion rate mana yang masuk akal untuk Control dan Treatment setelah melihat data.",
          how_to_read:
            "Sumbu horizontal adalah conversion rate dan sumbu vertikal adalah seberapa masuk akal tiap nilai. Setiap kurva memuncak di nilai yang paling mungkin. Semakin besar tumpang tindih kedua kurva, semakin tidak pasti bahwa satu kelompok benar-benar lebih baik.",
          takeaway:
            "Kurva Treatment berada jelas di kanan Control dengan hampir tanpa tumpang tindih. Karena itu peluang Treatment mengungguli Control hampir pasti dan expected loss dari peluncuran dapat diabaikan."
        },
        power_curve: {
          title: "Power statistik: mentah vs CUPED",
          caption: "Seberapa besar peluang tes mendeteksi efek nyata seiring bertambahnya jumlah sesi per kelompok, dengan dan tanpa CUPED.",
          how_to_read:
            "Sumbu horizontal adalah ukuran sampel per kelompok dan sumbu vertikal adalah power statistik, yaitu peluang menangkap efek yang nyata. Garis putus-putus adalah target umum 80%. Kurva yang mencapai target dengan sesi lebih sedikit berarti tes lebih cepat.",
          takeaway:
            "Kurva CUPED berada di atas kurva mentah pada setiap ukuran sampel, sehingga eksperimen yang sama mencapai kesimpulan andal dengan traffic lebih sedikit atau dapat mendeteksi efek yang lebih kecil."
        },
        cuped_comparison: {
          title: "Lift pendapatan per sesi: mentah vs CUPED",
          caption: "Perbandingan berdampingan antara lift pendapatan, standard error, dan setengah lebar interval kepercayaan sebelum dan sesudah CUPED.",
          how_to_read:
            "Tiap kelompok batang adalah satu metode (mentah atau CUPED). Bandingkan batang lift (estimasi) dengan batang standard error dan setengah lebar interval kepercayaan: batang error yang lebih pendek berarti estimasi lebih presisi.",
          takeaway:
            "CUPED memberi lift yang sedikit berbeda dengan standard error lebih kecil dan interval lebih ketat, yaitu reduksi varians yang ditunjukkan pada KPI Lift RPU CUPED."
        },
        segment_breakdown: {
          title: "Konversi per segmen perangkat",
          caption: "Conversion rate Control vs Treatment untuk pengguna Mobile dan Desktop secara terpisah.",
          how_to_read:
            "Untuk tiap perangkat, dua batang membandingkan conversion rate Control dan Treatment. Jika Treatment lebih tinggi di kedua kelompok, hasil keseluruhan bukan artefak dari komposisi perangkat.",
          takeaway:
            "Treatment menang di Mobile maupun Desktop, jadi tidak ada pembalikan Simpson's Paradox dan peluncuran dapat diterapkan di semua perangkat."
        }
      },
      equation_guides: [
        {
          name: "Pemeriksaan SRM & uji Z dua proporsi",
          intuition:
            "Artinya dalam bisnis: pertama pastikan traffic dibagi secara adil, lalu uji apakah selisih konversi lebih besar daripada yang bisa dihasilkan kebetulan acak."
        },
        {
          name: "Penyesuaian CUPED",
          intuition:
            "Artinya dalam bisnis: memakai pengeluaran pelanggan sebelum tes untuk menyingkirkan noise yang bisa diprediksi dari pendapatan, sehingga efek asli perubahan lebih mudah terlihat."
        },
        {
          name: "Power & minimum detectable effect",
          intuition:
            "Artinya dalam bisnis: menunjukkan berapa sesi yang dibutuhkan untuk mendeteksi efek berukuran tertentu secara andal, sehingga tes tidak terlalu singkat dan tidak berlebihan lama."
        },
        {
          name: "Posterior Bayesian & expected loss",
          intuition:
            "Artinya dalam bisnis: menyatakan peluang satu versi lebih baik dan berapa poin konversi yang hilang bila salah pilih, yaitu risiko langsung untuk keputusan luncurkan atau tahan."
        }
      ],
      sql_guides: [
        {
          title: "Ringkasan SRM & guardrail",
          purpose: "Menghitung sesi per varian, porsi traffic tiap kelompok, dan guardrail latensi agar masalah pembagian muncul sebelum analisis."
        },
        {
          title: "Pemeriksaan stratifikasi perangkat",
          purpose: "Menghitung conversion rate dan pendapatan per varian di tiap tier perangkat untuk menangkap pembalikan Simpson's Paradox."
        },
        {
          title: "Keseimbangan kuartil kovariat",
          purpose: "Membagi pengguna ke kuartil pengeluaran 30 hari sebelumnya, lalu memeriksa kedua kelompok seimbang dan pendapatan naik seiring pengeluaran sebelumnya."
        }
      ],
      glossary: [
        { term: "SRM (Sample Ratio Mismatch)", definition: "Pemeriksaan bahwa jumlah pengguna di tiap kelompok sesuai rencana pembagian. Jika tidak, pengaturan eksperimen mungkin bermasalah dan hasilnya tidak bisa dipercaya." },
        { term: "CUPED", definition: "Teknik yang memakai perilaku pengguna sebelum tes untuk menghapus perbedaan normal antar pengguna, sehingga estimasi lebih tajam dari data yang sama." },
        { term: "P-Value", definition: "Seberapa mengejutkan selisih yang teramati andai perubahan tidak berpengaruh sama sekali. Nilai yang sangat kecil berarti kebetulan murni kecil kemungkinannya menjadi penjelasan." },
        { term: "Expected Loss", definition: "Rata-rata konversi yang hilang bila kita memilih satu versi dan ternyata itu versi yang lebih buruk." },
        { term: "Simpson's Paradox", definition: "Kondisi saat tren pada data keseluruhan berbalik di dalam tiap subkelompok. Memeriksa Mobile dan Desktop secara terpisah melindungi dari hal ini." }
      ],
      limitations: [
        {
          title: "Data sintetis terkalibrasi",
          detail: "Sesi adalah benchmark sintetis deterministik dengan efek positif yang sengaja dibangun, sehingga besar lift menggambarkan metode, bukan hasil bisnis nyata."
        },
        {
          title: "Asumsi independensi dan efek kebaruan",
          detail: "Uji mengasumsikan sesi independen dan efek stabil sepanjang waktu. Pada tes langsung, pengguna berulang dan efek kebaruan (novelty) dapat mengubah hasil."
        },
        {
          title: "Ekstrapolasi pendapatan",
          detail: "Estimasi pendapatan bulanan mengalikan lift per sesi dengan asumsi traffic bulanan dan belum memperhitungkan musiman maupun dampak margin dari ambang gratis ongkir yang lebih rendah."
        },
        {
          title: "Langkah lanjutan ke produksi",
          detail: "Jalankan eksperimen pada traffic langsung dengan ukuran sampel yang didaftarkan lebih dulu, pantau guardrail terus-menerus, lacak retensi jangka panjang, dan tambahkan kelompok holdout setelah peluncuran."
        }
      ]
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
