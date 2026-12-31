/**
 * VERITAXA v3.0 — Suíte Jurídico-Pericial 100% Paga (Zero Produto Gratuito)
 * 1) Impugnação Automática de Cálculos (Sentença x Laudo/Planilha — Híbrido Determinístico + IA Gemini) [Carro-Chefe]
 * 2) Revisão Bancária & Superendividamento em Lote (Multi-PDF CCBs / CSV + Petição Integrada + Excel Consolidado)
 * 3) Grafo Forense Interativo Sofisticado (para leigos, clientes e juízes + Export PNG/SVG)
 * 4) Auditoria Individual + BACEN Ao Vivo + RMC/RCC + Superendividamento 60m + Lei de Benford
 * 5) Paywall Total (zero resultados exibidos sem licença VTX-... validada no Cloudflare KV + Mercado Pago Pix/Cartão)
 */
(function () {
  "use strict";

  const VERITAXA_PAYWALL = {
    apiBase: "https://veritaxa-api.veritaxa.workers.dev",
    zeroFreeTier: true,
    mpConfigured: true,
    aiConfigured: false,
    pricing: {
      zeroFreeTier: true,
      promoActive: true,
      consentTermVersion: "VTX-TERMO-2026-V1",
      promoLabelPt: "Oferta de Inauguração — Preço Fundador (30 dias)",
      promoLabelEn: "Launch Offer — Founder Pricing (30 days)",
      promoEndsAt: "2027-01-29T23:59:59-03:00",
      directExpertHiring: {
        hourlyRateBrl: 574.00,
        basisPt: "Valor-piso da Hora de Trabalho do Economista (VHTE), corrigido anualmente por Portaria específica do Conselho Federal de Economia (COFECON).",
        basisEn: "Economist Minimum Hourly Fee (VHTE), adjusted annually by official Ordinance of Brazil's Federal Council of Economics (COFECON).",
        contactOnly: true,
        email: "peritojudicialfinanceiro@gmail.com",
        whatsappDigits: "5561983555185",
        whatsappDisplayPt: "(61) 98355-5185",
        whatsappDisplayEn: "+55 (61) 98355-5185",
      },
      plans: {
        demo_impugnacao: { id: "demo_impugnacao", category: "demo", namePt: "Demo: Impugnação Art. 525 CPC", nameEn: "Demo: Calculation Challenge", badgePt: "Taxa Simbólica Admin • 24h", badgeEn: "Symbolic Admin Fee • 24h", price: 2.00, regularPrice: 2.00, refundable7d: false, durationLabelPt: "24h: Amostra real (caso fictício) com Grafo, Matriz e Excel aberto", durationLabelEn: "24h: Real sample (fictitious case) with Graph, Matrix & Open Excel", entitlements: ["demo_impugnacao"] },
        demo_contrato: { id: "demo_contrato", category: "demo", namePt: "Demo: Auditoria Bancária & BACEN", nameEn: "Demo: Loan & Central Bank Audit", badgePt: "Taxa Simbólica Admin • 24h", badgeEn: "Symbolic Admin Fee • 24h", price: 2.00, regularPrice: 2.00, refundable7d: false, durationLabelPt: "24h: Amostra real Consignado SGS 25468, Cascata STJ e Excel", durationLabelEn: "24h: Real Loan Audit sample, Fee Cascade & 3-Tab Open Excel", entitlements: ["demo_contrato"] },
        demo_super: { id: "demo_super", category: "demo", namePt: "Demo: Superendividamento (60m)", nameEn: "Demo: Over-Indebtedness (60m)", badgePt: "Taxa Simbólica Admin • 24h", badgeEn: "Symbolic Admin Fee • 24h", price: 2.00, regularPrice: 2.00, refundable7d: false, durationLabelPt: "24h: Amostra real Plano 60m, Grafo Familiar e Rateio Pari Passu", durationLabelEn: "24h: Real 60m Debt Plan sample, Family Graph & Pro-Rata Excel", entitlements: ["demo_super"] },
        pass24h: { id: "pass24h", category: "suite", namePt: "Passe Individual 24h", nameEn: "24h Individual Pass", badgePt: "Consumo Imediato • Sem Devolução", badgeEn: "Instant Use • Non-Refundable", price: 29.90, regularPrice: 49.90, refundable7d: false, durationLabelPt: "24h: Contratos, RMC, Superendiv., Benford + Grafo (Demo R$ 2 disponível)", durationLabelEn: "24h: Loans, RMC, Debt Plan, Benford + Graph (R$ 2 Demo available)", entitlements: ["contract", "rmc", "super", "benford", "graph"] },
        pro_lote: { id: "pro_lote", category: "suite", namePt: "PRO Lote & Recorrência", nameEn: "PRO Law Firm Batch", badgePt: "Consumo Imediato • 30 dias", badgeEn: "Instant Use • 30 Days", price: 59.90, regularPrice: 119.90, refundable7d: false, durationLabelPt: "30 dias: Revisão & Superendiv. em Lote + Petição + Grafo", durationLabelEn: "30 days: Multi-Loan Batch Audit + Brief + Graph", entitlements: ["contract", "rmc", "super", "benford", "batch", "graph"] },
        impugnacao: { id: "impugnacao", category: "suite", namePt: "Impugnação de Cálculos PRO", nameEn: "Calculation Challenge PRO (AI)", badgePt: "Carro-Chefe • Consumo Imediato 48h", badgeEn: "Flagship • Instant Use 48h", price: 97.00, regularPrice: 197.00, refundable7d: false, durationLabelPt: "48h: Sentença x Laudo (IA) + Excesso Art. 525 + Grafo", durationLabelEn: "48h: Judgment vs. Claim (AI) + Excess Audit + Graph", entitlements: ["impugnacao", "graph"] },
        black_mensal: { id: "black_mensal", category: "suite", namePt: "VERITAXA BLACK Mensal", nameEn: "VERITAXA BLACK Monthly", badgePt: "✓ Garantia 7 Dias • Demos Inclusas + Add-on Laudo", badgeEn: "✓ 7-Day Refund • All Demos + Expert Add-on", price: 149.90, regularPrice: 279.90, refundable7d: true, durationLabelPt: "30d: Acesso Total + 7d arrependimento + direito ao Laudo Assinado (R$ 274)", durationLabelEn: "30d: Full Suite + 7-day refund + Signed Expert Report add-on (R$ 274)", entitlements: ["contract", "rmc", "super", "benford", "batch", "impugnacao", "graph", "demo_impugnacao", "demo_contrato", "demo_super", "black_perks"] },
        black_anual: { id: "black_anual", category: "suite", namePt: "VERITAXA BLACK Anual", nameEn: "VERITAXA BLACK Annual", badgePt: "✓ Garantia 7 Dias • R$ 83,08/mês + Add-on Laudo", badgeEn: "✓ 7-Day Refund • Best Annual + Expert Add-on", price: 997.00, regularPrice: 1797.00, refundable7d: true, durationLabelPt: "12m: Acesso Total + 7d arrependimento + direito ao Laudo Assinado (R$ 274)", durationLabelEn: "12m: Unlimited Suite + 7-day refund + Signed Expert Report add-on (R$ 274)", entitlements: ["contract", "rmc", "super", "benford", "batch", "impugnacao", "graph", "demo_impugnacao", "demo_contrato", "demo_super", "black_perks"] },
        laudo_perito_black: { id: "laudo_perito_black", category: "black_addon", requiresBlack: true, namePt: "Laudo Técnico Assinado pelo Perito (Exclusivo BLACK)", nameEn: "Signed Forensic Expert Report (BLACK Exclusive)", badgePt: "Exclusivo BLACK • Assinatura Digital do Perito", badgeEn: "BLACK Exclusive • Digitally Signed by Expert", price: 274.00, regularPrice: 574.00, refundable7d: false, durationLabelPt: "1 Laudo Técnico do caso concreto com assinatura digital (CORECON-DF 6642 / CNPEF 1133)", durationLabelEn: "1 Concrete-Case Technical Report digitally signed by licensed Forensic Economist", entitlements: ["laudo_perito_black"] },
      },
    },
  };

  const MODULE_RECOMMENDED_PLAN = {
    impugnacao: "impugnacao",
    batch: "pro_lote",
    contract: "pass24h",
    rmc: "pass24h",
    super: "pass24h",
    benford: "pass24h",
  };

  const MODULE_VAULT_META = {
    impugnacao: {
      title: "Impugnação Automática de Cálculos (Sentença × Laudo/Planilha)",
      subtitle: "Produto Carro-Chefe VERITAXA: apuração determinística do Excesso de Execução (art. 525, § 4º CPC), Grafo Visual Sentença × Cálculo, Planilha Excel aberta e Peça de Impugnação redigida por tópicos (Motor + IA).",
      bullets: [
        "Confronto exato Sentença × Cálculo/Laudo Impugnado",
        "Quantificação do Excesso de Execução (R$ e %)",
        "Grafo Interativo Explicativo (exportável PNG/SVG)",
        "Peça de Impugnação redigida + Excel com fórmulas abertas",
      ],
      recPlan: "impugnacao",
    },
    batch: {
      title: "Revisão Bancária & Superendividamento em Lote (Multi-Contratos)",
      subtitle: "Suba vários PDFs de CCBs ou carteira CSV, audite todos contra o BACEN (SGS) em segundos, visualize o Grafo Consolidado e gere a Petição Inicial Completa Integrada ao Lote + Excel.",
      bullets: [
        "Auditoria simultânea de múltiplos contratos na API BACEN",
        "Ranking de abusividade + Efeito Cascata de tarifas STJ",
        "Grafo Consolidado da Carteira (para clientes e juízes)",
        "Petição Inicial Integrada + envio em 1 clique ao Plano 60m",
      ],
      recPlan: "pro_lote",
    },
    contract: {
      title: "Auditoria Pericial de Contrato & Grafo Explicativo BACEN",
      subtitle: "Acesso 100% exclusivo para clientes VERITAXA: desbloqueie a TIR real, o confronto oficial BACEN (SGS), o Efeito Cascata STJ, o Grafo Interativo para leigos, a Planilha Excel aberta e a Petição + 8 Quesitos.",
      bullets: [
        "TIR Efetiva Real + Taxa Média Oficial BACEN ao vivo",
        "Grafo Interativo Explicativo (PNG/SVG para petição)",
        "Recálculo completo Price, SAC e Método de Gauss (MAJS)",
        "Excel 3 abas com fórmulas abertas + Petição e 8 Quesitos",
      ],
      recPlan: "pass24h",
    },
    rmc: {
      title: "Diagnóstico Pericial de Conversão RMC / RCC (Cartão Consignado)",
      subtitle: "Desbloqueie a conversão completa para Empréstimo Consignado Tradicional à Taxa Média BACEN (SGS 25468), indébito simples e em dobro (art. 42 CDC) e saldo remanescente justo.",
      bullets: [
        "Conversão RMC/RCC para Consignado Padrão (SGS 25468)",
        "Apuração de indébito simples e em dobro (CDC)",
        "Saldo devedor remanescente justo ou excedente pós-quitação",
        "Acesso incluso no Passe 24h, PRO Lote e VERITAXA BLACK",
      ],
      recPlan: "pass24h",
    },
    super: {
      title: "Plano de Superendividamento em 60 Meses + Grafo Familiar (Lei 14.181/2021)",
      subtitle: "Desbloqueie o rateio proporcional entre credores (pari passu), a preservação do Mínimo Existencial, o Grafo Explicativo para Audiência, a Planilha Excel aberta e a Minuta pronta (art. 104-A CDC).",
      bullets: [
        "Preservação do Mínimo Existencial + carência até 180 dias",
        "Grafo Visual Didático para audiência de conciliação",
        "Tabela de rateio proporcional entre múltiplos bancos",
        "Excel aberto + Minuta completa do Plano em Bloco",
      ],
      recPlan: "pass24h",
    },
    benford: {
      title: "Auditoria Forense Estatística — Lei de Benford (Critério Nigrini)",
      subtitle: "Desbloqueie o teste completo de conformidade de 1º dígito (MAD e Qui-Quadrado) para detectar manipulações em extratos, tarifas bancárias e lançamentos empresariais.",
      bullets: [
        "Cálculo exato de MAD (Mean Absolute Deviation) e Qui-Quadrado",
        "Classificação forense automática pelo critério de Nigrini",
        "Desvio dígito a dígito (1 a 9) em pontos percentuais",
        "Acesso incluso no Passe 24h, PRO Lote e VERITAXA BLACK",
      ],
      recPlan: "pass24h",
    },
  };

  const MODULE_VAULT_META_EN = {
    impugnacao: {
      title: "Automated Calculation Challenge (Judgment × Opposing Report)",
      subtitle: "VERITAXA Flagship Product: deterministic Excess Execution audit, Judgment × Claim Visual Graph, open-formula Excel workbook, and AI-assisted structured challenge brief.",
      bullets: [
        "Exact Judgment vs. Opposing Calculation cross-check",
        "Quantified Excess Execution overcharge (amount & %)",
        "Interactive Layperson & Court Graph (PNG/SVG export)",
        "Ready-to-review Challenge Brief + open-formula Excel",
      ],
      recPlan: "impugnacao",
    },
    batch: {
      title: "Law Firm Batch Banking & Over-Indebtedness Audit (Multi-Loan)",
      subtitle: "Upload multiple loan PDFs or CSV rows, benchmark every contract against official Central Bank series (SGS) in seconds, view the Portfolio Graph, and generate an Integrated Brief + Excel.",
      bullets: [
        "Simultaneous multi-contract Central Bank (SGS) audit",
        "Abusiveness ranking + bundled fee cascade detection",
        "Consolidated Portfolio Graph (for clients & judges)",
        "Integrated Complaint + 1-click export to 60-Month Plan",
      ],
      recPlan: "pro_lote",
    },
    contract: {
      title: "Forensic Loan Audit & Interactive Central Bank Graph",
      subtitle: "100% paid VERITAXA suite: unlock true effective IRR, live Central Bank (SGS) benchmark, bundled fee cascade impact, Layperson Graph, open-formula Excel, and Brief + 8 Expert Questions.",
      bullets: [
        "True Effective IRR + Live Official Central Bank Average",
        "Interactive Layperson Graph (PNG/SVG for filings)",
        "Full Price, SAC & Gauss (Simple Interest) recalculations",
        "3-tab open-formula Excel + Technical Brief & 8 Questions",
      ],
      recPlan: "pass24h",
    },
    rmc: {
      title: "RMC / RCC Payroll Credit Card Conversion Audit",
      subtitle: "Unlock full conversion into a standard fixed-term payroll loan at the official Central Bank rate (SGS 25468), simple & double overpayment totals, and fair remaining balance.",
      bullets: [
        "RMC/RCC conversion to standard payroll loan (SGS 25468)",
        "Simple and double statutory restitution calculation",
        "Fair remaining balance or post-payoff surplus",
        "Included in 24h Pass, PRO Batch, and VERITAXA BLACK",
      ],
      recPlan: "pass24h",
    },
    super: {
      title: "60-Month Over-Indebtedness Restructuring Plan + Family Graph",
      subtitle: "Unlock pro-rata creditor allocation (pari passu), essential living minimum protection, visual Hearing Graph, open-formula Excel workbook, and structured legal plan draft.",
      bullets: [
        "Living minimum protection + up to 180-day grace period",
        "Didactic Visual Graph ready for conciliation hearings",
        "Pro-rata allocation schedule across multiple lenders",
        "Open-formula Excel + complete restructuring draft",
      ],
      recPlan: "pass24h",
    },
    benford: {
      title: "Forensic Statistical Audit — Benford's Law (Nigrini Criteria)",
      subtitle: "Unlock full first-digit conformity testing (MAD & Chi-Square) to detect anomalies in bank statements, fee ledgers, and corporate financial data.",
      bullets: [
        "Exact MAD (Mean Absolute Deviation) & Chi-Square scores",
        "Automatic forensic classification by Nigrini thresholds",
        "Digit-by-digit (1–9) deviation breakdown in p.p.",
        "Included in 24h Pass, PRO Batch, and VERITAXA BLACK",
      ],
      recPlan: "pass24h",
    },
  };

  let activeLicense = null;
  let pendingProAction = null;
  let selectedPlanId = "impugnacao";
  let selectedModalCategory = "suite";
  let currentMode = "contract";
  let pixPollTimer = null;
  let promoCountdownTimer = null;
  const licenseListeners = [];

  function isValidCpfCnpjClient(raw) {
    const digits = String(raw || "").replace(/\D/g, "");
    if (digits.length !== 11 && digits.length !== 14) return false;
    if (/^(\d)\1+$/.test(digits)) return false;
    if (digits.length === 11) {
      let sum = 0;
      for (let i = 0; i < 9; i++) sum += Number(digits[i]) * (10 - i);
      let d1 = (sum * 10) % 11;
      if (d1 === 10) d1 = 0;
      if (d1 !== Number(digits[9])) return false;
      sum = 0;
      for (let i = 0; i < 10; i++) sum += Number(digits[i]) * (11 - i);
      let d2 = (sum * 10) % 11;
      if (d2 === 10) d2 = 0;
      return d2 === Number(digits[10]);
    }
    const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const w2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    let s1 = 0;
    for (let i = 0; i < 12; i++) s1 += Number(digits[i]) * w1[i];
    const r1 = s1 % 11 < 2 ? 0 : 11 - (s1 % 11);
    if (r1 !== Number(digits[12])) return false;
    let s2 = 0;
    for (let i = 0; i < 13; i++) s2 += Number(digits[i]) * w2[i];
    const r2 = s2 % 11 < 2 ? 0 : 11 - (s2 % 11);
    return r2 === Number(digits[13]);
  }

  function isBlackActive() {
    if (!activeLicense) activeLicense = loadSavedLicense();
    if (!activeLicense || !activeLicense.expiresAt || Date.now() >= activeLicense.expiresAt) return false;
    const ents = Array.isArray(activeLicense.entitlements) ? activeLicense.entitlements : [];
    return activeLicense.planId === "black_mensal" || activeLicense.planId === "black_anual" || ents.includes("black_perks");
  }

  function notifyLicenseListeners() {
    for (const fn of licenseListeners) {
      try { fn(activeLicense); } catch (_) {}
    }
  }

  const pageCfg = window.VERITAXA_PAGE || {
    lang: "pt",
    defaultModality: "consignado_inss",
    defaultMode: "contract",
    assetBase: "assets/",
  };
  const isEn = pageCfg.lang === "en";

  let lastReport = null;
  let lastBacenCode = 25468;
  let lastSuperPlan = null;
  let lastImpReport = null;
  let lastBatchResult = null;
  let batchContracts = (window.VeritaxaBatch && window.VeritaxaBatch.SAMPLE_BATCH_CONTRACTS
    ? window.VeritaxaBatch.SAMPLE_BATCH_CONTRACTS.map((x) => ({ ...x })) : []);

  let superDebts = [
    { creditor: "Banco A (Consignado)", modality: "Consignado", balance: 28000, currentPayment: 1120 },
    { creditor: "Banco B (Empréstimo Pessoal)", modality: "Pessoal", balance: 16500, currentPayment: 980 },
    { creditor: "Cartão C (Parcelado/Rotativo)", modality: "Cartão", balance: 11200, currentPayment: 790 },
    { creditor: "Banco D (Cheque Especial)", modality: "Cheque Esp.", balance: 6800, currentPayment: 460 },
  ];

  function $(id) { return document.getElementById(id); }
  function fmtMoney(v) {
    return new Intl.NumberFormat(isEn ? "en-US" : "pt-BR", {
      style: "currency", currency: isEn ? "USD" : "BRL", minimumFractionDigits: 2,
    }).format(v || 0);
  }
  function fmtBrl(v) { return `R$ ${Number(v || 0).toFixed(2).replace(".", ",")}`; }
  function fmtPct(v, dec) { return `${Number(v || 0).toFixed(dec == null ? 2 : dec).replace(".", isEn ? "." : ",")}%`; }

  // ==================== LICENCIAMENTO 100% PAGO (ZERO GRATUITO) ====================
  function loadSavedLicense() {
    try {
      const raw = localStorage.getItem("veritaxa_pro_license");
      if (!raw) return null;
      const obj = JSON.parse(raw);
      if (obj && obj.code && obj.expiresAt && Date.now() < obj.expiresAt) return obj;
      localStorage.removeItem("veritaxa_pro_license");
    } catch (_) {}
    return null;
  }

  function saveLicense(lic) {
    activeLicense = lic;
    try { localStorage.setItem("veritaxa_pro_license", JSON.stringify(lic)); } catch (_) {}
    refreshAllAccessGates();
    notifyLicenseListeners();
  }

  function hasEntitlement(moduleKey) {
    if (!activeLicense) activeLicense = loadSavedLicense();
    if (!activeLicense || !activeLicense.expiresAt || Date.now() >= activeLicense.expiresAt) return false;
    const ents = Array.isArray(activeLicense.entitlements) ? activeLicense.entitlements : [];
    if (String(moduleKey).startsWith("demo_") && isBlackActive()) return true;
    return ents.includes(moduleKey);
  }

  function formatCountdownRemaining(endsAtIso) {
    if (!endsAtIso) return "";
    const diffMs = Date.parse(endsAtIso) - Date.now();
    if (!isFinite(diffMs) || diffMs <= 0) return "";
    const totalSec = Math.floor(diffMs / 1000);
    const days = Math.floor(totalSec / 86400);
    const hrs = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n) => String(n).padStart(2, "0");
    return isEn
      ? `Ends in ${days}d ${pad(hrs)}h ${pad(mins)}m ${pad(secs)}s`
      : `Encerra em ${days}d ${pad(hrs)}h ${pad(mins)}m ${pad(secs)}s`;
  }

  function tickPromoCountdown() {
    const p = VERITAXA_PAYWALL.pricing;
    const txt = p && p.promoActive ? formatCountdownRemaining(p.promoEndsAt) : "";
    document.querySelectorAll(".js-vtx-countdown").forEach((el) => {
      el.textContent = txt;
      el.classList.toggle("hidden", !txt);
    });
  }

  function ensureCountdownTicker() {
    tickPromoCountdown();
    if (!promoCountdownTimer) promoCountdownTimer = setInterval(tickPromoCountdown, 1000);
  }

  function renderTopLicensePill() {
    const pill = $("vtxTopLicenseBtn");
    if (!pill) return;
    if (activeLicense && activeLicense.code && Date.now() < activeLicense.expiresAt) {
      pill.className = "license-topbar-pill active";
      pill.textContent = `✓ ${activeLicense.planName || "PRO Ativo"} (${activeLicense.code})`;
    } else {
      pill.className = "license-topbar-pill";
      pill.textContent = isEn ? "🔒 Unlock / VTX Code" : "🔒 Acesso / Código VTX";
    }
  }

  function renderVaultGate(moduleKey, vaultElId, contentElId) {
    const vaultEl = $(vaultElId);
    const contentEl = $(contentElId);
    if (!vaultEl || !contentEl) return false;
    const unlocked = hasEntitlement(moduleKey);
    if (unlocked) {
      vaultEl.classList.add("hidden");
      contentEl.classList.remove("hidden");
      return true;
    }
    contentEl.classList.add("hidden");
    vaultEl.classList.remove("hidden");
    const metaDict = isEn ? MODULE_VAULT_META_EN : MODULE_VAULT_META;
    const meta = metaDict[moduleKey] || metaDict.contract;
    const pl = (VERITAXA_PAYWALL.pricing.plans || {})[meta.recPlan] || VERITAXA_PAYWALL.pricing.plans.pass24h;
    const planDisplayName = isEn ? (pl.nameEn || pl.namePt) : pl.namePt;
    const promoBadgeTxt = isEn ? (VERITAXA_PAYWALL.pricing.promoLabelEn || VERITAXA_PAYWALL.pricing.promoLabelPt) : VERITAXA_PAYWALL.pricing.promoLabelPt;
    const upgradeNote = activeLicense
      ? `<div class="hint" style="color:#fde68a;margin-bottom:10px;font-weight:700;">${isEn ? `Your current plan (${activeLicense.planName || activeLicense.planId}) does not include this module. Upgrade instantly below:` : `Seu plano atual (${activeLicense.planName || activeLicense.planId}) não inclui este módulo. Faça upgrade instantâneo abaixo:`}</div>`
      : "";
    const rootPrefix = (pageCfg.assetBase || "assets/").replace(/assets\/$/, "");
    const demoHref = `${rootPrefix}${isEn ? "en/demo/" : "demonstracao/"}`;
    vaultEl.innerHTML = `
      <div class="vtx-locked-vault">
        <div class="vtx-vault-icon">&#128274;</div>
        <div style="display:flex;justify-content:center;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
          <span class="pro-promo-badge">${promoBadgeTxt}</span>
          <span class="pro-countdown-pill js-vtx-countdown"></span>
        </div>
        <h3>${meta.title}</h3>
        <p>${meta.subtitle}</p>
        ${upgradeNote}
        <div class="vtx-vault-bullets">
          ${meta.bullets.map((b) => `<div>&#10003; ${b}</div>`).join("")}
        </div>
        <div class="vtx-vault-price-tag">
          <span>${isEn ? "Starting at" : "A partir de"}</span>
          <s>${fmtBrl(pl.regularPrice)}</s>
          <strong>${fmtBrl(pl.price)}</strong>
          <span style="font-size:12px;color:#cbd5e1;">(${planDisplayName})</span>
        </div>
        <div class="btn-row" style="justify-content:center;">
          <button type="button" class="btn btn-gold js-unlock-module" data-plan="${meta.recPlan}">
            ${isEn ? "Unlock Now via Pix (2s) or Card" : "Liberar Agora via Pix (2s) ou Cartão"}
          </button>
          <button type="button" class="btn btn-outline js-unlock-module" data-plan="black_mensal">
            ${isEn ? "View VERITAXA BLACK (All-Access)" : "Ver VERITAXA BLACK (Tudo Incluso)"}
          </button>
        </div>
        <div style="margin-top:14px;">
          <a href="${demoHref}" class="vtx-vault-demo-link">
            &#128065; ${isEn ? "Preview Real Output Sample — R$ 2.00 Symbolic Fee (Free with BLACK Plan) &rarr;" : "Ver Demonstração Real por R$ 2,00 (Taxa Simbólica • Grátis no Plano BLACK) &rarr;"}
          </a>
        </div>
        <div class="hint" style="color:#cbd5e1;margin-top:10px;">
          ${isEn ? "Only VERITAXA BLACK includes a 7-day refund guarantee & free demos; other tiers are instant-consumption digital products. 100% self-service via Mercado Pago." : "Apenas o Plano BLACK possui garantia de desistência de 7 dias e demos inclusas; demais planos são de consumo imediato (com opção de demonstração prévia por R$ 2,00)."}
        </div>
      </div>`;
    vaultEl.querySelectorAll(".js-unlock-module").forEach((btn) => {
      btn.addEventListener("click", () => openPayModal(btn.dataset.plan));
    });
    ensureCountdownTicker();
    return false;
  }

  function refreshAllAccessGates() {
    renderTopLicensePill();
    const gates = [
      ["impugnacao", "impVault", "impResultsContent", () => calculateImpugnacao(false)],
      ["batch", "batchVault", "batchResultsContent", () => calculateBatch()],
      ["contract", "contractVault", "contractResultsContent", () => calculateContract()],
      ["rmc", "rmcVault", "rmcResultsContent", () => calculateRmc()],
      ["super", "superVault", "superResultsContent", () => calculateSuper()],
      ["benford", "benfordVault", "benfordResultsContent", () => calculateBenford()],
    ];
    for (const [mod, vId, cId, runFn] of gates) {
      const ok = renderVaultGate(mod, vId, cId);
      if (ok && mod === currentMode) runFn();
    }
  }

  async function initBillingConfig() {
    activeLicense = loadSavedLicense();
    refreshAllAccessGates();
    try {
      const resp = await fetch(`${VERITAXA_PAYWALL.apiBase}/api/pricing`);
      if (resp.ok) {
        const data = await resp.json();
        if (data && data.ok) {
          VERITAXA_PAYWALL.mpConfigured = Boolean(data.mpConfigured);
          VERITAXA_PAYWALL.aiConfigured = Boolean(data.aiConfigured);
          if (data.pricing && data.pricing.plans) VERITAXA_PAYWALL.pricing = data.pricing;
          refreshAllAccessGates();
        }
      }
    } catch (_) {}

    const params = new URLSearchParams(window.location.search);
    const mpOrder = params.get("mp_order");
    if (mpOrder) checkOrderStatusOnce(mpOrder, true);

    if (activeLicense && activeLicense.code) {
      try {
        const vr = await fetch(`${VERITAXA_PAYWALL.apiBase}/api/verify-code?code=${encodeURIComponent(activeLicense.code)}`);
        if (vr.ok) {
          const vd = await vr.json();
          if (vd.valid) {
            saveLicense({ code: vd.code, planId: vd.planId, planName: vd.planName, entitlements: vd.entitlements, expiresAt: vd.expiresAt });
          } else {
            activeLicense = null;
            try { localStorage.removeItem("veritaxa_pro_license"); } catch (_) {}
            refreshAllAccessGates();
            notifyLicenseListeners();
          }
        }
      } catch (_) {}
    }
  }

  async function checkOrderStatusOnce(orderId, autoNotify) {
    try {
      const resp = await fetch(`${VERITAXA_PAYWALL.apiBase}/api/order-status?orderId=${encodeURIComponent(orderId)}`);
      if (!resp.ok) return null;
      const data = await resp.json();
      if (data.status === "approved" && data.accessCode) {
        const pl = (VERITAXA_PAYWALL.pricing.plans || {})[data.planId];
        saveLicense({
          code: data.accessCode,
          planId: data.planId,
          planName: pl ? pl.namePt : data.planId,
          entitlements: data.entitlements || (pl ? pl.entitlements : []),
          expiresAt: data.expiresAt,
        });
        if (autoNotify) { openPayModal(); showUnlockedState(data.accessCode, data.expiresAt, data.planId, data.consentHash); }
        return data;
      }
      return data;
    } catch (_) { return null; }
  }

  // ==================== MODAL v3.5: PLANOS + ADD-ON LAUDO BLACK + DEMOS R$ 2 + TERMO ASSINADO ====================
  function buildConsentTermHtml(plan) {
    const isBlackPlan = Boolean(plan && plan.refundable7d);
    const isDemoPlan = Boolean(plan && plan.category === "demo");
    const isLaudoAddon = Boolean(plan && plan.id === "laudo_perito_black");
    const planTitle = plan ? (isEn ? (plan.nameEn || plan.namePt) : plan.namePt) : "VERITAXA";
    const planPrice = plan ? fmtBrl(plan.price) : "";

    if (isEn) {
      const policyHighlight = isBlackPlan
        ? `<p><strong>1. 7-DAY WITHDRAWAL GUARANTEE (PLAN VERITAXA BLACK — ART. 49 BRAZILIAN CDC):</strong> Because you selected <strong>${planTitle} (${planPrice})</strong>, you expressly enjoy the <strong>7-calendar-day statutory withdrawal right</strong> from confirmation (Art. 49, Law 8.078/1990), plus automatic access to all product demonstrations at no extra cost and eligibility to hire the exclusive Digitally Signed Forensic Report add-on.</p>`
        : isLaudoAddon
          ? `<p><strong>1. BLACK-EXCLUSIVE SIGNED FORENSIC REPORT (${planTitle} — ${planPrice}):</strong> Exclusive add-on for active VERITAXA BLACK subscribers covering 1 concrete-case Technical Report digitally signed by Economist Diego Luis Pereira de Oliveira (CORECON-DF 6642 / CNPEF 1133). Delivery is conditioned upon prior conflict-of-interest and judicial impediment verification (Brazilian CPC Arts. 144, 145 &amp; 148). If an impediment is identified before work starts, the full amount is refunded immediately.</p>`
          : isDemoPlan
            ? `<p><strong>1. SYMBOLIC ADMINISTRATIVE FEE FOR REAL DEMONSTRATION (${planTitle} — ${planPrice}):</strong> Non-refundable symbolic fee covering cloud compute and payment processing to inspect real deterministic outputs (fictitious case) for 24h prior to purchasing any full plan. <strong>VERITAXA BLACK</strong> subscribers already receive all demos included at zero extra charge.</p>`
            : `<p><strong>1. IMMEDIATE-CONSUMPTION DIGITAL DELIVERY — NO REFUND AFTER UNLOCK (${planTitle} — ${planPrice}):</strong> You expressly acknowledge that this tier delivers <strong>immediate, irrevocable digital execution</strong> (unlocking live Central Bank recalculations, interactive graphs, legal drafts, and open-formula Excel downloads within seconds). Unlike <strong>VERITAXA BLACK</strong> — the sole tier carrying a 7-day withdrawal guarantee — this plan is <strong>not eligible for post-unlock cancellation or refund</strong>. To inspect deliverables beforehand, VERITAXA provides real product demonstrations for a symbolic fee of <strong>R$ 2.00</strong>.</p>`;

      return `
        ${policyHighlight}
        <p><strong>2. LEGAL &amp; NORMATIVE BASIS:</strong> This agreement is governed by: (i) <strong>Brazilian Consumer Defense Code — Law 8.078/1990</strong> (Arts. 4 III, 6 III, 27, 31 &amp; 49 — clear pre-contractual disclosure and objective good faith); (ii) <strong>E-Commerce Decree 7.962/2013</strong> (Art. 4); (iii) <strong>Brazilian Civil Code — Law 10.406/2002</strong> (Arts. 187, 422 &amp; 884 — prohibition of abuse of right and unjust enrichment after full consumption of digital deliverables); (iv) <strong>EU Directive 2011/83/EU (Art. 16(m))</strong> as comparative international standard for immediate digital content supplied with prior express consumer consent; (v) <strong>Law 14.063/2020 (Art. 4, I) &amp; Provisional Measure 2.200-2/2001 (Art. 10, § 2)</strong> recognizing the legal validity of this simple electronic signature; (vi) <strong>LGPD — Law 13.709/2018 (Art. 7, V &amp; VIII)</strong> for contract execution and anti-fraud audit logging; and (vii) <strong>Law 1.411/1951 (COFECON)</strong> for Economist technical reports and hourly VHTE fees.</p>
        <p><strong>3. CRYPTOGRAPHIC AUDIT RECORD (5 YEARS — ART. 27 CDC):</strong> By entering your Full Name, valid CPF/CNPJ, and checking consent below, you electronically sign version <code>VTX-TERMO-2026-V1</code>, generating a tamper-evident <strong>SHA-256 hash</strong> stored with timestamp, IP address, and browser fingerprint for 5 years.</p>
      `;
    }

    const policyHighlightPt = isBlackPlan
      ? `<p><strong>1. GARANTIA DE DESISTÊNCIA EM 7 DIAS (EXCLUSIVA DO PLANO BLACK — ART. 49 DO CDC):</strong> Ao contratar <strong>${planTitle} (${planPrice})</strong>, o(a) consumidor(a) goza integralmente do <strong>direito de arrependimento em até 7 (sete) dias corridos</strong> contados da liberação (art. 49 da Lei nº 8.078/1990), além de acesso automático sem custo adicional a todas as demonstrações da plataforma e elegibilidade exclusiva para contratação do <em>Laudo Técnico Assinado pelo Perito</em> por valor promocional.</p>`
      : isLaudoAddon
        ? `<p><strong>1. ADD-ON EXCLUSIVO BLACK — LAUDO TÉCNICO ASSINADO PELO PERITO (${planTitle} — ${planPrice}):</strong> Benefício exclusivo para assinantes ativos do Plano VERITAXA BLACK, referente à elaboração de 01 (um) Laudo Técnico Extrajudicial / Parecer Econômico-Financeiro do caso concreto, com assinatura digital do Economista Diego Luis Pereira de Oliveira (CORECON-DF 6642 / CNPEF 1133). A execução está condicionada à <strong>verificação prévia de ausência de impedimento, suspeição ou conflito de interesses (arts. 144, 145 e 148 do CPC)</strong>; constatado eventual impedimento antes do início dos trabalhos, haverá estorno integral imediato.</p>`
        : isDemoPlan
          ? `<p><strong>1. TAXA SIMBÓLICA ADMINISTRATIVA DE DEMONSTRAÇÃO (${planTitle} — ${planPrice}):</strong> Valor simbólico destinado exclusivamente ao custeio administrativo, processamento de pagamento e infraestrutura em nuvem para inspeção real (por 24 horas) de uma amostra gerada pelo motor determinístico do VERITAXA em caso fictício, permitindo ao consumidor avaliar previamente a qualidade técnica antes de adquirir planos integrais. Por se tratar de serviço digital de consumo imediato e custo operacional irrisório, não há reembolso após a liberação. Assinantes <strong>VERITAXA BLACK</strong> já possuem todas as demonstrações inclusas sem custo adicional.</p>`
          : `<p><strong>1. PRODUTO DIGITAL DE CONSUMO IMEDIATO — CIÊNCIA DE AUSÊNCIA DE DEVOLUÇÃO PÓS-LIBERAÇÃO (${planTitle} — ${planPrice}):</strong> O(A) contratante declara ciência inequívoca e consentimento expresso de que este plano proporciona <strong>entrega e fruição digital imediata e irretratável</strong> (acesso instantâneo a recálculos oficiais BACEN, grafos forenses exportáveis, minutas e planilhas Excel abertas). Diferentemente do <strong>Plano VERITAXA BLACK</strong> — único plano da plataforma com garantia expressa de desistência em 7 dias — este plano <strong>não contempla devolução ou reembolso após a geração e liberação do código VTX</strong>. Para avaliação prévia sem risco, o VERITAXA disponibiliza demonstrações reais de cada módulo pela taxa simbólica de <strong>R$ 2,00</strong>.</p>`;

    return `
      ${policyHighlightPt}
      <p><strong>2. AMPARO, RESPALDO E FUNDAMENTO NORMATIVO:</strong> Este Termo de Consentimento fundamenta-se expressamente em: (i) <strong>Código de Defesa do Consumidor — Lei nº 8.078/1990</strong>, arts. 4º, III (boa-fé e equilíbrio contratual), 6º, III (informação prévia, clara e adequada), 27 (prazo prescricional de 5 anos), 31 (clareza ostensiva da oferta) e 49 (garantia de arrependimento resguardada expressamente na modalidade VERITAXA BLACK); (ii) <strong>Decreto nº 7.962/2013 (Decreto do E-Commerce)</strong>, art. 4º (transparência pré-contratual e confirmação imediata); (iii) <strong>Código Civil — Lei nº 10.406/2002</strong>, arts. 187 (vedação ao abuso de direito), 422 (boa-fé objetiva na conclusão e execução do contrato) e 884 (vedação ao enriquecimento sem causa após fruição integral de entregas digitais); (iv) <strong>Diretiva 2011/83/UE (art. 16, alínea "m")</strong>, adotada como padrão internacional de referência para fornecimento imediato de conteúdo digital mediante consentimento prévio expresso do consumidor; (v) <strong>Lei nº 14.063/2020 (art. 4º, I) e Medida Provisória nº 2.200-2/2001 (art. 10, § 2º)</strong>, que conferem plena validade jurídica e força probante à assinatura eletrônica aqui firmada; (vi) <strong>LGPD — Lei nº 13.709/2018 (art. 7º, V e VIII)</strong>, autorizando o registro comprobatório para execução contratual e prevenção à fraude; e (vii) <strong>Lei nº 1.411/1951 (COFECON)</strong> e <strong>CPC (arts. 144, 145 e 148)</strong> para serviços periciais assinados e honorários referenciados no VHTE.</p>
      <p><strong>3. ASSINATURA ELETRÔNICA E REGISTRO CRIPTOGRÁFICO (5 ANOS):</strong> Ao preencher Nome Completo, CPF ou CNPJ válido e marcar o aceite abaixo, o(a) signatário(a) assina eletronicamente a versão <code>VTX-TERMO-2026-V1</code>, gerando <strong>protocolo SHA-256</strong> arquivado com data/hora UTC, IP e agente de navegação por 5 (cinco) anos.</p>
    `;
  }

  function ensurePayModal() {
    if ($("vtxPayModal")) return;
    const div = document.createElement("div");
    div.id = "vtxPayModal";
    div.className = "vtx-modal-backdrop hidden";
    const waDirectHref = `https://wa.me/5561983555185?text=${encodeURIComponent(isEn ? "Hello, I would like information about hiring the Economist Expert directly (VHTE R$ 574/h — COFECON)." : "Olá, gostaria de informações sobre a contratação direta do Perito Economista (VHTE R$ 574/h — COFECON).")}`;
    div.innerHTML = `
      <div class="vtx-modal" role="dialog" aria-modal="true" aria-labelledby="vtxModalTitle">
        <button id="vtxModalClose" class="vtx-modal-close" type="button" aria-label="${isEn ? "Close" : "Fechar"}">&times;</button>
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:8px;">
          <div class="pro-promo-badge" style="display:inline-block;background:#fef3c7;color:#92400e;border-color:#f59e0b;" id="vtxModalPromoBadge"></div>
          <span class="modal-countdown-pill js-vtx-countdown"></span>
        </div>
        <h2 id="vtxModalTitle" style="margin:0 0 6px;color:#0b1d2e;font-size:20px;">${isEn ? "VERITAXA PRO — Plans, BLACK Signed Report & R$ 2 Demos" : "VERITAXA PRO — Planos, Laudo Assinado BLACK e Demos (R$ 2)"}</h2>
        <p style="margin:0 0 10px;font-size:12.5px;color:#526377;">${isEn ? "Instant unlock in 2s via Pix or Card (Mercado Pago). 7-day refund guarantee & free demos apply exclusively to VERITAXA BLACK; other products are immediate-consumption (R$ 2 symbolic demo available)." : "Liberação automática em 2 segundos via Pix ou Cartão (Mercado Pago). Garantia de desistência em 7 dias e demos inclusas são exclusivas do Plano BLACK; demais itens são de consumo imediato (com demonstração prévia por R$ 2,00)."}</p>

        <div id="vtxStepPlans">
          <div class="vtx-modal-cat-tabs" role="tablist">
            <button type="button" class="vtx-cat-tab active" data-cat="suite">${isEn ? "Suite Plans (5)" : "Planos da Suíte (5)"}</button>
            <button type="button" class="vtx-cat-tab" data-cat="black_addon">${isEn ? "BLACK Add-on: Signed Report (R$ 274)" : "Laudo Assinado Perito (BLACK • R$ 274)"}</button>
            <button type="button" class="vtx-cat-tab" data-cat="demo">${isEn ? "Symbolic Demos (R$ 2.00)" : "Demonstrações (R$ 2,00)"}</button>
          </div>

          <div id="vtxPlansGrid" class="vtx-plans-grid"></div>

          <div id="vtxBlackCodeWrap" class="vtx-black-verify-box hidden">
            <div style="font-size:12.5px;font-weight:800;color:#0b1d2e;margin-bottom:4px;">&#128273; ${isEn ? "Active VERITAXA BLACK Code Required (Server-Verified)" : "Código Ativo do Plano VERITAXA BLACK Obrigatório (Validado no Servidor)"}</div>
            <div class="hint" style="margin:0 0 8px;">${isEn ? "This Signed Expert Report add-on (R$ 274 launch promo / R$ 574 regular) is exclusive to active VERITAXA BLACK Monthly or Annual subscribers." : "O Laudo Técnico do caso concreto com assinatura digital do perito (R$ 274 na promoção / R$ 574 fora da promoção) é exclusivo para assinantes ativos do Plano VERITAXA BLACK (Mensal ou Anual)."}</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              <input id="vtxBlackCodeForLaudo" type="text" placeholder="VTX-XXXX-XXXX-XXXX" style="max-width:230px;padding:7px 10px;font-size:13px;text-transform:uppercase;">
              <button id="vtxBtnSwitchToBlack" type="button" class="btn btn-sm btn-outline">${isEn ? "Not BLACK yet? View BLACK Plan" : "Ainda não é BLACK? Ver Plano BLACK"}</button>
            </div>
          </div>

          <div id="vtxConsentSection" class="vtx-consent-box">
            <div class="vtx-consent-head">
              <strong>&#9878; ${isEn ? "Mandatory Pre-Purchase Consent Term & Electronic Signature" : "Termo de Consentimento, Ciência Prévia e Assinatura Eletrônica (Obrigatório)"}</strong>
              <span class="vtx-term-ver">VTX-TERMO-2026-V1</span>
            </div>
            <div id="vtxConsentScroll" class="vtx-consent-scroll"></div>
            <div class="vtx-signer-grid">
              <div class="form-group" style="margin-bottom:0;">
                <label for="vtxSignerName">${isEn ? "Full Legal Name (Electronic Signature) *" : "Nome Completo (Assinatura Eletrônica) *"}</label>
                <input id="vtxSignerName" type="text" autocomplete="name" placeholder="${isEn ? "e.g. Jane Doe Silva" : "Ex.: Maria Aparecida da Silva"}">
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label for="vtxSignerDoc">${isEn ? "CPF or CNPJ (Tax ID) *" : "CPF ou CNPJ (Somente números ou formatado) *"}</label>
                <input id="vtxSignerDoc" type="text" inputmode="numeric" maxlength="18" placeholder="000.000.000-00">
              </div>
            </div>
            <label class="vtx-consent-check-label">
              <input id="vtxConsentCheck" type="checkbox">
              <span id="vtxConsentCheckText">${isEn ? "I have read, understood, and electronically sign Term VTX-TERMO-2026-V1, confirming awareness of the immediate-consumption / 7-day BLACK-only refund policy and normative basis above." : "Li integralmente, estou ciente da política de consumo imediato / garantia de 7 dias exclusiva do Plano BLACK, da opção prévia de demonstração por R$ 2,00 e assino eletronicamente o Termo VTX-TERMO-2026-V1."}</span>
            </label>
          </div>

          <div class="form-group" style="margin-bottom:10px;">
            <label for="vtxBuyerEmail">${isEn ? "Receipt email (optional)" : "Seu e-mail para recibo e protocolo da assinatura (opcional)"}</label>
            <input id="vtxBuyerEmail" type="email" placeholder="${isEn ? "counsel@lawfirm.com" : "advogado@escritorio.com.br"}">
          </div>
          <div class="btn-row">
            <button id="vtxBtnPayPix" class="btn btn-gold" style="flex:1" type="button">${isEn ? "Sign & Pay with Pix (Instant 2s Unlock)" : "Assinar e Pagar com Pix (Liberação em 2s)"}</button>
            <button id="vtxBtnPayCard" class="btn btn-outline" type="button">${isEn ? "Sign & Pay with Card (Mercado Pago)" : "Assinar e Pagar com Cartão (Mercado Pago)"}</button>
          </div>
          <div id="vtxCheckoutErr" class="hint" style="color:#b91c1c;font-weight:700;margin-top:8px;"></div>

          <div class="vtx-vhte-mini-strip">
            <div>
              <strong>&#128188; ${isEn ? "Direct Hiring of the Economist Expert — R$ 574.00 / worked hour (VHTE — COFECON)" : "Contratação Direta do Perito Economista — R$ 574,00 / hora trabalhada (VHTE — COFECON)"}</strong>
              <span>${isEn ? "Economist Minimum Hourly Rate adjusted annually by official COFECON Ordinance. Contact required prior to engagement for scope & conflict check." : "Valor-piso da Hora de Trabalho do Economista corrigido anualmente por Portaria específica do COFECON. Contratação exclusivamente mediante contato prévio."}</span>
            </div>
            <div class="btn-row" style="margin:0;">
              <a href="${waDirectHref}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline" style="text-decoration:none;">WhatsApp ${isEn ? "+55 (61) 98355-5185" : "(61) 98355-5185"}</a>
              <a href="mailto:peritojudicialfinanceiro@gmail.com?subject=${encodeURIComponent(isEn ? "Direct Expert Hiring Inquiry (VHTE R$ 574/h)" : "Consulta — Contratação Direta de Perito Economista (VHTE R$ 574/h)")}" class="btn btn-sm btn-outline" style="text-decoration:none;">${isEn ? "Email" : "E-mail"}</a>
            </div>
          </div>
        </div>

        <div id="vtxStepPix" class="vtx-pix-box hidden">
          <div style="font-weight:800;color:#14532d;font-size:16px;" id="vtxPixTitle">${isEn ? "Scan the Pix QR Code in your banking app" : "Escaneie o QR Code Pix no app do seu banco"}</div>
          <div class="hint" style="color:#166534;">${isEn ? "100% automatic confirmation via Mercado Pago — keep this window open." : "Confirmação 100% automática via Mercado Pago — não feche esta janela."}</div>
          <div id="vtxPixConsentReceipt" class="vtx-consent-receipt hidden"></div>
          <img id="vtxPixImg" alt="QR Code Pix VERITAXA">
          <div class="btn-row" style="justify-content:center;margin-top:8px;">
            <button id="vtxBtnCopyPix" class="btn btn-gold btn-sm" type="button">${isEn ? "Copy Pix Code" : "Copiar Código Pix (Copia e Cola)"}</button>
            <button id="vtxBtnBackPlans" class="btn btn-outline btn-sm" type="button">${isEn ? "Change Plan" : "Trocar Plano"}</button>
          </div>
          <div id="vtxPixPollStatus" class="hint" style="margin-top:10px;font-weight:700;color:#0f766e;">${isEn ? "Waiting for Pix confirmation..." : "Aguardando pagamento Pix..."}</div>
        </div>

        <div id="vtxStepUnlocked" class="vtx-pix-box hidden">
          <div style="font-weight:900;color:#0f766e;font-size:18px;">&#10003; ${isEn ? "VERITAXA Access Unlocked Successfully!" : "Acesso VERITAXA Liberado com Sucesso!"}</div>
          <p id="vtxUnlockedSub" style="font-size:13px;color:#166534;margin:6px 0 10px;">${isEn ? "Save your Access Code below to use on other devices as well:" : "Guarde seu Código de Acesso abaixo para utilizar também em outros dispositivos:"}</p>
          <div id="vtxIssuedCode" style="font-family:monospace;font-size:20px;font-weight:900;background:#fff;padding:10px 16px;border-radius:8px;border:1.5px dashed #0f766e;display:inline-block;letter-spacing:1px;"></div>
          <div id="vtxIssuedExp" class="hint" style="margin-top:6px;"></div>
          <div id="vtxUnlockedConsentReceipt" class="vtx-consent-receipt hidden"></div>
          <div class="btn-row" style="justify-content:center;margin-top:12px;">
            <button id="vtxBtnCopyCode" class="btn btn-outline btn-sm" type="button">${isEn ? "Copy Code" : "Copiar Código"}</button>
            <button id="vtxBtnContinueAction" class="btn btn-gold btn-sm" type="button">${isEn ? "Continue Now" : "Continuar Agora"}</button>
          </div>
        </div>

        <div class="vtx-code-box">
          <span style="font-size:12px;font-weight:700;color:#334155;">${isEn ? "Already have an access code (VTX-...)?" : "Já tem código de acesso (VTX-...)? "}</span>
          <input id="vtxExistingCode" type="text" placeholder="VTX-XXXX-XXXX-XXXX" style="max-width:210px;padding:6px 10px;font-size:13px;text-transform:uppercase;">
          <button id="vtxBtnVerifyCode" class="btn btn-sm btn-outline" type="button">${isEn ? "Activate Code" : "Ativar Código"}</button>
          <span id="vtxVerifyMsg" class="hint" style="margin:0;font-weight:700;"></span>
        </div>

        <div class="vtx-support-strip">
          <strong>${isEn ? "Questions?" : "Dúvidas?"}</strong>
          <a href="mailto:peritojudicialfinanceiro@gmail.com">peritojudicialfinanceiro@gmail.com</a>
          <span>•</span>
          <a href="https://wa.me/5561983555185?text=${isEn ? "Hello%2C%20I%20have%20a%20question%20about%20VERITAXA." : "Ol%C3%A1%2C%20tenho%20uma%20d%C3%BAvida%20sobre%20o%20VERITAXA."}" target="_blank" rel="noopener noreferrer">WhatsApp: ${isEn ? "+55 (61) 98355-5185" : "(61) 98355-5185"}</a>
        </div>
      </div>`;
    document.body.appendChild(div);
    $("vtxModalClose").addEventListener("click", closePayModal);
    div.addEventListener("click", (e) => { if (e.target === div) closePayModal(); });
    div.querySelectorAll(".vtx-cat-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        selectedModalCategory = tab.dataset.cat;
        if (selectedModalCategory === "black_addon") selectedPlanId = "laudo_perito_black";
        else if (selectedModalCategory === "demo") {
          if (!String(selectedPlanId).startsWith("demo_")) selectedPlanId = "demo_impugnacao";
        } else {
          if (String(selectedPlanId).startsWith("demo_") || selectedPlanId === "laudo_perito_black") selectedPlanId = "impugnacao";
        }
        renderPlanCards();
      });
    });
    if ($("vtxBtnSwitchToBlack")) {
      $("vtxBtnSwitchToBlack").addEventListener("click", () => {
        selectedModalCategory = "suite";
        selectedPlanId = "black_mensal";
        renderPlanCards();
      });
    }
    $("vtxBtnPayPix").addEventListener("click", () => startCheckout("pix"));
    $("vtxBtnPayCard").addEventListener("click", () => startCheckout("card"));
    $("vtxBtnBackPlans").addEventListener("click", () => { stopPixPolling(); $("vtxStepPix").classList.add("hidden"); $("vtxStepPlans").classList.remove("hidden"); });
    $("vtxBtnVerifyCode").addEventListener("click", verifyExistingCode);
    $("vtxBtnContinueAction").addEventListener("click", () => {
      closePayModal();
      refreshAllAccessGates();
      notifyLicenseListeners();
      if (pendingProAction) { const fn = pendingProAction; pendingProAction = null; fn(); }
    });
  }

  function stopPixPolling() { if (pixPollTimer) { clearInterval(pixPollTimer); pixPollTimer = null; } }
  function closePayModal() { stopPixPolling(); const m = $("vtxPayModal"); if (m) m.classList.add("hidden"); }

  function renderPlanCards() {
    const grid = $("vtxPlansGrid");
    if (!grid) return;
    const plans = VERITAXA_PAYWALL.pricing.plans;
    const badge = $("vtxModalPromoBadge");
    if (badge) badge.textContent = isEn ? VERITAXA_PAYWALL.pricing.promoLabelEn : VERITAXA_PAYWALL.pricing.promoLabelPt;

    const modal = $("vtxPayModal");
    if (modal) {
      modal.querySelectorAll(".vtx-cat-tab").forEach((t) => t.classList.toggle("active", t.dataset.cat === selectedModalCategory));
    }

    let order = ["pass24h", "pro_lote", "impugnacao", "black_mensal", "black_anual"];
    if (selectedModalCategory === "black_addon") order = ["laudo_perito_black"];
    else if (selectedModalCategory === "demo") order = ["demo_impugnacao", "demo_contrato", "demo_super"];

    grid.className = selectedModalCategory === "black_addon" ? "vtx-plans-grid single-col" : "vtx-plans-grid";
    grid.innerHTML = order.map((id) => {
      const pl = plans[id];
      if (!pl) return "";
      const sel = id === selectedPlanId ? "selected" : "";
      const flag = id === "impugnacao" || id === "black_mensal" || id === "laudo_perito_black" ? "flagship" : "";
      const showOld = Number(pl.regularPrice) > Number(pl.price);
      const refundTag = pl.refundable7d
        ? `<span class="vtx-badge-7d">&#10003; ${isEn ? "7-Day Refund Guarantee (Art. 49 CDC) + Free Demos" : "Garantia 7 Dias (Art. 49 CDC) + Demos Inclusas"}</span>`
        : pl.category === "demo"
          ? `<span class="vtx-badge-instant">${isEn ? "R$ 2 Symbolic Admin Fee • Free in BLACK" : "Taxa Simbólica Admin • Grátis no BLACK"}</span>`
          : pl.id === "laudo_perito_black"
            ? `<span class="vtx-badge-7d">&#128221; ${isEn ? "Digitally Signed by Economist (CORECON-DF 6642 / CNPEF 1133)" : "Assinatura Digital do Perito (CORECON-DF 6642 / CNPEF 1133)"}</span>`
            : `<span class="vtx-badge-instant">${isEn ? "Immediate Consumption • Non-Refundable" : "Consumo Imediato • Sem Devolução"}</span>`;
      return `<button type="button" class="vtx-plan-card ${flag} ${sel}" data-plan="${id}">
        <span class="vtx-plan-badge">${(isEn ? (pl.badgeEn || pl.badgePt) : pl.badgePt) || ""}</span>
        <div class="vtx-plan-name">${isEn ? (pl.nameEn || pl.namePt) : pl.namePt}</div>
        ${showOld ? `<div class="vtx-plan-old">${isEn ? "Regular:" : "Fora da promoção:"} ${fmtBrl(pl.regularPrice)}</div>` : `<div class="vtx-plan-old" style="text-decoration:none;color:#0f766e;">${isEn ? "Symbolic Administrative Cost" : "Valor Simbólico Administrativo"}</div>`}
        <div class="vtx-plan-price">${fmtBrl(pl.price)}</div>
        <div class="vtx-plan-desc">${(isEn ? (pl.durationLabelEn || pl.durationLabelPt) : pl.durationLabelPt) || ""}</div>
        ${refundTag}
      </button>`;
    }).join("");
    grid.querySelectorAll(".vtx-plan-card").forEach((btn) => btn.addEventListener("click", () => { selectedPlanId = btn.dataset.plan; renderPlanCards(); }));

    const currentPlan = plans[selectedPlanId];
    const blackWrap = $("vtxBlackCodeWrap");
    if (blackWrap) {
      const needBlack = Boolean(currentPlan && currentPlan.requiresBlack);
      blackWrap.classList.toggle("hidden", !needBlack);
      if (needBlack && $("vtxBlackCodeForLaudo") && isBlackActive() && activeLicense && activeLicense.code && !$("vtxBlackCodeForLaudo").value.trim()) {
        $("vtxBlackCodeForLaudo").value = activeLicense.code;
      }
    }
    const consentBox = $("vtxConsentScroll");
    if (consentBox) consentBox.innerHTML = buildConsentTermHtml(currentPlan);
  }

  function openPayModal(preselectPlanId) {
    ensurePayModal();
    stopPixPolling();
    if (preselectPlanId && VERITAXA_PAYWALL.pricing.plans[preselectPlanId]) selectedPlanId = preselectPlanId;
    else selectedPlanId = MODULE_RECOMMENDED_PLAN[currentMode] || "impugnacao";
    const chosen = VERITAXA_PAYWALL.pricing.plans[selectedPlanId];
    if (chosen && chosen.category === "black_addon") selectedModalCategory = "black_addon";
    else if (chosen && chosen.category === "demo") selectedModalCategory = "demo";
    else selectedModalCategory = "suite";
    $("vtxCheckoutErr").textContent = "";
    $("vtxVerifyMsg").textContent = "";
    $("vtxStepPix").classList.add("hidden");
    $("vtxStepUnlocked").classList.add("hidden");
    $("vtxStepPlans").classList.remove("hidden");
    renderPlanCards();
    ensureCountdownTicker();
    $("vtxPayModal").classList.remove("hidden");
  }

  function showUnlockedState(code, expiresAt, planId, consentHash) {
    stopPixPolling();
    $("vtxStepPlans").classList.add("hidden");
    $("vtxStepPix").classList.add("hidden");
    $("vtxStepUnlocked").classList.remove("hidden");
    $("vtxIssuedCode").textContent = code;
    const isLaudo = planId === "laudo_perito_black";
    if ($("vtxUnlockedSub")) {
      $("vtxUnlockedSub").innerHTML = isLaudo
        ? (isEn
            ? `Your <strong>Signed Forensic Expert Report</strong> voucher is confirmed! Please send this code + your case documents to <a href="mailto:peritojudicialfinanceiro@gmail.com">peritojudicialfinanceiro@gmail.com</a> or WhatsApp <strong>+55 (61) 98355-5185</strong> for conflict check (CPC arts. 144/145/148) and formal delivery:`
            : `Seu voucher do <strong>Laudo Técnico Assinado pelo Perito</strong> foi confirmado! Encaminhe este código junto com os documentos do caso para <a href="mailto:peritojudicialfinanceiro@gmail.com">peritojudicialfinanceiro@gmail.com</a> ou WhatsApp <strong>(61) 98355-5185</strong> para conferência de ausência de impedimentos (arts. 144/145/148 CPC) e emissão do laudo:`)
        : (isEn
            ? "Save your Access Code below to use on other devices as well:"
            : "Guarde seu Código de Acesso abaixo para utilizar também em outros dispositivos:");
    }
    $("vtxIssuedExp").textContent = expiresAt ? `${isEn ? "Valid until" : "Válido até"} ${new Date(expiresAt).toLocaleString(isEn ? "en-US" : "pt-BR")}` : "";
    const recEl = $("vtxUnlockedConsentReceipt");
    if (recEl) {
      if (consentHash) {
        recEl.textContent = isEn
          ? `Electronic Signature Protocol (VTX-TERMO-2026-V1 • SHA-256): ${consentHash}`
          : `Protocolo da Assinatura Eletrônica (VTX-TERMO-2026-V1 • SHA-256): ${consentHash}`;
        recEl.classList.remove("hidden");
      } else {
        recEl.classList.add("hidden");
      }
    }
    $("vtxBtnCopyCode").onclick = () => { navigator.clipboard.writeText(code).catch(() => {}); $("vtxBtnCopyCode").textContent = isEn ? "Code Copied!" : "Código Copiado!"; };
  }

  async function startCheckout(method) {
    const errEl = $("vtxCheckoutErr");
    errEl.textContent = "";

    const signerName = ($("vtxSignerName") && $("vtxSignerName").value.trim()) || "";
    const signerDoc = ($("vtxSignerDoc") && $("vtxSignerDoc").value.trim()) || "";
    const consentAccepted = Boolean($("vtxConsentCheck") && $("vtxConsentCheck").checked);

    if (signerName.length < 5 || !signerName.includes(" ")) {
      errEl.textContent = isEn
        ? "Electronic signature required: enter your Full Name (first and last name) before completing purchase."
        : "Assinatura eletrônica obrigatória: informe seu Nome Completo (nome e sobrenome) no Termo de Consentimento.";
      if ($("vtxSignerName")) $("vtxSignerName").focus();
      return;
    }
    if (!isValidCpfCnpjClient(signerDoc)) {
      errEl.textContent = isEn
        ? "Electronic signature required: enter a valid CPF (11 digits) or CNPJ (14 digits)."
        : "Assinatura eletrônica obrigatória: informe um CPF ou CNPJ válido no Termo de Consentimento.";
      if ($("vtxSignerDoc")) $("vtxSignerDoc").focus();
      return;
    }
    if (!consentAccepted) {
      errEl.textContent = isEn
        ? "You must check the mandatory consent box to sign Term VTX-TERMO-2026-V1 before proceeding."
        : "Marque a caixa de ciência e assinatura eletrônica do Termo VTX-TERMO-2026-V1 para concluir a compra.";
      if ($("vtxConsentCheck")) $("vtxConsentCheck").focus();
      return;
    }

    const plan = VERITAXA_PAYWALL.pricing.plans[selectedPlanId];
    let blackCode = "";
    if (plan && plan.requiresBlack) {
      blackCode = (($("vtxBlackCodeForLaudo") && $("vtxBlackCodeForLaudo").value.trim()) || (isBlackActive() && activeLicense && activeLicense.code) || "").toUpperCase();
      if (!/^VTX-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(blackCode)) {
        errEl.textContent = isEn
          ? "Active VERITAXA BLACK code required (VTX-XXXX-XXXX-XXXX) to hire the Signed Forensic Expert Report."
          : "Informe seu código ativo do Plano VERITAXA BLACK (VTX-XXXX-XXXX-XXXX) para contratar o Laudo Técnico Assinado pelo Perito.";
        if ($("vtxBlackCodeForLaudo")) $("vtxBlackCodeForLaudo").focus();
        return;
      }
    }

    const btnPix = $("vtxBtnPayPix");
    const btnCard = $("vtxBtnPayCard");
    btnPix.disabled = true; btnCard.disabled = true;
    try {
      const email = ($("vtxBuyerEmail") && $("vtxBuyerEmail").value.trim()) || "";
      const payload = {
        planId: selectedPlanId,
        method,
        email,
        blackCode: blackCode || undefined,
        consent: {
          accepted: true,
          signerName,
          signerDoc,
          termVersion: VERITAXA_PAYWALL.pricing.consentTermVersion || "VTX-TERMO-2026-V1",
        },
      };
      const resp = await fetch(`${VERITAXA_PAYWALL.apiBase}/api/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await resp.json();
      if (!resp.ok) { errEl.textContent = data.message || data.detail || (isEn ? "Could not start checkout." : "Não foi possível iniciar o pagamento."); return; }
      if (method === "card" && data.checkoutUrl) { window.location.href = data.checkoutUrl; return; }
      $("vtxStepPlans").classList.add("hidden");
      $("vtxStepPix").classList.remove("hidden");
      $("vtxPixTitle").textContent = isEn ? `Pix ${fmtBrl(data.amount)} — ${data.planName}` : `Pix de ${fmtBrl(data.amount)} — ${data.planName}`;
      const pixRec = $("vtxPixConsentReceipt");
      if (pixRec && data.consentHash) {
        pixRec.textContent = isEn
          ? `Signed Term VTX-TERMO-2026-V1 • SHA-256: ${data.consentHash}`
          : `Termo VTX-TERMO-2026-V1 Assinado • SHA-256: ${data.consentHash}`;
        pixRec.classList.remove("hidden");
      }
      if (data.qrCodeBase64) $("vtxPixImg").src = `data:image/png;base64,${data.qrCodeBase64}`;
      $("vtxBtnCopyPix").onclick = () => { navigator.clipboard.writeText(data.qrCode || "").catch(() => {}); $("vtxBtnCopyPix").textContent = isEn ? "Pix Copied! Paste in your bank app" : "Pix Copiado! Cole no app do banco"; };
      $("vtxPixPollStatus").textContent = isEn ? "Waiting for automatic Pix confirmation (checking every 3s)..." : "Aguardando confirmação automática do Pix (verificando a cada 3s)...";
      stopPixPolling();
      pixPollTimer = setInterval(async () => {
        const st = await checkOrderStatusOnce(data.orderId, false);
        if (st && st.status === "approved" && st.accessCode) {
          showUnlockedState(st.accessCode, st.expiresAt, st.planId, st.consentHash || data.consentHash);
          if (pendingProAction) { const fn = pendingProAction; pendingProAction = null; setTimeout(fn, 600); }
        }
      }, 3000);
    } catch (_) { errEl.textContent = isEn ? "Connection error with payment server." : "Erro de conexão com o servidor de pagamentos."; }
    finally { btnPix.disabled = false; btnCard.disabled = false; }
  }

  async function verifyExistingCode() {
    const inp = $("vtxExistingCode"); const msg = $("vtxVerifyMsg");
    const code = (inp && inp.value || "").trim().toUpperCase();
    if (!code) return;
    msg.style.color = "#526377"; msg.textContent = isEn ? "Validating..." : "Validando...";
    try {
      const resp = await fetch(`${VERITAXA_PAYWALL.apiBase}/api/verify-code?code=${encodeURIComponent(code)}`);
      const data = await resp.json();
      if (data.valid) {
        saveLicense({ code: data.code, planId: data.planId, planName: data.planName, entitlements: data.entitlements, expiresAt: data.expiresAt });
        msg.style.color = "#0f766e"; msg.textContent = isEn ? "Valid code! Access unlocked." : "Código válido! Acesso liberado.";
        showUnlockedState(data.code, data.expiresAt, data.planId, "");
      } else {
        msg.style.color = "#b91c1c"; msg.textContent = isEn ? "Invalid or expired code." : "Código inválido ou expirado.";
      }
    } catch (_) { msg.style.color = "#b91c1c"; msg.textContent = isEn ? "Error validating code." : "Erro ao validar código."; }
  }

  window.VeritaxaBilling = {
    hasEntitlement,
    isBlackActive,
    openPayModal,
    getActiveLicense: () => activeLicense || loadSavedLicense(),
    onLicenseChange: (fn) => { if (typeof fn === "function") licenseListeners.push(fn); },
  };

  function requireModule(moduleKey, actionFn) {
    if (hasEntitlement(moduleKey)) { actionFn(); return; }
    pendingProAction = actionFn;
    openPayModal(MODULE_RECOMMENDED_PLAN[moduleKey] || "impugnacao");
  }

  // ==================== MÓDULO 1: IMPUGNAÇÃO AUTOMÁTICA DE CÁLCULOS (CARRO-CHEFE) ====================
  async function calculateImpugnacao(useAiEnhance) {
    if (!renderVaultGate("impugnacao", "impVault", "impResultsContent")) return;
    if (!$("impPrincipal")) return;

    const inp = {
      processRef: ($("impProcessRef") && $("impProcessRef").value.trim()) || "Cumprimento de Sentença / Impugnação ao Laudo",
      principalBase: parseFloat($("impPrincipal").value) || 0,
      monthsPeriod: parseInt($("impMonths").value, 10) || 60,
      sentenceRatePct: parseFloat($("impSentRate").value) || 0,
      claimedRatePct: parseFloat($("impClaimRate").value) || 0,
      sentenceCap: $("impSentCap").value,
      claimedCap: $("impClaimCap").value,
      sentenceIndex: $("impSentIdx").value,
      claimedIndex: $("impClaimIdx").value,
      sentenceMoraStart: $("impSentMora").value,
      claimedMoraStart: $("impClaimMora").value,
      indexDivergencePct: parseFloat($("impIdxDivPct").value) || 0,
      undueFeesKept: parseFloat($("impUndueFees").value) || 0,
      illegalCumulation: parseFloat($("impCumulation").value) || 0,
      claimedTotalExplicit: $("impClaimedTotal").value.trim() === "" ? null : parseFloat($("impClaimedTotal").value),
    };
    if (inp.principalBase <= 0) return;

    const rep = window.VeritaxaImpugnacao.runImpugnacaoAudit(inp);
    lastImpReport = rep;

    const banner = $("impVerdictBanner");
    banner.className = `verdict-banner ${rep.hasExcess ? "INDICIO_FORTE" : "CONFORME"}`;
    $("impVerdictTitle").textContent = rep.hasExcess
      ? `EXCESSO DE EXECUÇÃO DETECTADO — ${rep.divergences.length} Divergência(s) Frente à Sentença`
      : "Cálculo Impugnado em Conformidade com os Parâmetros da Sentença";
    $("impVerdictSub").textContent = rep.hasExcess
      ? `Cobrado: ${fmtMoney(rep.claimedValueTotal)} vs. Incontroverso (Sentença): ${fmtMoney(rep.fairValueDue)} → Excesso de ${fmtMoney(rep.excessExecutionAmount)} (+${rep.excessExecutionPct.toFixed(2).replace(".", ",")}%)`
      : `Valor apurado dentro dos parâmetros informados da sentença (${fmtMoney(rep.fairValueDue)}).`;
    $("impVerdictRatio").textContent = `+${rep.excessExecutionPct.toFixed(1).replace(".", ",")}%`;

    $("impKpiClaimed").textContent = fmtMoney(rep.claimedValueTotal);
    $("impKpiFair").textContent = fmtMoney(rep.fairValueDue);
    $("impKpiExcess").textContent = fmtMoney(rep.excessExecutionAmount);
    $("impKpiCount").textContent = String(rep.divergences.length);

    $("impDivergencesBody").innerHTML = rep.divergences.length > 0
      ? rep.divergences.map((d, i) => `
          <tr>
            <td><strong>${i + 1}. ${d.title}</strong><br><span class="hint">${d.legalBasis}</span></td>
            <td>${d.sentenceRule}</td>
            <td>${d.claimedPractice}</td>
            <td><span class="sev-pill sev-${d.severity}">${d.severity}</span></td>
            <td style="color:#b91c1c;font-weight:800">${fmtMoney(d.impactAmount)}</td>
          </tr>`).join("")
      : `<tr><td colspan="5" style="text-align:center;color:#0f766e;font-weight:700;">Nenhuma divergência relevante encontrada.</td></tr>`;

    if (window.VeritaxaGraph) window.VeritaxaGraph.renderImpugnacaoGraph("impGraphBox", rep);

    const outEl = $("impDraftOutput");
    const aiBadge = $("impAiStatus");
    const detText = window.VeritaxaImpugnacao.buildDeterministicImpugnacaoText(rep, isEn);
    if (outEl) outEl.value = detText;
    if (aiBadge) aiBadge.textContent = isEn ? "Audited Deterministic Draft (Zero Hallucination)" : "Redação Determinística Auditada (Zero Alucinação)";

    if (useAiEnhance && activeLicense && activeLicense.code) {
      if (aiBadge) aiBadge.textContent = isEn ? "Refining legal topics via Hybrid AI (preserving audited figures)..." : "Refinando tópicos jurídicos via IA Híbrida (preservando números auditados)...";
      try {
        const resp = await fetch(`${VERITAXA_PAYWALL.apiBase}/api/ai/impugnacao`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Veritaxa-Code": activeLicense.code },
          body: JSON.stringify({
            lang: isEn ? "en" : "pt",
            audit: rep,
            sentenceExcerpt: ($("impSentText") && $("impSentText").value) || "",
            calcExcerpt: ($("impCalcText") && $("impCalcText").value) || "",
          }),
        });
        if (resp.ok) {
          const data = await resp.json();
          if (data.mode === "gemini_hybrid" && data.text) {
            if (outEl) outEl.value = data.text;
            if (aiBadge) aiBadge.textContent = `✓ Redação Refinada via IA Híbrida (${data.model}) • Números 100% determinísticos`;
          } else if (aiBadge) {
            aiBadge.textContent = "✓ Redação Técnico-Jurídica Completa (Motor Determinístico Auditado)";
          }
        }
      } catch (_) {
        if (aiBadge) aiBadge.textContent = "✓ Redação Técnico-Jurídica Completa (Motor Determinístico Auditado)";
      }
    }
  }

  function applyImpugnacaoParsed(parsed, role) {
    if (role === "sent") {
      if (parsed.principal) $("impPrincipal").value = parsed.principal.toFixed(2);
      if (parsed.months) $("impMonths").value = String(parsed.months);
      if (parsed.rateMonthlyPct != null) $("impSentRate").value = parsed.rateMonthlyPct.toFixed(2);
      if (parsed.capitalization) $("impSentCap").value = parsed.capitalization;
      if (parsed.indexName) $("impSentIdx").value = parsed.indexName;
      if (parsed.moraStart) $("impSentMora").value = parsed.moraStart;
      if ($("impSentStatus")) $("impSentStatus").textContent = parsed.matched.length ? `Sentença extraída: ${parsed.matched.join(" • ")}` : "Texto lido. Ajuste os campos se necessário.";
    } else {
      if (parsed.rateMonthlyPct != null) $("impClaimRate").value = parsed.rateMonthlyPct.toFixed(2);
      if (parsed.capitalization) $("impClaimCap").value = parsed.capitalization;
      if (parsed.indexName) $("impClaimIdx").value = parsed.indexName;
      if (parsed.moraStart) $("impClaimMora").value = parsed.moraStart;
      if (parsed.claimedTotal) $("impClaimedTotal").value = parsed.claimedTotal.toFixed(2);
      if (parsed.undueFeesKept) $("impUndueFees").value = parsed.undueFeesKept.toFixed(2);
      if (parsed.illegalCumulation) $("impCumulation").value = parsed.illegalCumulation.toFixed(2);
      if ($("impCalcStatus")) $("impCalcStatus").textContent = parsed.matched.length ? `Cálculo/Laudo extraído: ${parsed.matched.join(" • ")}` : "Texto lido. Ajuste os campos se necessário.";
    }
  }

  // ==================== MÓDULO 2: REVISÃO BANCÁRIA & SUPERENDIVIDAMENTO EM LOTE ====================
  function renderBatchInputs() {
    const host = $("batchListInputs");
    if (!host) return;
    host.innerHTML = batchContracts.map((c, idx) => `
      <div class="debt-row" data-idx="${idx}" style="grid-template-columns:1.4fr 1fr 0.8fr 0.8fr 0.8fr auto;">
        <div><label>${isEn ? "Contract" : "Contrato"}</label><input type="text" class="bt-lbl" value="${c.label}"></div>
        <div><label>${isEn ? "Date (YYYY-MM)" : "Data (AAAA-MM)"}</label><input type="month" class="bt-dt" value="${c.contractDate}"></div>
        <div><label>${isEn ? "Principal" : "Financiado (R$)"}</label><input type="number" step="100" class="bt-pr" value="${c.principal}"></div>
        <div><label>${isEn ? "Fees" : "Tarifas (R$)"}</label><input type="number" step="50" class="bt-fe" value="${c.fees}"></div>
        <div><label>${isEn ? "Payment" : "Parcela (R$)"}</label><input type="number" step="10" class="bt-pmt" value="${c.installment}"></div>
        <button type="button" class="btn btn-sm btn-danger bt-del" title="${isEn ? "Remove" : "Remover"}">&times;</button>
      </div>`).join("");
    host.querySelectorAll(".debt-row").forEach((row) => {
      const idx = parseInt(row.dataset.idx, 10);
      row.querySelector(".bt-lbl").addEventListener("input", (e) => { batchContracts[idx].label = e.target.value; });
      row.querySelector(".bt-dt").addEventListener("input", (e) => { batchContracts[idx].contractDate = e.target.value; });
      row.querySelector(".bt-pr").addEventListener("input", (e) => { batchContracts[idx].principal = parseFloat(e.target.value) || 0; });
      row.querySelector(".bt-fe").addEventListener("input", (e) => { batchContracts[idx].fees = parseFloat(e.target.value) || 0; });
      row.querySelector(".bt-pmt").addEventListener("input", (e) => { batchContracts[idx].installment = parseFloat(e.target.value) || 0; });
      row.querySelector(".bt-del").addEventListener("click", () => { if (batchContracts.length > 1) { batchContracts.splice(idx, 1); renderBatchInputs(); } });
    });
  }

  async function calculateBatch() {
    if (!renderVaultGate("batch", "batchVault", "batchResultsContent")) return;
    if (!window.VeritaxaBatch || !batchContracts.length) return;
    const stEl = $("batchStatus");
    if (stEl) stEl.textContent = `Auditando ${batchContracts.length} contrato(s) contra a API oficial do BACEN...`;

    const res = await window.VeritaxaBatch.runBatchAudit(batchContracts, pageCfg.assetBase, isEn);
    lastBatchResult = res;
    const t = res.totals;

    if (stEl) stEl.textContent = isEn ? `✓ Batch audited: ${t.count} contracts (${t.abusiveCount} with abuse indicators).` : `✓ Lote auditado: ${t.count} contratos (${t.abusiveCount} com indício de abusividade).`;
    $("batchKpiCount").textContent = `${t.abusiveCount} / ${t.count}`;
    $("batchKpiSavings").textContent = fmtMoney(t.totalSavingsPrice);
    $("batchKpiRelief").textContent = `${fmtMoney(t.monthlyReliefImmediate)}/${isEn ? "mo" : "mês"}`;
    $("batchKpiDouble").textContent = fmtMoney(t.totalOverchargeDouble);

    $("batchTableBody").innerHTML = res.items.map((it) => {
      const r = it.report;
      const sp = r.scenarioBacenPrice;
      return `<tr>
        <td><strong>${r.contractLabel}</strong><br><span class="hint">${r.contractDate} • SGS #${it.bacenCode}</span></td>
        <td>${fmtPct(r.impliedMonthlyRateOnNetPct)}</td>
        <td>${fmtPct(r.bacenMonthlyPct)}</td>
        <td><span class="sev-pill sev-${r.abusivenessTier}">${r.bacenRatio.toFixed(2).replace(".", isEn ? "." : ",")}x</span></td>
        <td>${fmtMoney(it.cascade.totalCascadeCost)}</td>
        <td style="color:#0f766e;font-weight:800">${fmtMoney(sp.totalSavings)}</td>
        <td style="font-weight:700">${fmtMoney(sp.overchargePaidDouble)}</td>
      </tr>`;
    }).join("");

    if (window.VeritaxaGraph) window.VeritaxaGraph.renderBatchGraph("batchGraphBox", res);
    const petEl = $("batchPetitionOutput");
    if (petEl) petEl.value = window.VeritaxaBatch.buildIntegratedBatchPetition(res, isEn);
  }

  // ==================== MÓDULO 3: CONTRATO INDIVIDUAL + BACEN + GRAFO ====================
  function populateModalities() {
    const sel = $("modality"); if (!sel) return; sel.innerHTML = "";
    const cat = window.VeritaxaBacen.SERIES_CATALOG;
    for (const key of Object.keys(cat)) {
      const opt = document.createElement("option"); opt.value = key;
      opt.textContent = isEn ? cat[key].nameEn : `${cat[key].namePt} (SGS ${cat[key].code})`;
      if (key === pageCfg.defaultModality) opt.selected = true;
      sel.appendChild(opt);
    }
  }

  function getStjFeesDetail() {
    return {
      seguroPrestamista: parseFloat(($("feeSeguro") && $("feeSeguro").value) || "0") || 0,
      tarifaAvaliacao: parseFloat(($("feeAvaliacao") && $("feeAvaliacao").value) || "0") || 0,
      registroContrato: parseFloat(($("feeRegistro") && $("feeRegistro").value) || "0") || 0,
      servicosTerceiros: parseFloat(($("feeTerceiros") && $("feeTerceiros").value) || "0") || 0,
      tacTecOutras: parseFloat(($("feeTac") && $("feeTac").value) || "0") || 0,
    };
  }

  function syncStjFeesToTotal() {
    const d = getStjFeesDetail();
    const total = d.seguroPrestamista + d.tarifaAvaliacao + d.registroContrato + d.servicosTerceiros + d.tacTecOutras;
    if ($("embeddedFees")) $("embeddedFees").value = total.toFixed(2);
    if (hasEntitlement("contract")) calculateContract();
  }

  async function refreshBacenRate() {
    const modEl = $("modality"); const dateEl = $("contractDate"); const rateEl = $("bacenRate"); const pill = $("bacenStatus");
    if (!modEl || !dateEl || !rateEl) return;
    if (pill) { pill.className = "bacen-pill loading"; pill.textContent = isEn ? "Fetching official Central Bank series (SGS)..." : "Consultando série oficial no Banco Central (SGS)..."; }
    const res = await window.VeritaxaBacen.fetchLiveBacenRate(modEl.value, dateEl.value || "2024-06", pageCfg.assetBase);
    lastBacenCode = res.code; rateEl.value = res.rate.toFixed(2);
    const rmcBacenEl = $("rmcBacenRate");
    if (rmcBacenEl && modEl.value === "consignado_inss") rmcBacenEl.value = res.rate.toFixed(2);
    if (pill) {
      pill.className = "bacen-pill";
      pill.innerHTML = isEn
        ? `<span>Official BCB SGS Series <strong>#${res.code}</strong> • Ref. ${res.refMonth} loaded</span><span>Official BCB API</span>`
        : `<span>Série Oficial BACEN SGS <strong>#${res.code}</strong> • Ref. ${res.refMonth} carregada</span><span>API Oficial BACEN</span>`;
    }
    if (hasEntitlement("contract")) calculateContract();
  }

  function renderBalanceChart(report) {
    const box = $("balanceChart"); if (!box) return;
    const sPrice = report.scenarioBacenPrice.schedule; const sGauss = report.scenarioGaussBacen.schedule;
    const n = sPrice.length; if (n < 2) return;
    const W = 680, H = 220, padL = 54, padR = 16, padT = 16, padB = 28;
    const maxY = Math.max(report.principalContracted, ...sPrice.map((r) => r.balanceOriginal), 1);
    const xOf = (i) => padL + (i / (n - 1)) * (W - padL - padR);
    const yOf = (v) => padT + (1 - Math.max(0, v) / maxY) * (H - padT - padB);
    const pathOf = (arr) => arr.map((v, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(" ");
    const gridLines = [0, 0.25, 0.5, 0.75, 1].map((frac) => {
      const y = yOf(maxY * frac).toFixed(1);
      const lbl = Math.round(maxY * frac).toLocaleString(isEn ? "en-US" : "pt-BR");
      return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3,3"/><text x="${padL - 6}" y="${Number(y) + 4}" text-anchor="end" font-size="10" fill="#64748b">${lbl}</text>`;
    }).join("");
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Evolução do Saldo Devedor">${gridLines}<path d="${pathOf(sPrice.map((r) => r.balanceOriginal))}" fill="none" stroke="#b91c1c" stroke-width="2.6"/><path d="${pathOf(sPrice.map((r) => r.balanceRecalc))}" fill="none" stroke="#0f766e" stroke-width="2.6"/><path d="${pathOf(sGauss.map((r) => r.balanceRecalc))}" fill="none" stroke="#c89b3c" stroke-width="2.2" stroke-dasharray="5,4"/><text x="${padL}" y="${H - 6}" font-size="10" fill="#64748b">Parcela 1</text><text x="${W - padR}" y="${H - 6}" text-anchor="end" font-size="10" fill="#64748b">Parcela ${n}</text></svg>`;
  }

  function calculateContract() {
    if (!renderVaultGate("contract", "contractVault", "contractResultsContent")) return;
    const principal = parseFloat($("principal").value) || 0;
    const fees = parseFloat($("embeddedFees").value) || 0;
    const installment = parseFloat($("installment").value) || 0;
    const n = parseInt($("totalInstallments").value, 10) || 1;
    const paid = parseInt($("paidInstallments").value, 10) || 0;
    const declaredRaw = $("declaredRate").value.trim();
    const declared = declaredRaw === "" ? null : parseFloat(declaredRaw);
    const bacenRate = parseFloat($("bacenRate").value) || 1.80;
    if (principal <= 0 || installment <= 0 || n <= 0) return;

    const report = window.VeritaxaMath.runContractAudit({
      contractLabel: ($("contractLabel") && $("contractLabel").value.trim()) || "Contrato Bancário",
      modalityKey: $("modality").value, contractDate: $("contractDate").value || "2024-06",
      principalContracted: principal, embeddedFees: fees, installmentValue: installment,
      totalInstallments: n, paidInstallments: paid, contractDeclaredMonthlyPct: declared, bacenRateMonthlyPct: bacenRate,
    }, isEn);
    lastReport = report;

    const banner = $("verdictBanner"); banner.className = `verdict-banner ${report.abusivenessTier}`;
    $("verdictTitle").textContent = report.abusivenessLabel;
    const discTxt = report.rateDiscrepancyPp != null && Math.abs(report.rateDiscrepancyPp) >= 0.05
      ? ` | Divergência oculta frente à taxa declarada: ${report.rateDiscrepancyPp > 0 ? "+" : ""}${report.rateDiscrepancyPp.toFixed(2)} p.p./mês` : "";
    $("verdictSub").textContent = `Taxa Efetiva Real (sobre líquido liberado): ${fmtPct(report.impliedMonthlyRateOnNetPct)} a.m. (${fmtPct(report.impliedAnnualRateOnNetPct)} a.a.) vs. Média BACEN ${fmtPct(report.bacenMonthlyPct)} a.m.${discTxt}`;
    $("verdictRatio").textContent = `${report.bacenRatio.toFixed(2).replace(".", ",")}x`;

    const cascade = window.VeritaxaMath.calculateFeesCascadeImpact(report.embeddedFees, report.impliedMonthlyRateOnContractedPct, report.totalInstallments);
    const cascadeBox = $("cascadeAlert");
    if (cascadeBox) {
      if (report.embeddedFees > 0) {
        cascadeBox.classList.remove("hidden");
        cascadeBox.innerHTML = `<strong>Efeito Cascata de Tarifas/Seguros (STJ):</strong> Os <strong>${fmtMoney(cascade.embeddedFees)}</strong> financiados no principal viram <strong>${fmtMoney(cascade.totalCascadeCost)}</strong> ao final de ${report.totalInstallments} parcelas (<strong>${cascade.multiplier.toFixed(2).replace(".", ",")}x</strong> — sendo <strong>${fmtMoney(cascade.interestOnFees)}</strong> apenas de juros compostos sobre encargos indevidos!).`;
      } else cascadeBox.classList.add("hidden");
    }

    const sp = report.scenarioBacenPrice;
    $("kpiRealRate").textContent = `${fmtPct(report.impliedMonthlyRateOnNetPct)} a.m.`;
    $("kpiRealRateSub").textContent = `${fmtPct(report.impliedAnnualRateOnNetPct)} a.a. (líq. ${fmtMoney(report.netPrincipalReleased)})`;
    $("kpiBacenRate").textContent = `${fmtPct(report.bacenMonthlyPct)} a.m.`;
    $("kpiBacenRateSub").textContent = `${fmtPct(report.bacenAnnualPct)} a.a. (${report.excessOverBacenPct >= 0 ? "+" : ""}${report.excessOverBacenPct.toFixed(1)}%)`;
    $("kpiSavings").textContent = fmtMoney(sp.totalSavings);
    $("kpiSavingsSub").textContent = `Nova parcela BACEN: ${fmtMoney(sp.firstInstallment)}/mês`;
    $("kpiRefund").textContent = fmtMoney(sp.overchargePaidSimple);
    $("kpiRefundSub").textContent = `Em dobro (art. 42 CDC): ${fmtMoney(sp.overchargePaidDouble)}`;

    const scenarios = [report.scenarioBacenPrice, report.scenarioBacenSac, report.scenarioGaussBacen];
    $("scenariosBody").innerHTML = scenarios.map((sc) => `<tr><td><strong>${sc.name}</strong></td><td>${fmtMoney(sc.firstInstallment)}</td><td>${fmtMoney(sc.totalPaidContract)}</td><td>${fmtMoney(sc.totalRecalculated)}</td><td style="color:#0f766e;font-weight:800">${fmtMoney(sc.totalSavings)}</td><td style="font-weight:700">${fmtMoney(sc.overchargePaidSimple)}</td><td>${fmtMoney(sc.overchargePaidDouble)}</td></tr>`).join("");

    const showAll = $("showAllRows") && $("showAllRows").checked;
    const rowsToShow = showAll ? sp.schedule : sp.schedule.slice(0, 12);
    $("scheduleBody").innerHTML = rowsToShow.map((r) => `<tr><td>${r.n}</td><td>${fmtMoney(r.pmtOriginal)}</td><td>${fmtMoney(r.interestOriginal)}</td><td>${fmtMoney(r.balanceOriginal)}</td><td>${fmtMoney(r.pmtRecalc)}</td><td>${fmtMoney(r.interestRecalc)}</td><td>${fmtMoney(r.balanceRecalc)}</td><td style="color:${r.monthlyOvercharge > 0 ? "#b91c1c" : "#0f766e"};font-weight:700">${fmtMoney(r.monthlyOvercharge)}</td><td>${fmtMoney(r.cumulativeOvercharge)}</td></tr>`).join("");

    const noteEl = $("scheduleLimitNote");
    if (noteEl) noteEl.textContent = rowsToShow.length < sp.schedule.length ? `Exibindo as primeiras ${rowsToShow.length} de ${sp.schedule.length} parcelas.` : `Exibindo todas as ${sp.schedule.length} parcelas.`;

    const petBox = $("petitionOutput");
    if (petBox) petBox.value = window.VeritaxaMath.buildPetitionAndQuesitos(report, getStjFeesDetail(), cascade, lastBacenCode, isEn);
    const ph = $("printMeta");
    if (ph) ph.textContent = `VERITAXA | ${report.contractLabel} | Data-Base: ${report.contractDate} | Base Oficial SGS/BACEN #${lastBacenCode}`;

    if (window.VeritaxaGraph) window.VeritaxaGraph.renderContractGraph("contractGraphBox", report, cascade);
    renderBalanceChart(report);
  }

  function applyCcbParsed(parsed, sourceLabel) {
    const status = $("ccbStatus");
    if (parsed.principal) $("principal").value = parsed.principal.toFixed(2);
    if (parsed.installment) $("installment").value = parsed.installment.toFixed(2);
    if (parsed.totalInstallments) $("totalInstallments").value = String(Math.round(parsed.totalInstallments));
    if (parsed.declaredRateMonthly) $("declaredRate").value = parsed.declaredRateMonthly.toFixed(2);
    if (parsed.contractDate) $("contractDate").value = parsed.contractDate;
    if (parsed.modalityHint && $("modality")) $("modality").value = parsed.modalityHint;
    if ($("feeSeguro")) $("feeSeguro").value = parsed.fees.seguroPrestamista.toFixed(2);
    if ($("feeAvaliacao")) $("feeAvaliacao").value = parsed.fees.tarifaAvaliacao.toFixed(2);
    if ($("feeRegistro")) $("feeRegistro").value = parsed.fees.registroContrato.toFixed(2);
    if ($("feeTerceiros")) $("feeTerceiros").value = parsed.fees.servicosTerceiros.toFixed(2);
    if ($("feeTac")) $("feeTac").value = parsed.fees.tacTecOutras.toFixed(2);
    const sumFees = parsed.fees.seguroPrestamista + parsed.fees.tarifaAvaliacao + parsed.fees.registroContrato + parsed.fees.servicosTerceiros + parsed.fees.tacTecOutras;
    if (sumFees > 0) { $("embeddedFees").value = sumFees.toFixed(2); const acc = $("stjAccordion"); if (acc) acc.open = true; }
    if (status) status.textContent = parsed.matchedFields.length ? `Extraído localmente (${sourceLabel}): ${parsed.matchedFields.join(" • ")}` : "Nenhum campo padrão reconhecido neste arquivo.";
    refreshBacenRate();
  }

  // ==================== MÓDULOS 4, 5 E 6: RMC, SUPERENDIVIDAMENTO & BENFORD ====================
  function renderSuperDebtsInputs() {
    const container = $("superDebtsList"); if (!container) return;
    container.innerHTML = superDebts.map((d, idx) => `<div class="debt-row" data-idx="${idx}"><div><label>${isEn ? "Creditor / Bank" : "Credor / Banco"}</label><input type="text" class="sd-cred" value="${d.creditor}"></div><div><label>${isEn ? "Product" : "Modalidade"}</label><input type="text" class="sd-mod" value="${d.modality}"></div><div><label>${isEn ? "Balance" : "Saldo Dívida (R$)"}</label><input type="number" step="100" class="sd-bal" value="${d.balance}"></div><div><label>${isEn ? "Current Payment" : "Parcela Atual (R$)"}</label><input type="number" step="20" class="sd-pmt" value="${d.currentPayment}"></div><button type="button" class="btn btn-sm btn-danger sd-del" title="${isEn ? "Remove" : "Remover"}">&times;</button></div>`).join("");
    container.querySelectorAll(".debt-row").forEach((row) => {
      const idx = parseInt(row.dataset.idx, 10);
      row.querySelector(".sd-cred").addEventListener("input", (e) => { superDebts[idx].creditor = e.target.value; if (hasEntitlement("super")) calculateSuper(); });
      row.querySelector(".sd-mod").addEventListener("input", (e) => { superDebts[idx].modality = e.target.value; if (hasEntitlement("super")) calculateSuper(); });
      row.querySelector(".sd-bal").addEventListener("input", (e) => { superDebts[idx].balance = parseFloat(e.target.value) || 0; if (hasEntitlement("super")) calculateSuper(); });
      row.querySelector(".sd-pmt").addEventListener("input", (e) => { superDebts[idx].currentPayment = parseFloat(e.target.value) || 0; if (hasEntitlement("super")) calculateSuper(); });
      row.querySelector(".sd-del").addEventListener("click", () => { if (superDebts.length > 1) { superDebts.splice(idx, 1); renderSuperDebtsInputs(); if (hasEntitlement("super")) calculateSuper(); } });
    });
  }

  function calculateSuper() {
    if (!renderVaultGate("super", "superVault", "superResultsContent")) return;
    if (!$("superIncome")) return;
    const income = parseFloat($("superIncome").value) || 0; const essentials = parseFloat($("superEssentials").value) || 0;
    const months = parseInt($("superMonths").value, 10) || 60; const grace = parseInt($("superGrace").value, 10) || 0;
    const maxPct = parseFloat($("superMaxPct").value) || 35;
    if (income <= 0) return;
    const plan = window.VeritaxaMath.simulateOverindebtednessPlan(income, essentials, superDebts, months, grace, maxPct);
    lastSuperPlan = plan;
    const banner = $("superBanner");
    if (banner) {
      banner.className = `verdict-banner ${plan.isOverindebted ? "INDICIO_FORTE" : "CONFORME"}`;
      $("superBannerTitle").textContent = plan.isOverindebted ? "Superendividamento Caracterizado (Comprometimento Excede o Mínimo Existencial)" : "Comprometimento Dentro da Capacidade Mensal Estimada";
      $("superBannerSub").textContent = `Parcelas atuais consomem ${fmtPct(plan.currentCommitmentPct)} da renda (${fmtMoney(plan.totalCurrentPayment)}/mês). Plano art. 104-A CDC em ${plan.planMonths} meses reduz para ${fmtMoney(plan.proposedMonthlyTotal)}/mês, preservando ${fmtMoney(plan.preservedIncome)}/mês.`;
      $("superBannerRatio").textContent = fmtPct(plan.currentCommitmentPct, 1);
    }
    $("superTotalDebt").textContent = fmtMoney(plan.totalDebt);
    $("superProposedPmt").textContent = `${fmtMoney(plan.proposedMonthlyTotal)}/mês`;
    $("superProposedSub").textContent = `${plan.planMonths}x (carência: ${plan.graceMonths}m)`;
    $("superRelief").textContent = `${fmtMoney(plan.monthlyRelief)}/mês`;
    $("superPreserved").textContent = `${fmtMoney(plan.preservedIncome)}/mês`;
    $("superHaircutSub").textContent = plan.impliedHaircutAmount > 0 ? `Deságio implícito: ${fmtMoney(plan.impliedHaircutAmount)} (${fmtPct(plan.impliedHaircutPct, 1)})` : "Quitação integral no prazo";
    $("superAllocBody").innerHTML = plan.allocations.map((a) => `<tr><td><strong>${a.creditor}</strong><br><span class="hint">${a.modality}</span></td><td>${fmtMoney(a.balance)}</td><td>${fmtMoney(a.currentPayment)}</td><td>${fmtPct(a.sharePct, 1)}</td><td style="color:#0f766e;font-weight:800">${fmtMoney(a.proposedMonthlyPayment)}</td><td>${fmtMoney(a.proposedTotalPayment)}</td><td style="color:#0f766e;font-weight:700">${fmtMoney(a.monthlyReduction)}</td></tr>`).join("");
    if (window.VeritaxaGraph) window.VeritaxaGraph.renderSuperGraph("superGraphBox", plan);
    const minEl = $("superMinute");
    if (minEl) {
      const lines = plan.allocations.map((a, i) => `  ${i + 1}. ${a.creditor} (${a.modality}) — Saldo ${fmtMoney(a.balance)} (${fmtPct(a.sharePct, 1)}): nova parcela mensal de ${fmtMoney(a.proposedMonthlyPayment)} por ${plan.planMonths} meses (alívio de ${fmtMoney(a.monthlyReduction)}/mês).`).join("\n");
      minEl.value = `PROPOSTA DE PLANO DE PAGAMENTO EM BLOCO — SUPERENDIVIDAMENTO (LEI Nº 14.181/2021 — ART. 104-A DO CDC)\n\n1. CAPACIDADE FINANCEIRA E MÍNIMO EXISTENCIAL\n• Renda Líquida: ${fmtMoney(plan.netMonthlyIncome)} | Essenciais: ${fmtMoney(plan.essentialExpenses)} | Preservado: ${fmtMoney(plan.preservedIncome)}/mês\n• Comprometimento Atual: ${fmtMoney(plan.totalCurrentPayment)}/mês (${fmtPct(plan.currentCommitmentPct)}) -> Plano ${plan.planMonths}m: ${fmtMoney(plan.proposedMonthlyTotal)}/mês (alívio imediato de ${fmtMoney(plan.monthlyRelief)}/mês)\n\n2. RATEIO PROPORCIONAL (PARI PASSU):\n${lines}\n\n[Minuta gerada automaticamente pelo software VERITAXA para revisão e apresentação pelo(a) advogado(a).]`;
    }
  }

  function calculateRmc() {
    if (!renderVaultGate("rmc", "rmcVault", "rmcResultsContent")) return;
    if (!$("rmcWithdrawn")) return;
    const withdrawn = parseFloat($("rmcWithdrawn").value) || 0; const deduction = parseFloat($("rmcDeduction").value) || 0;
    const months = parseInt($("rmcMonths").value, 10) || 0; const rate = parseFloat($("rmcBacenRate").value) || 1.80;
    const term = parseInt($("rmcTerm").value, 10) || 84;
    if (withdrawn <= 0 || deduction <= 0) return;
    const r = window.VeritaxaMath.simulateRmcRccConversion(withdrawn, deduction, months, rate, term);
    $("rmcTotalDeducted").textContent = fmtMoney(r.totalDeductedSoFar);
    $("rmcFairPmt").textContent = `${fmtMoney(r.fairConsignadoPmt)}/mês`;
    $("rmcFairTotal").textContent = fmtMoney(r.fairConsignadoTotal);
    $("rmcExcessSimple").textContent = fmtMoney(r.excessPaidSimple);
    $("rmcExcessDouble").textContent = fmtMoney(r.excessPaidDouble);
    $("rmcFullPayoff").textContent = fmtMoney(r.netOverpaymentFullPayoff);
    $("rmcRemBal").textContent = fmtMoney(r.fairRemainingBalance);
  }

  function calculateBenford() {
    if (!renderVaultGate("benford", "benfordVault", "benfordResultsContent")) return;
    if (!$("benfordInput")) return;
    const raw = $("benfordInput").value || "";
    const tokens = raw.split(/[\s;|\n]+/).map((t) => t.replace(/[R\$€£]/g, "").replace(/\.(?=\d{3}(?:,|$))/g, "").replace(",", "."));
    const nums = tokens.map((t) => parseFloat(t)).filter((x) => isFinite(x) && Math.abs(x) > 0);
    const res = window.VeritaxaMath.benfordFirstDigitAudit(nums);
    $("benfordN").textContent = String(res.n); $("benfordMad").textContent = res.mad.toFixed(5);
    $("benfordChi").textContent = res.chiSquare.toFixed(2); $("benfordStatus").textContent = res.conformity.replace(/_/g, " ");
    $("benfordBody").innerHTML = res.rows.map((r) => `<tr><td><strong>Dígito ${r.digit}</strong></td><td>${r.count}</td><td>${fmtPct(r.observedPct)}</td><td>${fmtPct(r.expectedPct)}</td><td style="color:${Math.abs(r.diffPp) > 3.5 ? "#b91c1c" : "#0f766e"};font-weight:700">${r.diffPp > 0 ? "+" : ""}${r.diffPp.toFixed(2)} p.p.</td></tr>`).join("");
  }

  function triggerBlobDownload(content, mime, filename) {
    const blob = new Blob([content], { type: mime }); const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function copyTextarea(elId, btnId, moduleKey) {
    const el = $(elId); const btn = $(btnId); if (!el) return;
    requireModule(moduleKey, () => {
      navigator.clipboard.writeText(el.value).then(() => {
        if (btn) { const old = btn.textContent; btn.textContent = "Copiado!"; setTimeout(() => { btn.textContent = old; }, 2200); }
      }).catch(() => { el.select(); document.execCommand("copy"); });
    });
  }

  function switchMode(mode) {
    currentMode = mode;
    document.querySelectorAll(".mode-tab").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
    ["panelImpugnacao", "panelBatch", "panelContract", "panelRmc", "panelSuper", "panelBenford"].forEach((id) => {
      const el = $(id); if (el) el.classList.add("hidden");
    });
    const map = { impugnacao: "panelImpugnacao", batch: "panelBatch", contract: "panelContract", rmc: "panelRmc", super: "panelSuper", benford: "panelBenford" };
    const target = $(map[mode] || "panelContract");
    if (target) target.classList.remove("hidden");
    refreshAllAccessGates();
  }

  function bindEvents() {
    if ($("vtxTopLicenseBtn")) $("vtxTopLicenseBtn").addEventListener("click", () => openPayModal());
    document.querySelectorAll(".js-demo-open-plans, .js-open-plan").forEach((btn) => {
      btn.addEventListener("click", () => openPayModal(btn.dataset.plan || "impugnacao"));
    });
    document.querySelectorAll(".mode-tab").forEach((btn) => btn.addEventListener("click", () => switchMode(btn.dataset.mode)));

    // Impugnação events
    if ($("impSentPdf")) {
      $("impSentPdf").addEventListener("change", async (e) => {
        const f = e.target.files && e.target.files[0]; if (!f) return;
        try {
          const txt = await window.VeritaxaCcbParser.extractTextFromPdfFile(f);
          if ($("impSentText")) $("impSentText").value = txt.slice(0, 6000);
          applyImpugnacaoParsed(window.VeritaxaImpugnacao.parseLegalDocText(txt, "sent"), "sent");
        } catch (err) { if ($("impSentStatus")) $("impSentStatus").textContent = `Erro PDF: ${err.message}`; }
      });
    }
    if ($("impCalcPdf")) {
      $("impCalcPdf").addEventListener("change", async (e) => {
        const f = e.target.files && e.target.files[0]; if (!f) return;
        try {
          const txt = await window.VeritaxaCcbParser.extractTextFromPdfFile(f);
          if ($("impCalcText")) $("impCalcText").value = txt.slice(0, 6000);
          applyImpugnacaoParsed(window.VeritaxaImpugnacao.parseLegalDocText(txt, "calc"), "calc");
        } catch (err) { if ($("impCalcStatus")) $("impCalcStatus").textContent = `Erro PDF: ${err.message}`; }
      });
    }
    if ($("btnImpSample")) {
      $("btnImpSample").addEventListener("click", () => {
        const sTxt = isEn ? (window.VeritaxaImpugnacao.SAMPLE_SENTENCE_TEXT_EN || window.VeritaxaImpugnacao.SAMPLE_SENTENCE_TEXT) : window.VeritaxaImpugnacao.SAMPLE_SENTENCE_TEXT;
        const cTxt = isEn ? (window.VeritaxaImpugnacao.SAMPLE_CALC_TEXT_EN || window.VeritaxaImpugnacao.SAMPLE_CALC_TEXT) : window.VeritaxaImpugnacao.SAMPLE_CALC_TEXT;
        if ($("impSentText")) $("impSentText").value = sTxt;
        if ($("impCalcText")) $("impCalcText").value = cTxt;
        applyImpugnacaoParsed(window.VeritaxaImpugnacao.parseLegalDocText(window.VeritaxaImpugnacao.SAMPLE_SENTENCE_TEXT, "sent"), "sent");
        applyImpugnacaoParsed(window.VeritaxaImpugnacao.parseLegalDocText(window.VeritaxaImpugnacao.SAMPLE_CALC_TEXT, "calc"), "calc");
        if (hasEntitlement("impugnacao")) calculateImpugnacao(false);
      });
    }
    if ($("btnImpRun")) $("btnImpRun").addEventListener("click", () => requireModule("impugnacao", () => calculateImpugnacao(true)));
    if ($("btnImpExcel")) $("btnImpExcel").addEventListener("click", () => requireModule("impugnacao", () => { if (lastImpReport) triggerBlobDownload(window.VeritaxaImpugnacao.buildImpugnacaoExcelXml(lastImpReport), "application/vnd.ms-excel;charset=utf-8", "VERITAXA_Excesso_Execucao_Art525.xls"); }));
    if ($("btnImpCopy")) $("btnImpCopy").addEventListener("click", () => copyTextarea("impDraftOutput", "btnImpCopy", "impugnacao"));
    if ($("btnImpTxt")) $("btnImpTxt").addEventListener("click", () => requireModule("impugnacao", () => { const el = $("impDraftOutput"); if (el) triggerBlobDownload(el.value, "text/plain;charset=utf-8", "VERITAXA_Impugnacao_Calculos.txt"); }));

    // Batch events
    if ($("batchPdfMulti")) {
      $("batchPdfMulti").addEventListener("change", async (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;
        const added = [];
        for (const f of files) {
          try {
            const txt = await window.VeritaxaCcbParser.extractTextFromPdfFile(f);
            const p = window.VeritaxaCcbParser.parseCcbText(txt);
            if (p.principal && p.installment) {
              const fees = p.fees.seguroPrestamista + p.fees.tarifaAvaliacao + p.fees.registroContrato + p.fees.servicosTerceiros + p.fees.tacTecOutras;
              added.push({ label: f.name.replace(/\.pdf$/i, ""), modalityKey: p.modalityHint || "consignado_inss", contractDate: p.contractDate || "2024-06", principal: p.principal, fees, installment: p.installment, totalInstallments: p.totalInstallments || 60, paidInstallments: 12 });
            }
          } catch (_) {}
        }
        if (added.length) { batchContracts = added; renderBatchInputs(); }
        if ($("batchStatus")) $("batchStatus").textContent = added.length ? `${added.length} contrato(s) extraído(s) dos PDFs localmente (LGPD).` : "Não foram encontrados campos padrão nos PDFs selecionados.";
      });
    }
    if ($("btnBatchCsvLoad")) {
      $("btnBatchCsvLoad").addEventListener("click", () => {
        const parsed = window.VeritaxaBatch.parseCsvBatchText(($("batchCsvInput") && $("batchCsvInput").value) || "");
        if (parsed.length) { batchContracts = parsed; renderBatchInputs(); }
      });
    }
    if ($("btnBatchAdd")) $("btnBatchAdd").addEventListener("click", () => { batchContracts.push({ label: `${isEn ? "Contract" : "Contrato"} #${batchContracts.length + 1}`, modalityKey: "consignado_inss", contractDate: "2024-06", principal: 20000, fees: 1000, installment: 650, totalInstallments: 72, paidInstallments: 18 }); renderBatchInputs(); });
    if ($("btnBatchRun")) $("btnBatchRun").addEventListener("click", () => requireModule("batch", () => calculateBatch()));
    if ($("btnBatchExcel")) $("btnBatchExcel").addEventListener("click", () => requireModule("batch", () => { if (lastBatchResult) triggerBlobDownload(window.VeritaxaBatch.buildBatchExcelXml(lastBatchResult), "application/vnd.ms-excel;charset=utf-8", "VERITAXA_Revisao_em_Lote.xls"); }));
    if ($("btnBatchCopyPet")) $("btnBatchCopyPet").addEventListener("click", () => copyTextarea("batchPetitionOutput", "btnBatchCopyPet", "batch"));
    if ($("btnBatchSendSuper")) {
      $("btnBatchSendSuper").addEventListener("click", () => requireModule("batch", () => {
        if (!lastBatchResult || !lastBatchResult.items.length) return;
        superDebts = lastBatchResult.items.map((it) => ({
          creditor: it.report.contractLabel,
          modality: it.modalityKey,
          balance: it.report.scenarioBacenPrice.remainingBalanceRecalc || it.report.netPrincipalReleased,
          currentPayment: it.report.installmentValue,
        }));
        renderSuperDebtsInputs();
        switchMode("super");
      }));
    }

    // Individual Contract events
    if ($("modality")) $("modality").addEventListener("change", refreshBacenRate);
    if ($("contractDate")) $("contractDate").addEventListener("change", refreshBacenRate);
    ["contractLabel", "principal", "embeddedFees", "installment", "totalInstallments", "paidInstallments", "declaredRate", "bacenRate", "showAllRows"].forEach((id) => {
      const el = $(id); if (el) el.addEventListener(el.type === "checkbox" ? "change" : "input", () => { if (hasEntitlement("contract")) calculateContract(); });
    });
    ["feeSeguro", "feeAvaliacao", "feeRegistro", "feeTerceiros", "feeTac"].forEach((id) => { const el = $(id); if (el) el.addEventListener("input", syncStjFeesToTotal); });
    if ($("ccbPdfInput")) {
      $("ccbPdfInput").addEventListener("change", async (e) => {
        const file = e.target.files && e.target.files[0]; if (!file) return;
        try { const text = await window.VeritaxaCcbParser.extractTextFromPdfFile(file); applyCcbParsed(window.VeritaxaCcbParser.parseCcbText(text), file.name); }
        catch (err) { if ($("ccbStatus")) $("ccbStatus").textContent = `Erro ao ler PDF: ${err.message}`; }
      });
    }
    if ($("btnCcbSample")) $("btnCcbSample").addEventListener("click", () => applyCcbParsed(window.VeritaxaCcbParser.parseCcbText(window.VeritaxaCcbParser.SAMPLE_CCB_TEXT), "CCB Consignado Exemplo"));
    if ($("btnCalculate")) $("btnCalculate").addEventListener("click", () => requireModule("contract", () => calculateContract()));
    if ($("btnDownloadExcel")) $("btnDownloadExcel").addEventListener("click", () => requireModule("contract", () => { if (lastReport) triggerBlobDownload(window.VeritaxaMath.buildExcelXmlWorkbook(lastReport, isEn), "application/vnd.ms-excel;charset=utf-8", `VERITAXA_Pericia_${lastReport.modalityKey}_${lastReport.contractDate}.xls`); }));
    if ($("btnPrintPdf")) $("btnPrintPdf").addEventListener("click", () => requireModule("contract", () => window.print()));
    if ($("btnCopyPetition")) $("btnCopyPetition").addEventListener("click", () => copyTextarea("petitionOutput", "btnCopyPetition", "contract"));
    if ($("btnDownloadPetition")) $("btnDownloadPetition").addEventListener("click", () => requireModule("contract", () => { const el = $("petitionOutput"); if (el) triggerBlobDownload(el.value, "text/plain;charset=utf-8", "VERITAXA_Peticao_e_Quesitos.txt"); }));

    // Superendividamento, RMC, Benford
    ["superIncome", "superEssentials", "superMonths", "superGrace", "superMaxPct"].forEach((id) => { const el = $(id); if (el) el.addEventListener("input", () => { if (hasEntitlement("super")) calculateSuper(); }); });
    if ($("btnAddDebt")) $("btnAddDebt").addEventListener("click", () => { superDebts.push({ creditor: `${isEn ? "Creditor" : "Credor"} ${superDebts.length + 1}`, modality: isEn ? "Credit" : "Crédito", balance: 5000, currentPayment: 300 }); renderSuperDebtsInputs(); if (hasEntitlement("super")) calculateSuper(); });
    if ($("btnSuperRun")) $("btnSuperRun").addEventListener("click", () => requireModule("super", () => calculateSuper()));
    if ($("btnDownloadSuperExcel")) $("btnDownloadSuperExcel").addEventListener("click", () => requireModule("super", () => { if (lastSuperPlan) triggerBlobDownload(window.VeritaxaMath.buildOverindebtednessExcelXml(lastSuperPlan), "application/vnd.ms-excel;charset=utf-8", "VERITAXA_Plano_Superendividamento_60m.xls"); }));
    if ($("btnCopySuperMinute")) $("btnCopySuperMinute").addEventListener("click", () => copyTextarea("superMinute", "btnCopySuperMinute", "super"));

    ["rmcWithdrawn", "rmcDeduction", "rmcMonths", "rmcBacenRate", "rmcTerm"].forEach((id) => { const el = $(id); if (el) el.addEventListener("input", () => { if (hasEntitlement("rmc")) calculateRmc(); }); });
    if ($("btnRmcRun")) $("btnRmcRun").addEventListener("click", () => requireModule("rmc", () => calculateRmc()));
    if ($("btnBenfordRun")) $("btnBenfordRun").addEventListener("click", () => requireModule("benford", () => calculateBenford()));
    if ($("btnBenfordSample")) $("btnBenfordSample").addEventListener("click", () => { $("benfordInput").value = [1240.50,1890.00,1120.30,2350.00,2890.40,3150.00,4210.80,1540.20,1085.00,2190.00,3670.50,5420.00,1320.90,1780.00,2460.00,6180.00,7250.00,8190.00,9450.00,1410.00,1650.00,1980.00,2110.00,2750.00,3090.00,3890.00,4590.00,5120.00,1190.00,1295.00,1480.00,1730.00,2040.00,2610.00,3340.00,4880.00].join("\n"); if (hasEntitlement("benford")) calculateBenford(); });
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (pageCfg.isEducational) {
      if ($("vtxTopLicenseBtn")) $("vtxTopLicenseBtn").addEventListener("click", () => openPayModal("impugnacao"));
      if ($("btnEduOpenPlans")) $("btnEduOpenPlans").addEventListener("click", () => openPayModal("impugnacao"));
      document.querySelectorAll(".js-demo-open-plans, .js-open-plan").forEach((btn) => {
        btn.addEventListener("click", () => openPayModal(btn.dataset.plan || "impugnacao"));
      });
      if (window.VeritaxaGraph && $("eduEcosystemGraph")) {
        window.VeritaxaGraph.renderEcosystemGraph("eduEcosystemGraph");
        window.VeritaxaGraph.renderDidacticAnatomyExplorer("eduAnatomyExplorer");
      }
      initBillingConfig();
      return;
    }
    if (isEn) {
      batchContracts = [
        { label: "Bank A — Payroll Loan #01", modalityKey: "consignado_inss", contractDate: "2024-06", principal: 32450, fees: 2650, installment: 968.40, totalInstallments: 84, paidInstallments: 24 },
        { label: "Bank B — Payroll Loan #02", modalityKey: "consignado_inss", contractDate: "2023-11", principal: 18500, fees: 1200, installment: 590.00, totalInstallments: 84, paidInstallments: 30 },
        { label: "Lender C — Auto Loan (CDC)", modalityKey: "veiculos_pf", contractDate: "2024-03", principal: 55000, fees: 3400, installment: 2210.00, totalInstallments: 48, paidInstallments: 18 },
        { label: "Bank D — Personal Loan", modalityKey: "pessoal_nao_consignado", contractDate: "2024-08", principal: 14000, fees: 950, installment: 1295.00, totalInstallments: 24, paidInstallments: 10 },
        { label: "Card E — Installment Credit", modalityKey: "cartao_parcelado_pf", contractDate: "2024-09", principal: 9800, fees: 450, installment: 1180.00, totalInstallments: 18, paidInstallments: 8 },
      ];
      superDebts = [
        { creditor: "Bank A (Payroll Loan)", modality: "Payroll", balance: 28000, currentPayment: 1120 },
        { creditor: "Bank B (Personal Loan)", modality: "Personal", balance: 16500, currentPayment: 980 },
        { creditor: "Card C (Revolving/Installment)", modality: "Credit Card", balance: 11200, currentPayment: 790 },
        { creditor: "Bank D (Overdraft)", modality: "Overdraft", balance: 6800, currentPayment: 460 },
      ];
    }
    const qs = new URLSearchParams(window.location.search);
    const qsMod = qs.get("mod");
    const qsMode = qs.get("mode");
    populateModalities();
    if (qsMod && $("modality")) $("modality").value = qsMod;
    renderBatchInputs();
    renderSuperDebtsInputs();
    bindEvents();
    initBillingConfig();
    switchMode(qsMode || pageCfg.defaultMode || "contract");
    refreshBacenRate();
  });
})();
