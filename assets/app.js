/**
 * VERITAXA — Controlador Self-Service (Auditoria de Contratos + RMC/RCC + Lei de Benford + Exportação Excel/PDF)
 *
 * CONFIGURAÇÃO DO PAYWALL AUTOMÁTICO (ZERO INTERAÇÃO HUMANA):
 * Quando você criar seu link de checkout Pix/Cartão (Asaas, Kiwify, Mercado Pago ou Stripe),
 * basta alterar `enabled: true` e preencher `checkoutUrl` abaixo.
 * O Diagnóstico Inicial e a prévia continuam 100% gratuitos (motor de SEO orgânico no Google),
 * e o download da Planilha Excel com Fórmulas + Laudo PDF Completo redireciona direto ao Pix automático!
 */
(function () {
  "use strict";

  const VERITAXA_PAYWALL = {
    enabled: false, // Altere para true após configurar o checkoutUrl abaixo
    checkoutUrl: "", // Ex.: "https://pay.kiwify.com.br/SEU-LINK" ou link Asaas/Stripe
    unlockTokenParam: "pro", // Após pagamento, redirecione o cliente para ?pro=VERITAXA2027 para liberar no navegador
    validUnlockCode: "VERITAXA2027",
  };

  const pageCfg = window.VERITAXA_PAGE || {
    lang: "pt",
    defaultModality: "consignado_inss",
    defaultMode: "contract",
    assetBase: "assets/",
  };
  const isEn = pageCfg.lang === "en";
  let lastReport = null;

  function isProUnlocked() {
    if (!VERITAXA_PAYWALL.enabled) return true;
    const params = new URLSearchParams(window.location.search);
    if (params.get(VERITAXA_PAYWALL.unlockTokenParam) === VERITAXA_PAYWALL.validUnlockCode) {
      try { localStorage.setItem("veritaxa_pro_unlocked", "1"); } catch (_) {}
      return true;
    }
    try { return localStorage.getItem("veritaxa_pro_unlocked") === "1"; } catch (_) { return false; }
  }

  function fmtMoney(v) {
    const loc = isEn ? "en-US" : "pt-BR";
    const cur = isEn ? "USD" : "BRL";
    return new Intl.NumberFormat(loc, { style: "currency", currency: cur, minimumFractionDigits: 2 }).format(v || 0);
  }
  function fmtPct(v, dec) {
    return `${Number(v || 0).toFixed(dec == null ? 2 : dec).replace(".", isEn ? "." : ",")}%`;
  }

  function $(id) { return document.getElementById(id); }

  function populateModalities() {
    const sel = $("modality");
    if (!sel) return;
    sel.innerHTML = "";
    const cat = window.VeritaxaBacen.SERIES_CATALOG;
    for (const key of Object.keys(cat)) {
      const opt = document.createElement("option");
      opt.value = key;
      opt.textContent = isEn ? cat[key].nameEn : `${cat[key].namePt} (SGS ${cat[key].code})`;
      if (key === pageCfg.defaultModality) opt.selected = true;
      sel.appendChild(opt);
    }
  }

  async function refreshBacenRate() {
    const modEl = $("modality");
    const dateEl = $("contractDate");
    const rateEl = $("bacenRate");
    const pill = $("bacenStatus");
    if (!modEl || !dateEl || !rateEl) return;

    if (pill) {
      pill.className = "bacen-pill loading";
      pill.textContent = isEn
        ? "Fetching official Central Bank benchmark rate..."
        : "Consultando taxa média oficial no Banco Central (SGS)...";
    }

    const res = await window.VeritaxaBacen.fetchLiveBacenRate(modEl.value, dateEl.value || "2024-06", pageCfg.assetBase);
    rateEl.value = res.rate.toFixed(2);

    const rmcBacenEl = $("rmcBacenRate");
    if (rmcBacenEl && modEl.value === "consignado_inss") {
      rmcBacenEl.value = res.rate.toFixed(2);
    }

    if (pill) {
      pill.className = "bacen-pill";
      const srcTag = res.source === "live_api"
        ? (isEn ? "LIVE BCB API" : "API Oficial BACEN Ao Vivo")
        : res.source === "live_cache"
        ? (isEn ? "Official BCB (Cached)" : "API Oficial BACEN (Cache)")
        : (isEn ? "Audited Official Snapshot" : "Base Oficial BACEN Auditada");
      pill.innerHTML = `<span>SGS <strong>#${res.code}</strong> • Ref. ${res.refMonth}: <strong>${fmtPct(res.rate)} a.m.</strong></span><span>${srcTag}</span>`;
    }
    calculateContract();
  }

  function renderBalanceChart(report) {
    const box = $("balanceChart");
    if (!box) return;
    const sPrice = report.scenarioBacenPrice.schedule;
    const sGauss = report.scenarioGaussBacen.schedule;
    const n = sPrice.length;
    if (n < 2) return;

    const W = 680, H = 220, padL = 54, padR = 16, padT = 16, padB = 28;
    const maxY = Math.max(report.principalContracted, ...sPrice.map((r) => r.balanceOriginal), 1);

    const xOf = (i) => padL + (i / (n - 1)) * (W - padL - padR);
    const yOf = (v) => padT + (1 - Math.max(0, v) / maxY) * (H - padT - padB);

    const pathOf = (arr) => arr.map((v, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(" ");

    const origBal = sPrice.map((r) => r.balanceOriginal);
    const bacenBal = sPrice.map((r) => r.balanceRecalc);
    const gaussBal = sGauss.map((r) => r.balanceRecalc);

    const gridLines = [0, 0.25, 0.5, 0.75, 1].map((frac) => {
      const y = yOf(maxY * frac).toFixed(1);
      const lbl = Math.round(maxY * frac).toLocaleString(isEn ? "en-US" : "pt-BR");
      return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3,3"/>` +
             `<text x="${padL - 6}" y="${Number(y) + 4}" text-anchor="end" font-size="10" fill="#64748b">${lbl}</text>`;
    }).join("");

    box.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Evolução do Saldo Devedor">
        ${gridLines}
        <path d="${pathOf(origBal)}" fill="none" stroke="#b91c1c" stroke-width="2.6"/>
        <path d="${pathOf(bacenBal)}" fill="none" stroke="#0f766e" stroke-width="2.6"/>
        <path d="${pathOf(gaussBal)}" fill="none" stroke="#c89b3c" stroke-width="2.2" stroke-dasharray="5,4"/>
        <text x="${padL}" y="${H - 6}" font-size="10" fill="#64748b">${isEn ? "Month 1" : "Parcela 1"}</text>
        <text x="${W - padR}" y="${H - 6}" text-anchor="end" font-size="10" fill="#64748b">${isEn ? "Month" : "Parcela"} ${n}</text>
      </svg>`;
  }

  function calculateContract() {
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
      contractLabel: ($("contractLabel") && $("contractLabel").value.trim()) || (isEn ? "Loan Agreement Audit" : "Contrato Bancário"),
      modalityKey: $("modality").value,
      contractDate: $("contractDate").value || "2024-06",
      principalContracted: principal,
      embeddedFees: fees,
      installmentValue: installment,
      totalInstallments: n,
      paidInstallments: paid,
      contractDeclaredMonthlyPct: declared,
      bacenRateMonthlyPct: bacenRate,
    }, isEn);
    lastReport = report;

    // Verdict banner
    const banner = $("verdictBanner");
    banner.className = `verdict-banner ${report.abusivenessTier}`;
    $("verdictTitle").textContent = report.abusivenessLabel;
    const discTxt = report.rateDiscrepancyPp != null && Math.abs(report.rateDiscrepancyPp) >= 0.05
      ? (isEn
          ? ` | Hidden rate gap vs. stated contract rate: ${report.rateDiscrepancyPp > 0 ? "+" : ""}${report.rateDiscrepancyPp.toFixed(2)} p.p./mo`
          : ` | Divergência oculta frente à taxa informada no contrato: ${report.rateDiscrepancyPp > 0 ? "+" : ""}${report.rateDiscrepancyPp.toFixed(2)} p.p./mês`)
      : "";
    $("verdictSub").textContent = isEn
      ? `Effective IRR on net cash released: ${fmtPct(report.impliedMonthlyRateOnNetPct)}/mo (${fmtPct(report.impliedAnnualRateOnNetPct)}/yr) vs. Benchmark ${fmtPct(report.bacenMonthlyPct)}/mo${discTxt}`
      : `Taxa Efetiva Real (sobre valor líquido liberado): ${fmtPct(report.impliedMonthlyRateOnNetPct)} a.m. (${fmtPct(report.impliedAnnualRateOnNetPct)} a.a.) vs. Média BACEN ${fmtPct(report.bacenMonthlyPct)} a.m.${discTxt}`;
    $("verdictRatio").textContent = `${report.bacenRatio.toFixed(2).replace(".", isEn ? "." : ",")}x`;

    // KPIs
    const sp = report.scenarioBacenPrice;
    $("kpiRealRate").textContent = `${fmtPct(report.impliedMonthlyRateOnNetPct)} a.m.`;
    $("kpiRealRateSub").textContent = `${fmtPct(report.impliedAnnualRateOnNetPct)} a.a. (líq. ${fmtMoney(report.netPrincipalReleased)})`;
    $("kpiBacenRate").textContent = `${fmtPct(report.bacenMonthlyPct)} a.m.`;
    $("kpiBacenRateSub").textContent = `${fmtPct(report.bacenAnnualPct)} a.a. (${report.excessOverBacenPct >= 0 ? "+" : ""}${report.excessOverBacenPct.toFixed(1)}%)`;
    $("kpiSavings").textContent = fmtMoney(sp.totalSavings);
    $("kpiSavingsSub").textContent = isEn
      ? `New payment: ${fmtMoney(sp.firstInstallment)}/mo`
      : `Nova parcela BACEN: ${fmtMoney(sp.firstInstallment)}/mês`;
    $("kpiRefund").textContent = fmtMoney(sp.overchargePaidSimple);
    $("kpiRefundSub").textContent = isEn
      ? `Double (2x statutory): ${fmtMoney(sp.overchargePaidDouble)}`
      : `Em dobro (art. 42 CDC): ${fmtMoney(sp.overchargePaidDouble)}`;

    // Scenarios comparison table
    const tbodyComp = $("scenariosBody");
    const scenarios = [report.scenarioBacenPrice, report.scenarioBacenSac, report.scenarioGaussBacen];
    tbodyComp.innerHTML = scenarios.map((sc) => `
      <tr>
        <td><strong>${sc.name}</strong></td>
        <td>${fmtMoney(sc.firstInstallment)}</td>
        <td>${fmtMoney(sc.totalPaidContract)}</td>
        <td>${fmtMoney(sc.totalRecalculated)}</td>
        <td style="color:#0f766e;font-weight:800">${fmtMoney(sc.totalSavings)}</td>
        <td style="font-weight:700">${fmtMoney(sc.overchargePaidSimple)}</td>
        <td>${fmtMoney(sc.overchargePaidDouble)}</td>
      </tr>`).join("");

    // Schedule table (first 12 rows or all if unlocked & toggled)
    const showAll = $("showAllRows") && $("showAllRows").checked && isProUnlocked();
    const rowsToShow = showAll ? sp.schedule : sp.schedule.slice(0, 12);
    $("scheduleBody").innerHTML = rowsToShow.map((r) => `
      <tr>
        <td>${r.n}</td>
        <td>${fmtMoney(r.pmtOriginal)}</td>
        <td>${fmtMoney(r.interestOriginal)}</td>
        <td>${fmtMoney(r.balanceOriginal)}</td>
        <td>${fmtMoney(r.pmtRecalc)}</td>
        <td>${fmtMoney(r.interestRecalc)}</td>
        <td>${fmtMoney(r.balanceRecalc)}</td>
        <td style="color:${r.monthlyOvercharge > 0 ? "#b91c1c" : "#0f766e"};font-weight:700">${fmtMoney(r.monthlyOvercharge)}</td>
        <td>${fmtMoney(r.cumulativeOvercharge)}</td>
      </tr>`).join("");

    const noteEl = $("scheduleLimitNote");
    if (noteEl) {
      noteEl.textContent = rowsToShow.length < sp.schedule.length
        ? (isEn
            ? `Showing first ${rowsToShow.length} of ${sp.schedule.length} installments. Export full Excel workbook or check "Show all rows" to inspect every month.`
            : `Exibindo as primeiras ${rowsToShow.length} de ${sp.schedule.length} parcelas. Baixe a Planilha Excel completa ou marque "Mostrar todas" para ver o fluxo integral.`)
        : (isEn ? `Showing all ${sp.schedule.length} installments.` : `Exibindo todas as ${sp.schedule.length} parcelas.`);
    }

    // Print header metadata
    const ph = $("printMeta");
    if (ph) {
      ph.textContent = `VERITAXA | ${report.contractLabel} | Data-Base: ${report.contractDate} | Gerado em ${new Date().toLocaleDateString(isEn ? "en-US" : "pt-BR")} | Base Oficial SGS/BACEN`;
    }

    renderBalanceChart(report);
  }

  function calculateRmc() {
    const withdrawn = parseFloat($("rmcWithdrawn").value) || 0;
    const deduction = parseFloat($("rmcDeduction").value) || 0;
    const months = parseInt($("rmcMonths").value, 10) || 0;
    const rate = parseFloat($("rmcBacenRate").value) || 1.80;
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
    const raw = ($("benfordInput") && $("benfordInput").value) || "";
    const tokens = raw.split(/[\s;|\n]+/).map((t) => t.replace(/[R\$€£]/g, "").replace(/\.(?=\d{3}(?:,|$))/g, "").replace(",", "."));
    const nums = tokens.map((t) => parseFloat(t)).filter((x) => isFinite(x) && Math.abs(x) > 0);
    const res = window.VeritaxaMath.benfordFirstDigitAudit(nums);

    $("benfordN").textContent = String(res.n);
    $("benfordMad").textContent = res.mad.toFixed(5);
    $("benfordChi").textContent = res.chiSquare.toFixed(2);
    $("benfordStatus").textContent = res.conformity.replace(/_/g, " ");

    const tbody = $("benfordBody");
    if (tbody) {
      tbody.innerHTML = res.rows.map((r) => `
        <tr>
          <td><strong>Dígito ${r.digit}</strong></td>
          <td>${r.count}</td>
          <td>${fmtPct(r.observedPct)}</td>
          <td>${fmtPct(r.expectedPct)}</td>
          <td style="color:${Math.abs(r.diffPp) > 3.5 ? "#b91c1c" : "#0f766e"};font-weight:700">${r.diffPp > 0 ? "+" : ""}${r.diffPp.toFixed(2)} p.p.</td>
        </tr>`).join("");
    }
  }

  function handleProAction(actionFn) {
    if (isProUnlocked()) {
      actionFn();
      return;
    }
    if (VERITAXA_PAYWALL.checkoutUrl) {
      window.open(VERITAXA_PAYWALL.checkoutUrl, "_blank", "noopener");
    } else {
      alert(isEn ? "Checkout URL not configured yet." : "Link de checkout Pix ainda não configurado em VERITAXA_PAYWALL.");
    }
  }

  function downloadExcel() {
    if (!lastReport) return;
    handleProAction(() => {
      const xml = window.VeritaxaMath.buildExcelXmlWorkbook(lastReport, isEn);
      const blob = new Blob([xml], { type: "application/vnd.ms-excel;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `VERITAXA_Pericia_${lastReport.modalityKey}_${lastReport.contractDate}.xls`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }

  function printPdfReport() {
    handleProAction(() => window.print());
  }

  function switchMode(mode) {
    document.querySelectorAll(".mode-tab").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
    ["panelContract", "panelRmc", "panelBenford"].forEach((id) => {
      const el = $(id);
      if (el) el.classList.add("hidden");
    });
    const map = { contract: "panelContract", rmc: "panelRmc", benford: "panelBenford" };
    const target = $(map[mode] || "panelContract");
    if (target) target.classList.remove("hidden");
    if (mode === "rmc") calculateRmc();
    if (mode === "benford") calculateBenford();
  }

  function bindEvents() {
    document.querySelectorAll(".mode-tab").forEach((btn) => {
      btn.addEventListener("click", () => switchMode(btn.dataset.mode));
    });

    if ($("modality")) $("modality").addEventListener("change", refreshBacenRate);
    if ($("contractDate")) $("contractDate").addEventListener("change", refreshBacenRate);

    ["contractLabel", "principal", "embeddedFees", "installment", "totalInstallments", "paidInstallments", "declaredRate", "bacenRate", "showAllRows"].forEach((id) => {
      const el = $(id);
      if (el) el.addEventListener("input", calculateContract);
      if (el && el.type === "checkbox") el.addEventListener("change", calculateContract);
    });

    if ($("btnCalculate")) $("btnCalculate").addEventListener("click", calculateContract);
    if ($("btnDownloadExcel")) $("btnDownloadExcel").addEventListener("click", downloadExcel);
    if ($("btnPrintPdf")) $("btnPrintPdf").addEventListener("click", printPdfReport);

    ["rmcWithdrawn", "rmcDeduction", "rmcMonths", "rmcBacenRate", "rmcTerm"].forEach((id) => {
      const el = $(id);
      if (el) el.addEventListener("input", calculateRmc);
    });
    if ($("btnBenfordRun")) $("btnBenfordRun").addEventListener("click", calculateBenford);
    if ($("btnBenfordSample")) {
      $("btnBenfordSample").addEventListener("click", () => {
        $("benfordInput").value = [
          1240.50, 1890.00, 1120.30, 2350.00, 2890.40, 3150.00, 4210.80, 1540.20, 1085.00, 2190.00,
          3670.50, 5420.00, 1320.90, 1780.00, 2460.00, 6180.00, 7250.00, 8190.00, 9450.00, 1410.00,
          1650.00, 1980.00, 2110.00, 2750.00, 3090.00, 3890.00, 4590.00, 5120.00, 1190.00, 1295.00,
          1480.00, 1730.00, 2040.00, 2610.00, 3340.00, 4880.00
        ].join("\n");
        calculateBenford();
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    populateModalities();
    bindEvents();
    switchMode(pageCfg.defaultMode || "contract");
    refreshBacenRate();
  });
})();
