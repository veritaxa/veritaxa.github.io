/**
 * VERITAXA v2.0 — Controlador Self-Service Completo (Zero Interação Humana)
 * 1) Leitor Local de PDF/Texto de CCB (LGPD — 100% no navegador)
 * 2) Detalhador de Tarifas Indevidas STJ (Temas 972/958/618) + Efeito Cascata
 * 3) Gerador de Bloco Técnico para Petição Inicial + 8 Quesitos Periciais Sob Medida
 * 4) Plano de Superendividamento (Lei 14.181/2021 — 60 meses + Mínimo Existencial + Excel)
 * 5) Conversão RMC / RCC + Auditoria Forense Lei de Benford
 */
(function () {
  "use strict";

  const VERITAXA_PAYWALL = {
    enabled: false, // Altere para true após configurar o checkoutUrl (Kiwify/Asaas/Stripe)
    checkoutUrl: "",
    unlockTokenParam: "pro",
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
  let lastBacenCode = 25468;
  let lastSuperPlan = null;

  // Lista inicial realista de credores para demonstração imediata do Superendividamento
  let superDebts = [
    { creditor: "Banco A (Consignado)", modality: "Consignado", balance: 28000, currentPayment: 1120 },
    { creditor: "Banco B (Empréstimo Pessoal)", modality: "Pessoal", balance: 16500, currentPayment: 980 },
    { creditor: "Cartão C (Parcelado/Rotativo)", modality: "Cartão", balance: 11200, currentPayment: 790 },
    { creditor: "Banco D (Cheque Especial)", modality: "Cheque Esp.", balance: 6800, currentPayment: 460 },
  ];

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
    if ($("embeddedFees")) {
      $("embeddedFees").value = total.toFixed(2);
    }
    calculateContract();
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
    lastBacenCode = res.code;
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

    const gridLines = [0, 0.25, 0.5, 0.75, 1].map((frac) => {
      const y = yOf(maxY * frac).toFixed(1);
      const lbl = Math.round(maxY * frac).toLocaleString(isEn ? "en-US" : "pt-BR");
      return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3,3"/>` +
             `<text x="${padL - 6}" y="${Number(y) + 4}" text-anchor="end" font-size="10" fill="#64748b">${lbl}</text>`;
    }).join("");

    box.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Evolução do Saldo Devedor">
        ${gridLines}
        <path d="${pathOf(sPrice.map((r) => r.balanceOriginal))}" fill="none" stroke="#b91c1c" stroke-width="2.6"/>
        <path d="${pathOf(sPrice.map((r) => r.balanceRecalc))}" fill="none" stroke="#0f766e" stroke-width="2.6"/>
        <path d="${pathOf(sGauss.map((r) => r.balanceRecalc))}" fill="none" stroke="#c89b3c" stroke-width="2.2" stroke-dasharray="5,4"/>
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

    // 1. Verdict banner
    const banner = $("verdictBanner");
    banner.className = `verdict-banner ${report.abusivenessTier}`;
    $("verdictTitle").textContent = report.abusivenessLabel;
    const discTxt = report.rateDiscrepancyPp != null && Math.abs(report.rateDiscrepancyPp) >= 0.05
      ? (isEn
          ? ` | Hidden rate gap vs. stated rate: ${report.rateDiscrepancyPp > 0 ? "+" : ""}${report.rateDiscrepancyPp.toFixed(2)} p.p./mo`
          : ` | Divergência oculta frente à taxa declarada: ${report.rateDiscrepancyPp > 0 ? "+" : ""}${report.rateDiscrepancyPp.toFixed(2)} p.p./mês`)
      : "";
    $("verdictSub").textContent = isEn
      ? `Effective IRR on net cash released: ${fmtPct(report.impliedMonthlyRateOnNetPct)}/mo (${fmtPct(report.impliedAnnualRateOnNetPct)}/yr) vs. Benchmark ${fmtPct(report.bacenMonthlyPct)}/mo${discTxt}`
      : `Taxa Efetiva Real (sobre líquido liberado): ${fmtPct(report.impliedMonthlyRateOnNetPct)} a.m. (${fmtPct(report.impliedAnnualRateOnNetPct)} a.a.) vs. Média BACEN ${fmtPct(report.bacenMonthlyPct)} a.m.${discTxt}`;
    $("verdictRatio").textContent = `${report.bacenRatio.toFixed(2).replace(".", isEn ? "." : ",")}x`;

    // 2. Cascade Fees Impact Alert (Diferencial #2)
    const cascade = window.VeritaxaMath.calculateFeesCascadeImpact(
      report.embeddedFees,
      report.impliedMonthlyRateOnContractedPct,
      report.totalInstallments
    );
    const cascadeBox = $("cascadeAlert");
    if (cascadeBox) {
      if (report.embeddedFees > 0) {
        cascadeBox.classList.remove("hidden");
        cascadeBox.innerHTML = isEn
          ? `<strong>Hidden Fees Compounding Cascade:</strong> Embedded fees/insurance of <strong>${fmtMoney(cascade.embeddedFees)}</strong> cost <strong>${fmtMoney(cascade.totalCascadeCost)}</strong> over ${report.totalInstallments} months (<strong>${cascade.multiplier}x</strong> — including <strong>${fmtMoney(cascade.interestOnFees)}</strong> in pure compound interest charged on undue fees!).`
          : `<strong>Efeito Cascata de Tarifas/Seguros (STJ):</strong> Os <strong>${fmtMoney(cascade.embeddedFees)}</strong> financiados no principal viram <strong>${fmtMoney(cascade.totalCascadeCost)}</strong> ao final de ${report.totalInstallments} parcelas (<strong>${cascade.multiplier.toFixed(2).replace(".", ",")}x</strong> — sendo <strong>${fmtMoney(cascade.interestOnFees)}</strong> apenas de juros compostos cobrados sobre encargos indevidos!).`;
      } else {
        cascadeBox.classList.add("hidden");
      }
    }

    // 3. KPIs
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

    // 4. Scenarios comparison table
    const scenarios = [report.scenarioBacenPrice, report.scenarioBacenSac, report.scenarioGaussBacen];
    $("scenariosBody").innerHTML = scenarios.map((sc) => `
      <tr>
        <td><strong>${sc.name}</strong></td>
        <td>${fmtMoney(sc.firstInstallment)}</td>
        <td>${fmtMoney(sc.totalPaidContract)}</td>
        <td>${fmtMoney(sc.totalRecalculated)}</td>
        <td style="color:#0f766e;font-weight:800">${fmtMoney(sc.totalSavings)}</td>
        <td style="font-weight:700">${fmtMoney(sc.overchargePaidSimple)}</td>
        <td>${fmtMoney(sc.overchargePaidDouble)}</td>
      </tr>`).join("");

    // 5. Schedule table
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

    // 6. Petition & Quesitos Generator (Diferencial #3)
    const petBox = $("petitionOutput");
    if (petBox) {
      petBox.value = window.VeritaxaMath.buildPetitionAndQuesitos(
        report,
        getStjFeesDetail(),
        cascade,
        lastBacenCode,
        isEn
      );
    }

    const ph = $("printMeta");
    if (ph) {
      ph.textContent = `VERITAXA | ${report.contractLabel} | Data-Base: ${report.contractDate} | Gerado em ${new Date().toLocaleDateString(isEn ? "en-US" : "pt-BR")} | Base Oficial SGS/BACEN #${lastBacenCode}`;
    }

    renderBalanceChart(report);
  }

  // ==================== LEITOR DE CCB (PDF / TEXTO LOCAL LGPD) ====================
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

    const sumFees =
      parsed.fees.seguroPrestamista +
      parsed.fees.tarifaAvaliacao +
      parsed.fees.registroContrato +
      parsed.fees.servicosTerceiros +
      parsed.fees.tacTecOutras;
    if (sumFees > 0) {
      $("embeddedFees").value = sumFees.toFixed(2);
      const acc = $("stjAccordion");
      if (acc) acc.open = true;
    }

    if (status) {
      if (parsed.matchedFields.length > 0) {
        status.textContent = isEn
          ? `Extracted (${sourceLabel}): ${parsed.matchedFields.join(" • ")}`
          : `Extraído localmente (${sourceLabel}): ${parsed.matchedFields.join(" • ")}`;
      } else {
        status.textContent = isEn
          ? "No standard loan fields recognized in this file. Check if the PDF is scanned image-only or fill fields manually."
          : "Nenhum campo padrão reconhecido neste arquivo (PDF escaneado como imagem?). Você pode colar o texto ou preencher manualmente.";
      }
    }
    refreshBacenRate();
  }

  // ==================== SUPERENDIVIDAMENTO (LEI 14.181/2021) ====================
  function renderSuperDebtsInputs() {
    const container = $("superDebtsList");
    if (!container) return;
    container.innerHTML = superDebts.map((d, idx) => `
      <div class="debt-row" data-idx="${idx}">
        <div>
          <label>${isEn ? "Creditor" : "Credor / Banco"}</label>
          <input type="text" class="sd-cred" value="${d.creditor}">
        </div>
        <div>
          <label>${isEn ? "Type" : "Modalidade"}</label>
          <input type="text" class="sd-mod" value="${d.modality}">
        </div>
        <div>
          <label>${isEn ? "Total Debt" : "Saldo Dívida (R$)"}</label>
          <input type="number" step="100" class="sd-bal" value="${d.balance}">
        </div>
        <div>
          <label>${isEn ? "Current Pmt" : "Parcela Atual (R$)"}</label>
          <input type="number" step="20" class="sd-pmt" value="${d.currentPayment}">
        </div>
        <button type="button" class="btn btn-sm btn-danger sd-del" title="Remover">&times;</button>
      </div>`).join("");

    container.querySelectorAll(".debt-row").forEach((row) => {
      const idx = parseInt(row.dataset.idx, 10);
      row.querySelector(".sd-cred").addEventListener("input", (e) => { superDebts[idx].creditor = e.target.value; calculateSuper(); });
      row.querySelector(".sd-mod").addEventListener("input", (e) => { superDebts[idx].modality = e.target.value; calculateSuper(); });
      row.querySelector(".sd-bal").addEventListener("input", (e) => { superDebts[idx].balance = parseFloat(e.target.value) || 0; calculateSuper(); });
      row.querySelector(".sd-pmt").addEventListener("input", (e) => { superDebts[idx].currentPayment = parseFloat(e.target.value) || 0; calculateSuper(); });
      row.querySelector(".sd-del").addEventListener("click", () => {
        if (superDebts.length > 1) {
          superDebts.splice(idx, 1);
          renderSuperDebtsInputs();
          calculateSuper();
        }
      });
    });
  }

  function calculateSuper() {
    if (!$("superIncome")) return;
    const income = parseFloat($("superIncome").value) || 0;
    const essentials = parseFloat($("superEssentials").value) || 0;
    const months = parseInt($("superMonths").value, 10) || 60;
    const grace = parseInt($("superGrace").value, 10) || 0;
    const maxPct = parseFloat($("superMaxPct").value) || 35;
    if (income <= 0) return;

    const plan = window.VeritaxaMath.simulateOverindebtednessPlan(income, essentials, superDebts, months, grace, maxPct);
    lastSuperPlan = plan;

    const banner = $("superBanner");
    if (banner) {
      banner.className = `verdict-banner ${plan.isOverindebted ? "INDICIO_FORTE" : "CONFORME"}`;
      $("superBannerTitle").textContent = plan.isOverindebted
        ? (isEn ? "Over-Indebtedness Confirmed — Repayment Plan Triggered" : "Superendividamento Caracterizado (Comprometimento Excede o Mínimo Existencial)")
        : (isEn ? "Debt Load Within Capacity Threshold" : "Comprometimento Dentro da Capacidade Mensal Estimada");
      $("superBannerSub").textContent = isEn
        ? `Current monthly debt burden: ${fmtPct(plan.currentCommitmentPct)} (${fmtMoney(plan.totalCurrentPayment)}) -> Proposed ${plan.planMonths}m Plan: ${fmtMoney(plan.proposedMonthlyTotal)}/mo (${fmtPct(plan.proposedCommitmentPct)}), preserving ${fmtMoney(plan.preservedIncome)}/mo.`
        : `Parcelas atuais consomem ${fmtPct(plan.currentCommitmentPct)} da renda (${fmtMoney(plan.totalCurrentPayment)}/mês; déficit de ${fmtMoney(plan.monthlyDeficitCurrent)}/mês). Plano art. 104-A CDC em ${plan.planMonths} meses reduz para ${fmtMoney(plan.proposedMonthlyTotal)}/mês, preservando ${fmtMoney(plan.preservedIncome)}/mês para subsistência.`;
      $("superBannerRatio").textContent = fmtPct(plan.currentCommitmentPct, 1);
    }

    $("superTotalDebt").textContent = fmtMoney(plan.totalDebt);
    $("superProposedPmt").textContent = `${fmtMoney(plan.proposedMonthlyTotal)}/mês`;
    $("superProposedSub").textContent = `${plan.planMonths}x (carência: ${plan.graceMonths}m)`;
    $("superRelief").textContent = `${fmtMoney(plan.monthlyRelief)}/mês`;
    $("superPreserved").textContent = `${fmtMoney(plan.preservedIncome)}/mês`;
    $("superHaircutSub").textContent = plan.impliedHaircutAmount > 0
      ? `Deságio implícito no plano: ${fmtMoney(plan.impliedHaircutAmount)} (${fmtPct(plan.impliedHaircutPct, 1)})`
      : "Quitação integral do principal no prazo";

    $("superAllocBody").innerHTML = plan.allocations.map((a) => `
      <tr>
        <td><strong>${a.creditor}</strong><br><span class="hint">${a.modality}</span></td>
        <td>${fmtMoney(a.balance)}</td>
        <td>${fmtMoney(a.currentPayment)}</td>
        <td>${fmtPct(a.sharePct, 1)}</td>
        <td style="color:#0f766e;font-weight:800">${fmtMoney(a.proposedMonthlyPayment)}</td>
        <td>${fmtMoney(a.proposedTotalPayment)}</td>
        <td style="color:#0f766e;font-weight:700">${fmtMoney(a.monthlyReduction)}</td>
      </tr>`).join("");

    // Minuta pronta para Audiência de Conciliação em Bloco (Art. 104-A CDC)
    const minEl = $("superMinute");
    if (minEl) {
      const lines = plan.allocations.map(
        (a, i) => `  ${i + 1}. ${a.creditor} (${a.modality}) — Saldo ${fmtMoney(a.balance)} (${fmtPct(a.sharePct, 1)}): nova parcela mensal de ${fmtMoney(a.proposedMonthlyPayment)} por ${plan.planMonths} meses (alívio de ${fmtMoney(a.monthlyReduction)}/mês).`
      ).join("\n");
      minEl.value = `PROPOSTA DE PLANO DE PAGAMENTO EM BLOCO — SUPERENDIVIDAMENTO (LEI Nº 14.181/2021 — ART. 104-A DO CDC)

1. CAPACIDADE FINANCEIRA E PRESERVAÇÃO DO MÍNIMO EXISTENCIAL
• Renda Líquida Mensal Comprovada: ${fmtMoney(plan.netMonthlyIncome)}
• Despesas Essenciais / Mínimo Existencial Preservado: ${fmtMoney(plan.essentialExpenses)}
• Comprometimento Atual das Dívidas: ${fmtMoney(plan.totalCurrentPayment)}/mês (${fmtPct(plan.currentCommitmentPct)} da renda — déficit mensal de ${fmtMoney(plan.monthlyDeficitCurrent)})
• Capacidade Máxima Destinada ao Plano: ${fmtMoney(plan.proposedMonthlyTotal)}/mês (${fmtPct(plan.proposedCommitmentPct)} da renda), preservando ${fmtMoney(plan.preservedIncome)}/mês para subsistência digna.

2. CONDIÇÕES DO PLANO (PRAZO MÁXIMO LEGAL DE 5 ANOS — ART. 104-A, § 1º, CDC)
• Prazo Total: ${plan.planMonths} parcelas mensais sucessivas${plan.graceMonths > 0 ? ` com carência inicial de ${plan.graceMonths} mês(es) (até 180 dias previstos em lei)` : ""}
• Alívio Financeiro Mensal Imediato: ${fmtMoney(plan.monthlyRelief)}/mês
• Passivo Consolidado: ${fmtMoney(plan.totalDebt)} | Total do Plano: ${fmtMoney(plan.totalPlanPayment)}${plan.impliedHaircutAmount > 0 ? ` (ajuste/deságio de ${fmtMoney(plan.impliedHaircutAmount)} — ${fmtPct(plan.impliedHaircutPct, 1)})` : ""}

3. RATEIO PROPORCIONAL (PARI PASSU) ENTRE OS CREDORES:
${lines}

[Minuta técnica gerada automaticamente pelo VERITAXA para revisão e apresentação pelo(a) advogado(a) em audiência de conciliação.]`;
    }
  }

  // ==================== RMC / RCC & BENFORD ====================
  function calculateRmc() {
    if (!$("rmcWithdrawn")) return;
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
    if (!$("benfordInput")) return;
    const raw = $("benfordInput").value || "";
    const tokens = raw.split(/[\s;|\n]+/).map((t) => t.replace(/[R\$€£]/g, "").replace(/\.(?=\d{3}(?:,|$))/g, "").replace(",", "."));
    const nums = tokens.map((t) => parseFloat(t)).filter((x) => isFinite(x) && Math.abs(x) > 0);
    const res = window.VeritaxaMath.benfordFirstDigitAudit(nums);

    $("benfordN").textContent = String(res.n);
    $("benfordMad").textContent = res.mad.toFixed(5);
    $("benfordChi").textContent = res.chiSquare.toFixed(2);
    $("benfordStatus").textContent = res.conformity.replace(/_/g, " ");
    $("benfordBody").innerHTML = res.rows.map((r) => `
      <tr>
        <td><strong>Dígito ${r.digit}</strong></td>
        <td>${r.count}</td>
        <td>${fmtPct(r.observedPct)}</td>
        <td>${fmtPct(r.expectedPct)}</td>
        <td style="color:${Math.abs(r.diffPp) > 3.5 ? "#b91c1c" : "#0f766e"};font-weight:700">${r.diffPp > 0 ? "+" : ""}${r.diffPp.toFixed(2)} p.p.</td>
      </tr>`).join("");
  }

  // ==================== EXPORTAÇÕES & PAYWALL SELF-SERVICE ====================
  function handleProAction(actionFn) {
    if (isProUnlocked()) { actionFn(); return; }
    if (VERITAXA_PAYWALL.checkoutUrl) window.open(VERITAXA_PAYWALL.checkoutUrl, "_blank", "noopener");
    else alert("Configure checkoutUrl em VERITAXA_PAYWALL para ativar o checkout Pix.");
  }

  function triggerBlobDownload(content, mime, filename) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function copyTextarea(elId, btnId) {
    const el = $(elId);
    const btn = $(btnId);
    if (!el) return;
    handleProAction(() => {
      navigator.clipboard.writeText(el.value).then(() => {
        if (btn) {
          const old = btn.textContent;
          btn.textContent = isEn ? "Copied!" : "Copiado com sucesso!";
          setTimeout(() => { btn.textContent = old; }, 2200);
        }
      }).catch(() => {
        el.select();
        document.execCommand("copy");
      });
    });
  }

  function switchMode(mode) {
    document.querySelectorAll(".mode-tab").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
    ["panelContract", "panelRmc", "panelSuper", "panelBenford"].forEach((id) => {
      const el = $(id);
      if (el) el.classList.add("hidden");
    });
    const map = { contract: "panelContract", rmc: "panelRmc", super: "panelSuper", benford: "panelBenford" };
    const target = $(map[mode] || "panelContract");
    if (target) target.classList.remove("hidden");
    if (mode === "rmc") calculateRmc();
    if (mode === "super") calculateSuper();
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
      if (el) el.addEventListener(el.type === "checkbox" ? "change" : "input", calculateContract);
    });

    ["feeSeguro", "feeAvaliacao", "feeRegistro", "feeTerceiros", "feeTac"].forEach((id) => {
      const el = $(id);
      if (el) el.addEventListener("input", syncStjFeesToTotal);
    });

    // CCB PDF Upload & Sample Button
    if ($("ccbPdfInput")) {
      $("ccbPdfInput").addEventListener("change", async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const st = $("ccbStatus");
        if (st) st.textContent = isEn ? `Reading "${file.name}" locally in your browser...` : `Lendo "${file.name}" localmente no navegador (LGPD)...`;
        try {
          const text = await window.VeritaxaCcbParser.extractTextFromPdfFile(file);
          const parsed = window.VeritaxaCcbParser.parseCcbText(text);
          applyCcbParsed(parsed, file.name);
        } catch (err) {
          if (st) st.textContent = `Erro ao ler PDF: ${err.message}`;
        }
      });
    }
    if ($("btnCcbSample")) {
      $("btnCcbSample").addEventListener("click", () => {
        const parsed = window.VeritaxaCcbParser.parseCcbText(window.VeritaxaCcbParser.SAMPLE_CCB_TEXT);
        applyCcbParsed(parsed, "CCB Consignado Exemplo");
      });
    }

    if ($("btnCalculate")) $("btnCalculate").addEventListener("click", calculateContract);
    if ($("btnDownloadExcel")) {
      $("btnDownloadExcel").addEventListener("click", () => {
        if (!lastReport) return;
        handleProAction(() => {
          const xml = window.VeritaxaMath.buildExcelXmlWorkbook(lastReport, isEn);
          triggerBlobDownload(xml, "application/vnd.ms-excel;charset=utf-8", `VERITAXA_Pericia_${lastReport.modalityKey}_${lastReport.contractDate}.xls`);
        });
      });
    }
    if ($("btnPrintPdf")) $("btnPrintPdf").addEventListener("click", () => handleProAction(() => window.print()));
    if ($("btnCopyPetition")) $("btnCopyPetition").addEventListener("click", () => copyTextarea("petitionOutput", "btnCopyPetition"));
    if ($("btnDownloadPetition")) {
      $("btnDownloadPetition").addEventListener("click", () => {
        const el = $("petitionOutput");
        if (!el) return;
        handleProAction(() => triggerBlobDownload(el.value, "text/plain;charset=utf-8", "VERITAXA_Peticao_e_Quesitos.txt"));
      });
    }

    // Superendividamento events
    ["superIncome", "superEssentials", "superMonths", "superGrace", "superMaxPct"].forEach((id) => {
      const el = $(id);
      if (el) el.addEventListener("input", calculateSuper);
    });
    if ($("btnAddDebt")) {
      $("btnAddDebt").addEventListener("click", () => {
        superDebts.push({ creditor: `Credor ${superDebts.length + 1}`, modality: "Crédito", balance: 5000, currentPayment: 300 });
        renderSuperDebtsInputs();
        calculateSuper();
      });
    }
    if ($("btnDownloadSuperExcel")) {
      $("btnDownloadSuperExcel").addEventListener("click", () => {
        if (!lastSuperPlan) return;
        handleProAction(() => {
          const xml = window.VeritaxaMath.buildOverindebtednessExcelXml(lastSuperPlan);
          triggerBlobDownload(xml, "application/vnd.ms-excel;charset=utf-8", "VERITAXA_Plano_Superendividamento_60m.xls");
        });
      });
    }
    if ($("btnCopySuperMinute")) $("btnCopySuperMinute").addEventListener("click", () => copyTextarea("superMinute", "btnCopySuperMinute"));

    // RMC & Benford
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
    renderSuperDebtsInputs();
    bindEvents();
    switchMode(pageCfg.defaultMode || "contract");
    refreshBacenRate();
  });
})();
