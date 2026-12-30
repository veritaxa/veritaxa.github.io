/**
 * VERITAXA v3.4 — Dossiê Demonstrativo Interativo (Casos Fictícios Fixos — Zero Cálculo Gratuito de Terceiros)
 * Exibe outputs 100% reais gerados pelos motores determinísticos (Impugnação Art. 525, Contrato BACEN & Superendividamento 60m),
 * incluindo Grafos Forenses interativos, tabelas auditáveis, prévia de peças e download de planilhas Excel demonstrativas.
 */
(function () {
  "use strict";

  const cfg = window.VERITAXA_PAGE || { lang: "pt" };
  const isEn = cfg.lang === "en";

  function $(id) { return document.getElementById(id); }
  function fmtMoney(v) {
    return new Intl.NumberFormat(isEn ? "en-US" : "pt-BR", {
      style: "currency",
      currency: isEn ? "USD" : "BRL",
      minimumFractionDigits: 2,
    }).format(v || 0);
  }
  function fmtPct(v, dec) {
    return `${Number(v || 0).toFixed(dec == null ? 2 : dec).replace(".", isEn ? "." : ",")}%`;
  }
  function triggerDownload(content, mime, filename) {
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

  const DIV_EN_MAP = {
    ANATOCISMO_NAO_AUTORIZADO: {
      title: "Unauthorized Compound Interest (Anatocism)",
      legalBasis: "Res Judicata (Art. 502 & Art. 525 CPC); Simple-Interest Mandate",
      sentenceRule: "Linear simple interest (Gauss Method / no interest-on-interest)",
      claimedPractice: "Compound capitalization (Price Table / snowballing interest)",
    },
    TAXA_ACIMA_SENTENCA: {
      title: "Breach of Res Judicata — Interest Rate Above Court Mandate",
      legalBasis: "Art. 502, Art. 509 § 4 & Art. 525 CPC; Central Bank Benchmark",
      sentenceRule: "Rate capped at 1.63% /mo per court judgment",
      claimedPractice: "Claimed rate of 2.45% /mo applied in spreadsheet",
    },
    TARIFAS_EXPURGADAS_MANTIDAS: {
      title: "Barred Insurance & Fees Retained in Principal (+ Cascade Effect)",
      legalBasis: "STJ Themes 972, 958 & 618; Art. 525 CPC",
      sentenceRule: "Full removal of bundled credit insurance and illegal fees",
      claimedPractice: "Barred fees retained and compounded over 60 months",
    },
    CUMULACAO_SUMULA_472: {
      title: "Prohibited Stacking of Default Charges",
      legalBasis: "STJ Binding Precedents 30, 294, 296 & 472",
      sentenceRule: "No stacking of permanence commission with default interest/fines",
      claimedPractice: "Improperly stacked default charges retained in balance",
    },
    INDICE_CORRECAO_DIVERGENTE: {
      title: "Inflation Index Drift & Premature Default Interest Start",
      legalBasis: "Art. 509 § 4 CPC; STJ Precedent 54",
      sentenceRule: "IPCA-E index | Default interest from Service of Process",
      claimedPractice: "IGP-M index | Default interest from Contract Origination (+6.20%)",
    },
    ERRO_ARITMETICO_RESIDUAL: {
      title: "Unexplained Residual Arithmetic Overcharge",
      legalBasis: "Art. 525 § 1 V & § 4 CPC",
      sentenceRule: "Strict arithmetic alignment with dispositive ruling",
      claimedPractice: "Residual amount lacking any basis in court judgment",
    },
  };

  let demoImpReport = null;
  let demoContractReport = null;
  let demoSuperPlan = null;

  function renderImpugnacaoDemo() {
    if (!window.VeritaxaImpugnacao || !window.VeritaxaMath) return;
    const rep = window.VeritaxaImpugnacao.runImpugnacaoAudit({
      processRef: isEn
        ? "SAMPLE FICTITIOUS CASE #0000000-00.2026 — Judgment Enforcement Audit (VERITAXA DEMO)"
        : "PROCESSO FICTÍCIO Nº 0000000-00.2026.8.00.0000 — Cumprimento de Sentença (AMOSTRA VERITAXA)",
      principalBase: 45000.0,
      monthsPeriod: 60,
      sentenceRatePct: 1.63,
      claimedRatePct: 2.45,
      sentenceCap: "simples",
      claimedCap: "composta",
      sentenceIndex: "IPCA-E",
      claimedIndex: "IGP-M",
      sentenceMoraStart: "citacao",
      claimedMoraStart: "contrato",
      indexDivergencePct: 6.2,
      undueFeesKept: 2800.0,
      illegalCumulation: 3450.0,
      claimedTotalExplicit: 104850.0,
    });
    demoImpReport = rep;

    $("demoImpVerdictTitle").textContent = isEn
      ? `EXCESS EXECUTION DETECTED — ${rep.divergences.length} Objective Divergences vs. Court Judgment`
      : `EXCESSO DE EXECUÇÃO DETECTADO — ${rep.divergences.length} Divergências Objetivas Frente à Sentença`;
    $("demoImpVerdictSub").textContent = isEn
      ? `Claimed: ${fmtMoney(rep.claimedValueTotal)} vs. Undisputed (Judgment): ${fmtMoney(rep.fairValueDue)} → Excess of ${fmtMoney(rep.excessExecutionAmount)} (+${rep.excessExecutionPct.toFixed(2)}%)`
      : `Cobrado: ${fmtMoney(rep.claimedValueTotal)} vs. Incontroverso (Sentença): ${fmtMoney(rep.fairValueDue)} → Excesso de ${fmtMoney(rep.excessExecutionAmount)} (+${rep.excessExecutionPct.toFixed(2).replace(".", ",")}%)`;
    $("demoImpVerdictRatio").textContent = `+${rep.excessExecutionPct.toFixed(1).replace(".", isEn ? "." : ",")}%`;

    $("demoImpClaimed").textContent = fmtMoney(rep.claimedValueTotal);
    $("demoImpFair").textContent = fmtMoney(rep.fairValueDue);
    $("demoImpExcess").textContent = fmtMoney(rep.excessExecutionAmount);
    $("demoImpCount").textContent = String(rep.divergences.length);

    $("demoImpBody").innerHTML = rep.divergences.map((d, i) => {
      const m = isEn && DIV_EN_MAP[d.code] ? DIV_EN_MAP[d.code] : d;
      const sevLabel = isEn
        ? ({ CRITICA: "CRITICAL", ALTA: "HIGH", MEDIA: "MEDIUM" }[d.severity] || d.severity)
        : d.severity;
      return `<tr>
        <td><strong>${i + 1}. ${m.title}</strong><br><span class="hint">${m.legalBasis}</span></td>
        <td>${m.sentenceRule}</td>
        <td>${m.claimedPractice}</td>
        <td><span class="sev-pill sev-${d.severity}">${sevLabel}</span></td>
        <td style="color:#b91c1c;font-weight:800">${fmtMoney(d.impactAmount)}</td>
      </tr>`;
    }).join("");

    if (window.VeritaxaGraph) {
      window.VeritaxaGraph.renderImpugnacaoGraph("demoImpGraphBox", rep);
    }

    const headerMark = isEn
      ? "=== [DEMONSTRATION SAMPLE — FICTITIOUS CASE GENERATED BY VERITAXA PRO] ===\n\n"
      : "=== [AMOSTRA DEMONSTRATIVA — CASO FICTÍCIO GERADO PELO VERITAXA PRO] ===\n\n";
    $("demoImpDraft").value = headerMark + window.VeritaxaImpugnacao.buildDeterministicImpugnacaoText(rep, isEn);
  }

  function renderBalanceChart(report) {
    const box = $("demoBalanceChart");
    if (!box) return;
    const sPrice = report.scenarioBacenPrice.schedule;
    const sGauss = report.scenarioGaussBacen.schedule;
    const n = sPrice.length;
    const W = 680, H = 220, padL = 56, padR = 16, padT = 16, padB = 28;
    const maxY = Math.max(report.principalContracted, ...sPrice.map((r) => r.balanceOriginal), 1);
    const xOf = (i) => padL + (i / (n - 1)) * (W - padL - padR);
    const yOf = (v) => padT + (1 - Math.max(0, v) / maxY) * (H - padT - padB);
    const pathOf = (arr) => arr.map((v, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(" ");
    const gridLines = [0, 0.25, 0.5, 0.75, 1].map((frac) => {
      const y = yOf(maxY * frac).toFixed(1);
      const lbl = Math.round(maxY * frac).toLocaleString(isEn ? "en-US" : "pt-BR");
      return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3,3"/><text x="${padL - 6}" y="${Number(y) + 4}" text-anchor="end" font-size="10" fill="#64748b">${lbl}</text>`;
    }).join("");
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${isEn ? "Principal Balance Trajectory" : "Evolução do Saldo Devedor"}">${gridLines}<path d="${pathOf(sPrice.map((r) => r.balanceOriginal))}" fill="none" stroke="#b91c1c" stroke-width="2.6"/><path d="${pathOf(sPrice.map((r) => r.balanceRecalc))}" fill="none" stroke="#0f766e" stroke-width="2.6"/><path d="${pathOf(sGauss.map((r) => r.balanceRecalc))}" fill="none" stroke="#c89b3c" stroke-width="2.2" stroke-dasharray="5,4"/><text x="${padL}" y="${H - 6}" font-size="10" fill="#64748b">${isEn ? "Payment 1" : "Parcela 1"}</text><text x="${W - padR}" y="${H - 6}" text-anchor="end" font-size="10" fill="#64748b">${isEn ? `Payment ${n}` : `Parcela ${n}`}</text></svg>`;
  }

  function renderContractDemo() {
    if (!window.VeritaxaMath) return;
    const report = window.VeritaxaMath.runContractAudit({
      contractLabel: isEn
        ? "SAMPLE PAYROLL LOAN CCB — Fictitious Case (VERITAXA DEMO)"
        : "CCB CONSIGNADO INSS FICTÍCIA — Caso Demonstrativo (VERITAXA DEMO)",
      modalityKey: "consignado_inss",
      contractDate: "2024-06",
      principalContracted: 30000.0,
      embeddedFees: 1800.0,
      installmentValue: 895.0,
      totalInstallments: 84,
      paidInstallments: 24,
      contractDeclaredMonthlyPct: 2.1,
      bacenRateMonthlyPct: 1.63,
    }, isEn);
    demoContractReport = report;

    const cascade = window.VeritaxaMath.calculateFeesCascadeImpact(
      report.embeddedFees,
      report.impliedMonthlyRateOnContractedPct,
      report.totalInstallments
    );

    $("demoConVerdictBanner").className = `verdict-banner ${report.abusivenessTier}`;
    $("demoConVerdictTitle").textContent = report.abusivenessLabel;
    $("demoConVerdictSub").textContent = isEn
      ? `True Effective IRR (on net cash released): ${fmtPct(report.impliedMonthlyRateOnNetPct)} /mo (${fmtPct(report.impliedAnnualRateOnNetPct)} /yr) vs. Official Central Bank SGS #25468 Average ${fmtPct(report.bacenMonthlyPct)} /mo`
      : `Taxa Efetiva Real (sobre líquido liberado): ${fmtPct(report.impliedMonthlyRateOnNetPct)} a.m. (${fmtPct(report.impliedAnnualRateOnNetPct)} a.a.) vs. Taxa Média Oficial BACEN SGS #25468 ${fmtPct(report.bacenMonthlyPct)} a.m.`;
    $("demoConVerdictRatio").textContent = `${report.bacenRatio.toFixed(2).replace(".", isEn ? "." : ",")}x`;

    $("demoConCascade").innerHTML = isEn
      ? `<strong>Bundled Credit Insurance Cascade Effect (STJ Theme 972):</strong> The <strong>${fmtMoney(cascade.embeddedFees)}</strong> financed into principal snowball into <strong>${fmtMoney(cascade.totalCascadeCost)}</strong> across 84 installments (<strong>${cascade.multiplier.toFixed(2)}x</strong> — including <strong>${fmtMoney(cascade.interestOnFees)}</strong> in pure compound interest on the illegal fee!).`
      : `<strong>Efeito Cascata de Seguro Prestamista (STJ Tema 972):</strong> Os <strong>${fmtMoney(cascade.embeddedFees)}</strong> financiados no principal viram <strong>${fmtMoney(cascade.totalCascadeCost)}</strong> ao final de 84 parcelas (<strong>${cascade.multiplier.toFixed(2).replace(".", ",")}x</strong> — sendo <strong>${fmtMoney(cascade.interestOnFees)}</strong> apenas de juros compostos sobre o seguro embutido!).`;

    const sp = report.scenarioBacenPrice;
    $("demoConKpiReal").textContent = `${fmtPct(report.impliedMonthlyRateOnNetPct)} ${isEn ? "/mo" : "a.m."}`;
    $("demoConKpiRealSub").textContent = `${fmtPct(report.impliedAnnualRateOnNetPct)} ${isEn ? "/yr" : "a.a."} (${isEn ? "net" : "líq."} ${fmtMoney(report.netPrincipalReleased)})`;
    $("demoConKpiBacen").textContent = `${fmtPct(report.bacenMonthlyPct)} ${isEn ? "/mo" : "a.m."}`;
    $("demoConKpiBacenSub").textContent = `SGS #25468 (${isEn ? "Jun/2024" : "Jun/2024"} • +${report.excessOverBacenPct.toFixed(1)}%)`;
    $("demoConKpiSavings").textContent = fmtMoney(sp.totalSavings);
    $("demoConKpiSavingsSub").textContent = `${isEn ? "New fair payment:" : "Nova parcela BACEN:"} ${fmtMoney(sp.firstInstallment)}/${isEn ? "mo" : "mês"}`;
    $("demoConKpiRefund").textContent = fmtMoney(sp.overchargePaidSimple);
    $("demoConKpiRefundSub").textContent = `${isEn ? "Double refund (2x):" : "Em dobro (art. 42 CDC):"} ${fmtMoney(sp.overchargePaidDouble)}`;

    if (window.VeritaxaGraph) {
      window.VeritaxaGraph.renderContractGraph("demoConGraphBox", report, cascade);
    }

    const scenarios = [report.scenarioBacenPrice, report.scenarioBacenSac, report.scenarioGaussBacen];
    $("demoConScenariosBody").innerHTML = scenarios.map((sc) =>
      `<tr><td><strong>${sc.name}</strong></td><td>${fmtMoney(sc.firstInstallment)}</td><td>${fmtMoney(sc.totalPaidContract)}</td><td>${fmtMoney(sc.totalRecalculated)}</td><td style="color:#0f766e;font-weight:800">${fmtMoney(sc.totalSavings)}</td><td style="font-weight:700">${fmtMoney(sc.overchargePaidSimple)}</td><td>${fmtMoney(sc.overchargePaidDouble)}</td></tr>`
    ).join("");

    renderBalanceChart(report);

    $("demoConScheduleBody").innerHTML = sp.schedule.slice(0, 12).map((r) =>
      `<tr><td>${r.n}</td><td>${fmtMoney(r.pmtOriginal)}</td><td>${fmtMoney(r.interestOriginal)}</td><td>${fmtMoney(r.balanceOriginal)}</td><td>${fmtMoney(r.pmtRecalc)}</td><td>${fmtMoney(r.interestRecalc)}</td><td>${fmtMoney(r.balanceRecalc)}</td><td style="color:#b91c1c;font-weight:700">${fmtMoney(r.monthlyOvercharge)}</td><td>${fmtMoney(r.cumulativeOvercharge)}</td></tr>`
    ).join("");

    const headerMark = isEn
      ? "=== [DEMONSTRATION SAMPLE — FICTITIOUS CONTRACT GENERATED BY VERITAXA PRO] ===\n\n"
      : "=== [AMOSTRA DEMONSTRATIVA — CONTRATO FICTÍCIO GERADO PELO VERITAXA PRO] ===\n\n";
    $("demoConPetition").value = headerMark + window.VeritaxaMath.buildPetitionAndQuesitos(
      report,
      { seguroPrestamista: 1800, tarifaAvaliacao: 0, registroContrato: 0, servicosTerceiros: 0, tacTecOutras: 0 },
      cascade,
      25468,
      isEn
    );
  }

  function renderSuperDemo() {
    if (!window.VeritaxaMath) return;
    const debts = isEn
      ? [
          { creditor: "Bank A (Payroll Loan)", modality: "Payroll", balance: 28000, currentPayment: 1120 },
          { creditor: "Bank B (Personal Loan)", modality: "Personal", balance: 16500, currentPayment: 980 },
          { creditor: "Card C (Installment/Revolving)", modality: "Credit Card", balance: 11200, currentPayment: 790 },
          { creditor: "Bank D (Overdraft)", modality: "Overdraft", balance: 6800, currentPayment: 460 },
        ]
      : [
          { creditor: "Banco A (Consignado)", modality: "Consignado", balance: 28000, currentPayment: 1120 },
          { creditor: "Banco B (Empréstimo Pessoal)", modality: "Pessoal", balance: 16500, currentPayment: 980 },
          { creditor: "Cartão C (Parcelado/Rotativo)", modality: "Cartão", balance: 11200, currentPayment: 790 },
          { creditor: "Banco D (Cheque Especial)", modality: "Cheque Esp.", balance: 6800, currentPayment: 460 },
        ];
    const plan = window.VeritaxaMath.simulateOverindebtednessPlan(4800, 3200, debts, 60, 3, 30);
    demoSuperPlan = plan;

    $("demoSupBannerTitle").textContent = isEn
      ? "Over-Indebtedness Established (Debt Service Compromises Essential Living Minimum)"
      : "Superendividamento Caracterizado (Comprometimento Excede o Mínimo Existencial)";
    $("demoSupBannerSub").textContent = isEn
      ? `Current installments consume ${fmtPct(plan.currentCommitmentPct)} of net income (${fmtMoney(plan.totalCurrentPayment)}/mo). The 60-month plan reduces total debt service to ${fmtMoney(plan.proposedMonthlyTotal)}/mo, preserving ${fmtMoney(plan.preservedIncome)}/mo.`
      : `Parcelas atuais consomem ${fmtPct(plan.currentCommitmentPct)} da renda (${fmtMoney(plan.totalCurrentPayment)}/mês). Plano art. 104-A CDC em 60 meses reduz para ${fmtMoney(plan.proposedMonthlyTotal)}/mês, preservando ${fmtMoney(plan.preservedIncome)}/mês.`;
    $("demoSupBannerRatio").textContent = fmtPct(plan.currentCommitmentPct, 1);

    $("demoSupTotal").textContent = fmtMoney(plan.totalDebt);
    $("demoSupNewPmt").textContent = `${fmtMoney(plan.proposedMonthlyTotal)}/${isEn ? "mo" : "mês"}`;
    $("demoSupRelief").textContent = `${fmtMoney(plan.monthlyRelief)}/${isEn ? "mo" : "mês"}`;
    $("demoSupPreserved").textContent = `${fmtMoney(plan.preservedIncome)}/${isEn ? "mo" : "mês"}`;

    if (window.VeritaxaGraph) {
      window.VeritaxaGraph.renderSuperGraph("demoSupGraphBox", plan);
    }

    $("demoSupAllocBody").innerHTML = plan.allocations.map((a) =>
      `<tr><td><strong>${a.creditor}</strong><br><span class="hint">${a.modality}</span></td><td>${fmtMoney(a.balance)}</td><td>${fmtMoney(a.currentPayment)}</td><td>${fmtPct(a.sharePct, 1)}</td><td style="color:#0f766e;font-weight:800">${fmtMoney(a.proposedMonthlyPayment)}</td><td>${fmtMoney(a.proposedTotalPayment)}</td><td style="color:#0f766e;font-weight:700">${fmtMoney(a.monthlyReduction)}</td></tr>`
    ).join("");
  }

  function switchDemoTab(tabId) {
    document.querySelectorAll(".demo-tab").forEach((b) => b.classList.toggle("active", b.dataset.demo === tabId));
    ["demoPanelImp", "demoPanelCon", "demoPanelSup"].forEach((id) => {
      const el = $(id);
      if (el) el.classList.toggle("hidden", id !== tabId);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderImpugnacaoDemo();
    renderContractDemo();
    renderSuperDemo();

    document.querySelectorAll(".demo-tab").forEach((btn) => {
      btn.addEventListener("click", () => switchDemoTab(btn.dataset.demo));
    });

    if ($("btnDemoDownloadImpXls")) {
      $("btnDemoDownloadImpXls").addEventListener("click", () => {
        if (demoImpReport) {
          triggerDownload(
            window.VeritaxaImpugnacao.buildImpugnacaoExcelXml(demoImpReport),
            "application/vnd.ms-excel;charset=utf-8",
            "VERITAXA_AMOSTRA_Impugnacao_Art525_CPC.xls"
          );
        }
      });
    }
    if ($("btnDemoDownloadConXls")) {
      $("btnDemoDownloadConXls").addEventListener("click", () => {
        if (demoContractReport) {
          triggerDownload(
            window.VeritaxaMath.buildExcelXmlWorkbook(demoContractReport, isEn),
            "application/vnd.ms-excel;charset=utf-8",
            "VERITAXA_AMOSTRA_Consignado_BACEN_25468.xls"
          );
        }
      });
    }
    if ($("btnDemoDownloadSupXls")) {
      $("btnDemoDownloadSupXls").addEventListener("click", () => {
        if (demoSuperPlan) {
          triggerDownload(
            window.VeritaxaMath.buildOverindebtednessExcelXml(demoSuperPlan),
            "application/vnd.ms-excel;charset=utf-8",
            "VERITAXA_AMOSTRA_Superendividamento_60m.xls"
          );
        }
      });
    }
  });
})();
