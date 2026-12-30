/**
 * VERITAXA — Motor Matemático-Pericial Client-Side (Paridade 100% com engine/finance.py)
 * Calcula TIR real, Price, SAC, Método de Gauss (MAJS), RMC/RCC, Lei de Benford e exporta Excel com fórmulas abertas.
 */
(function (global) {
  "use strict";

  function monthlyToAnnualPct(monthlyPct) {
    const r = monthlyPct / 100.0;
    return (Math.pow(1.0 + r, 12) - 1.0) * 100.0;
  }

  function pmtPrice(principal, monthlyRate, n) {
    if (n <= 0) throw new Error("Prazo deve ser > 0");
    if (monthlyRate <= 1e-12) return principal / n;
    const factor = Math.pow(1.0 + monthlyRate, n);
    return principal * (monthlyRate * factor) / (factor - 1.0);
  }

  function solveImpliedMonthlyRate(principal, installment, n) {
    if (principal <= 0 || installment <= 0 || n <= 0) return 0.0;
    if (installment * n <= principal * (1.0 + 1e-12)) return 0.0;
    const f = (r) => pmtPrice(principal, r, n) - installment;
    let lo = 1e-9;
    let hi = 1.0;
    while (f(hi) < 0 && hi < 10.0) hi *= 2.0;
    for (let i = 0; i < 120; i++) {
      const mid = 0.5 * (lo + hi);
      const val = f(mid);
      if (Math.abs(val) < 1e-10 || (hi - lo) < 1e-12) return mid;
      if (val < 0) lo = mid;
      else hi = mid;
    }
    return 0.5 * (lo + hi);
  }

  function buildPriceSchedule(principal, monthlyRate, n) {
    const pmt = pmtPrice(principal, monthlyRate, n);
    let bal = principal;
    const rows = [];
    for (let k = 1; k <= n; k++) {
      const interest = bal * monthlyRate;
      let amort = pmt - interest;
      let pmtK = pmt;
      if (k === n) {
        amort = bal;
        pmtK = amort + interest;
        bal = 0.0;
      } else {
        bal = Math.max(0.0, bal - amort);
      }
      rows.push([pmtK, interest, amort, bal]);
    }
    return rows;
  }

  function buildSacSchedule(principal, monthlyRate, n) {
    const amort = principal / n;
    let bal = principal;
    const rows = [];
    for (let k = 1; k <= n; k++) {
      const interest = bal * monthlyRate;
      let amortK = amort;
      if (k === n) {
        amortK = bal;
        bal = 0.0;
      } else {
        bal = Math.max(0.0, bal - amortK);
      }
      rows.push([amortK + interest, interest, amortK, bal]);
    }
    return rows;
  }

  function buildGaussSchedule(principal, monthlyRate, n) {
    if (monthlyRate <= 1e-12) return buildSacSchedule(principal, 0.0, n);
    const denom = n + monthlyRate * (n * (n - 1) / 2.0);
    const pmt = principal * (1.0 + monthlyRate * n) / denom;
    const totalInterest = Math.max(0.0, pmt * n - principal);
    const weightSum = n * (n + 1) / 2.0;

    let bal = principal;
    const rows = [];
    for (let k = 1; k <= n; k++) {
      const weight = n - k + 1;
      const interest = totalInterest * (weight / weightSum);
      let amort = pmt - interest;
      let pmtK = pmt;
      if (k === n) {
        amort = bal;
        pmtK = amort + interest;
        bal = 0.0;
      } else {
        bal = Math.max(0.0, bal - amort);
      }
      rows.push([pmtK, interest, amort, bal]);
    }
    return rows;
  }

  function r2(x) { return Math.round(x * 100) / 100; }
  function r4(x) { return Math.round(x * 10000) / 10000; }

  function compareScenario(name, system, origRows, recalcRows, monthlyRatePct, principalUsed, paidInstallments) {
    const n = origRows.length;
    const paidN = Math.min(Math.max(0, paidInstallments), n);
    const schedule = [];
    let cumOver = 0.0;
    let overPaid = 0.0;
    let totalOrig = 0.0;
    let totalRecalc = 0.0;

    for (let i = 0; i < n; i++) {
      const [pmtO, intO, amoO, balO] = origRows[i];
      const [pmtR, intR, amoR, balR] = recalcRows[i];
      const diff = pmtO - pmtR;
      cumOver += diff;
      totalOrig += pmtO;
      totalRecalc += pmtR;
      if (i < paidN) overPaid += diff;
      schedule.push({
        n: i + 1,
        pmtOriginal: r2(pmtO),
        interestOriginal: r2(intO),
        amortOriginal: r2(amoO),
        balanceOriginal: r2(balO),
        pmtRecalc: r2(pmtR),
        interestRecalc: r2(intR),
        amortRecalc: r2(amoR),
        balanceRecalc: r2(balR),
        monthlyOvercharge: r2(diff),
        cumulativeOvercharge: r2(cumOver),
      });
    }

    const remOrig = paidN > 0 ? origRows[paidN - 1][3] : (origRows[0][3] + origRows[0][2]);
    const remRecalc = paidN > 0 ? recalcRows[paidN - 1][3] : principalUsed;

    const overSimple = r2(Math.max(0.0, overPaid));
    return {
      name,
      system,
      monthlyRatePct: r4(monthlyRatePct),
      annualRatePct: r2(monthlyToAnnualPct(monthlyRatePct)),
      principalUsed: r2(principalUsed),
      firstInstallment: r2(recalcRows[0][0]),
      lastInstallment: r2(recalcRows[n - 1][0]),
      totalPaidContract: r2(totalOrig),
      totalRecalculated: r2(totalRecalc),
      totalSavings: r2(totalOrig - totalRecalc),
      overchargePaidSimple: overSimple,
      overchargePaidDouble: r2(overSimple * 2.0),
      remainingBalanceOriginal: r2(remOrig),
      remainingBalanceRecalc: r2(remRecalc),
      schedule,
    };
  }

  function runContractAudit(inp, isEn) {
    const netPrincipal = Math.max(1.0, inp.principalContracted - inp.embeddedFees);
    const n = inp.totalInstallments;
    const rateContracted = solveImpliedMonthlyRate(inp.principalContracted, inp.installmentValue, n);
    const rateNet = solveImpliedMonthlyRate(netPrincipal, inp.installmentValue, n);

    const rateContractedPct = rateContracted * 100.0;
    const rateNetPct = rateNet * 100.0;
    const rateNetAnnualPct = monthlyToAnnualPct(rateNetPct);
    const bacenM = inp.bacenRateMonthlyPct / 100.0;
    const bacenAnnualPct = monthlyToAnnualPct(inp.bacenRateMonthlyPct);
    const ratio = inp.bacenRateMonthlyPct > 0 ? (rateNetPct / inp.bacenRateMonthlyPct) : 1.0;
    const excessPct = (ratio - 1.0) * 100.0;

    let tier = "CONFORME";
    let label = isEn
      ? "Within Central Bank / Benchmark Market Range"
      : "Dentro da Faixa Média de Mercado BACEN";
    if (ratio >= 1.50) {
      tier = "INDICIO_FORTE";
      label = isEn
        ? "Strong Overcharge Red Flag (>= 50% above Benchmark Rate)"
        : "Indício Forte de Abusividade (>= 50% acima da Taxa Média BACEN)";
    } else if (ratio >= 1.25) {
      tier = "INDICIO_MODERADO";
      label = isEn
        ? "Moderate Overcharge Indicator (25%–50% above Benchmark)"
        : "Indício Moderado de Sobrepreço (25% a 50% acima da Média BACEN)";
    } else if (ratio > 1.05 || inp.embeddedFees > 0) {
      tier = "ATENCAO";
      label = isEn
        ? "Technical Alert (Above Benchmark or Embedded Hidden Fees)"
        : "Atenção Técnica (Acima da Média BACEN ou com Tarifas/Seguros Embutidos)";
    }

    const origRows = buildPriceSchedule(inp.principalContracted, rateContracted, n);
    const recalcRate = Math.min(rateNet, bacenM);
    const recalcRatePct = recalcRate * 100.0;

    const priceRows = buildPriceSchedule(netPrincipal, recalcRate, n);
    const sacRows = buildSacSchedule(netPrincipal, recalcRate, n);
    const gaussRows = buildGaussSchedule(netPrincipal, recalcRate, n);

    return {
      contractLabel: inp.contractLabel || (isEn ? "Bank Loan Audit" : "Contrato Bancário"),
      modalityKey: inp.modalityKey,
      contractDate: inp.contractDate,
      principalContracted: r2(inp.principalContracted),
      netPrincipalReleased: r2(netPrincipal),
      embeddedFees: r2(inp.embeddedFees),
      installmentValue: r2(inp.installmentValue),
      totalInstallments: n,
      paidInstallments: inp.paidInstallments,
      impliedMonthlyRateOnContractedPct: r4(rateContractedPct),
      impliedMonthlyRateOnNetPct: r4(rateNetPct),
      impliedAnnualRateOnNetPct: r2(rateNetAnnualPct),
      contractDeclaredMonthlyPct: inp.contractDeclaredMonthlyPct,
      rateDiscrepancyPp: inp.contractDeclaredMonthlyPct != null ? r4(rateNetPct - inp.contractDeclaredMonthlyPct) : null,
      bacenMonthlyPct: r4(inp.bacenRateMonthlyPct),
      bacenAnnualPct: r2(bacenAnnualPct),
      bacenRatio: r4(ratio),
      excessOverBacenPct: r2(excessPct),
      abusivenessTier: tier,
      abusivenessLabel: label,
      scenarioBacenPrice: compareScenario(
        isEn ? "Benchmark Rate — Fixed Payment (Price)" : "Taxa Média BACEN — Tabela Price",
        "price", origRows, priceRows, recalcRatePct, netPrincipal, inp.paidInstallments
      ),
      scenarioBacenSac: compareScenario(
        isEn ? "Benchmark Rate — Constant Principal (SAC)" : "Taxa Média BACEN — Sistema SAC",
        "sac", origRows, sacRows, recalcRatePct, netPrincipal, inp.paidInstallments
      ),
      scenarioGaussBacen: compareScenario(
        isEn ? "Simple Interest Linear Method (Gauss/MAJS)" : "Método de Gauss / MAJS (Juros Simples + BACEN)",
        "gauss", origRows, gaussRows, recalcRatePct, netPrincipal, inp.paidInstallments
      ),
    };
  }

  function simulateRmcRccConversion(amountWithdrawn, monthlyDeduction, monthsDeducted, bacenMonthlyPct, termMonths) {
    const n = termMonths || 84;
    const r = bacenMonthlyPct / 100.0;
    const fairPmt = pmtPrice(amountWithdrawn, r, n);
    const fairTotal = fairPmt * n;
    const totalDeducted = monthlyDeduction * monthsDeducted;
    const monthsDue = Math.min(monthsDeducted, n);
    const fairPaidSoFar = fairPmt * monthsDue;
    const excessSimple = Math.max(0.0, totalDeducted - fairPaidSoFar);

    const sched = buildPriceSchedule(amountWithdrawn, r, n);
    let remBal = amountWithdrawn;
    if (monthsDeducted >= n) remBal = 0.0;
    else if (monthsDeducted > 0) remBal = sched[monthsDeducted - 1][3];

    const exSimple = r2(excessSimple);
    return {
      amountWithdrawn: r2(amountWithdrawn),
      monthlyDeduction: r2(monthlyDeduction),
      monthsDeducted,
      totalDeductedSoFar: r2(totalDeducted),
      fairConsignadoPmt: r2(fairPmt),
      fairConsignadoTotal: r2(fairTotal),
      fairRemainingBalance: r2(remBal),
      excessPaidSimple: exSimple,
      excessPaidDouble: r2(exSimple * 2.0),
      netOverpaymentFullPayoff: r2(Math.max(0.0, totalDeducted - fairTotal)),
    };
  }

  function benfordFirstDigitAudit(amounts) {
    const digits = [];
    for (const raw of amounts) {
      const v = Math.abs(Number(raw));
      if (!isFinite(v) || v <= 0) continue;
      const d = parseInt(v.toExponential(8)[0], 10);
      if (d >= 1 && d <= 9) digits.push(d);
    }
    const n = digits.length;
    if (n === 0) return { n: 0, mad: 0, chiSquare: 0, conformity: "INSUFICIENTE", rows: [] };

    let madSum = 0;
    let chiSq = 0;
    const rows = [];
    for (let d = 1; d <= 9; d++) {
      const count = digits.filter((x) => x === d).length;
      const obs = count / n;
      const exp = Math.log10(1 + 1 / d);
      madSum += Math.abs(obs - exp);
      chiSq += Math.pow(obs * n - exp * n, 2) / (exp * n);
      rows.push({
        digit: d,
        count,
        observedPct: r2(obs * 100),
        expectedPct: r2(exp * 100),
        diffPp: r2((obs - exp) * 100),
      });
    }
    const mad = madSum / 9.0;
    let conformity = "NAO_CONFORME_ALERTA_FORENSE";
    if (n < 30) conformity = "AMOSTRA_PEQUENA";
    else if (mad <= 0.006) conformity = "CONFORMIDADE_ESTREITA";
    else if (mad <= 0.012) conformity = "CONFORMIDADE_ACEITAVEL";
    else if (mad <= 0.015) conformity = "CONFORMIDADE_MARGINAL";

    return { n, mad: Math.round(mad * 100000) / 100000, chiSquare: Math.round(chiSq * 1000) / 1000, conformity, rows };
  }

  function _xmlEsc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  /**
   * Gera planilha Excel nativa (.xls SpreadsheetML) com FÓRMULAS ABERTAS (=B-F, =SUM(...))
   * sem depender de servidor backend. Abre direto no Microsoft Excel e LibreOffice Calc.
   */
  function buildExcelXmlWorkbook(report, isEn) {
    const sc = report.scenarioBacenPrice;
    const sg = report.scenarioGaussBacen;
    const n = sc.schedule.length;
    const lastRow = 2 + n;
    const paidEnd = 2 + Math.min(report.paidInstallments, n);

    const cellStr = (v, style) => `<Cell${style ? ` ss:StyleID="${style}"` : ""}><Data ss:Type="String">${_xmlEsc(v)}</Data></Cell>`;
    const cellNum = (v, style, formula) =>
      `<Cell${style ? ` ss:StyleID="${style}"` : ""}${formula ? ` ss:Formula="${_xmlEsc(formula)}"` : ""}><Data ss:Type="Number">${Number(v || 0)}</Data></Cell>`;

    const summaryRows = [
      `<Row>${cellStr(isEn ? "VERITAXA — FORENSIC LOAN AUDIT SUMMARY" : "VERITAXA — MEMÓRIA DE CÁLCULO PERICIAL BANCÁRIA", "title")}</Row>`,
      `<Row>${cellStr(isEn ? "Parameter" : "Parâmetro", "hdr")}${cellStr(isEn ? "Audited Value" : "Valor Auditado", "hdr")}</Row>`,
      `<Row>${cellStr(isEn ? "Contract Label" : "Identificação do Contrato")}${cellStr(report.contractLabel)}</Row>`,
      `<Row>${cellStr(isEn ? "Origination Date" : "Data-Base Contratação")}${cellStr(report.contractDate)}</Row>`,
      `<Row>${cellStr(isEn ? "Contracted Principal" : "Valor Financiado em Contrato")}${cellNum(report.principalContracted, "money")}</Row>`,
      `<Row>${cellStr(isEn ? "Embedded / Undue Fees Removed" : "Tarifas/Seguros Expurgados")}${cellNum(report.embeddedFees, "money")}</Row>`,
      `<Row>${cellStr(isEn ? "Net Principal Released" : "Valor Líquido Liberado", "bold")}${cellNum(report.netPrincipalReleased, "moneyBold", "=R5C2-R6C2")}</Row>`,
      `<Row>${cellStr(isEn ? "Bank Monthly Installment" : "Parcela Cobrada pelo Banco")}${cellNum(report.installmentValue, "money")}</Row>`,
      `<Row>${cellStr(isEn ? "Effective Monthly Rate (IRR %)" : "Taxa Efetiva Real Praticada (% a.m.)", "bold")}${cellNum(report.impliedMonthlyRateOnNetPct, "pctBold")}</Row>`,
      `<Row>${cellStr(isEn ? "Benchmark Monthly Rate (%)" : "Taxa Média Oficial BACEN (% a.m.)", "bold")}${cellNum(report.bacenMonthlyPct, "pctBold")}</Row>`,
      `<Row>${cellStr(isEn ? "Ratio (Charged / Benchmark)" : "Relação Praticada / Média BACEN")}${cellNum(report.bacenRatio, "num", "=IF(R10C2>0,R9C2/R10C2,1)")}</Row>`,
      `<Row>${cellStr(isEn ? "Diagnosis" : "Diagnóstico Preliminar")}${cellStr(report.abusivenessLabel)}</Row>`,
      `<Row></Row>`,
      `<Row>${cellStr(isEn ? "Scenario" : "Cenário de Recálculo", "hdr")}${cellStr(isEn ? "New Installment" : "Nova Parcela", "hdr")}${cellStr(isEn ? "Contract Total" : "Total Banco", "hdr")}${cellStr(isEn ? "Recalculated Total" : "Total Recalculado", "hdr")}${cellStr(isEn ? "Total Savings" : "Economia Total", "hdr")}${cellStr(isEn ? "Paid Overcharge (1x)" : "Indébito Pago Simples", "hdr")}${cellStr(isEn ? "Double Refund (2x)" : "Indébito em Dobro (CDC)", "hdr")}</Row>`,
      `<Row>${cellStr(sc.name)}${cellNum(sc.firstInstallment, "money", "='Price_BACEN'!R3C6")}${cellNum(sc.totalPaidContract, "money", `=SUM('Price_BACEN'!R3C2:R${lastRow}C2)`)}${cellNum(sc.totalRecalculated, "money", `=SUM('Price_BACEN'!R3C6:R${lastRow}C6)`)}${cellNum(sc.totalSavings, "moneyBold", "=RC[-2]-RC[-1]")}${cellNum(sc.overchargePaidSimple, "moneyBold", report.paidInstallments > 0 ? `=MAX(0,SUM('Price_BACEN'!R3C10:R${paidEnd}C10))` : "=0")}${cellNum(sc.overchargePaidDouble, "money", "=RC[-1]*2")}</Row>`,
      `<Row>${cellStr(sg.name)}${cellNum(sg.firstInstallment, "money", "='Gauss_MAJS'!R3C6")}${cellNum(sg.totalPaidContract, "money", `=SUM('Gauss_MAJS'!R3C2:R${lastRow}C2)`)}${cellNum(sg.totalRecalculated, "money", `=SUM('Gauss_MAJS'!R3C6:R${lastRow}C6)`)}${cellNum(sg.totalSavings, "moneyBold", "=RC[-2]-RC[-1]")}${cellNum(sg.overchargePaidSimple, "moneyBold", report.paidInstallments > 0 ? `=MAX(0,SUM('Gauss_MAJS'!R3C10:R${paidEnd}C10))` : "=0")}${cellNum(sg.overchargePaidDouble, "money", "=RC[-1]*2")}</Row>`,
    ].join("\n");

    const buildSheetRows = (rows) => {
      const hdr = `<Row>${[
        "Nº", "Parcela Banco", "Juros Banco", "Amort. Banco", "Saldo Banco",
        "Parcela Recalc.", "Juros Recalc.", "Amort. Recalc.", "Saldo Recalc.",
        "Diferença Mês", "Diferença Acum."
      ].map((h) => cellStr(h, "hdr")).join("")}</Row>`;
      const body = rows.map((r, i) => {
        const cumFormula = i === 0 ? "=RC[-1]" : "=R[-1]C+RC[-1]";
        return `<Row>${cellNum(r.n)}${cellNum(r.pmtOriginal, "money")}${cellNum(r.interestOriginal, "money")}${cellNum(r.amortOriginal, "money")}${cellNum(r.balanceOriginal, "money")}${cellNum(r.pmtRecalc, "money")}${cellNum(r.interestRecalc, "money")}${cellNum(r.amortRecalc, "money")}${cellNum(r.balanceRecalc, "money")}${cellNum(r.monthlyOvercharge, "money", "=RC2-RC6")}${cellNum(r.cumulativeOvercharge, "money", cumFormula)}</Row>`;
      }).join("\n");
      const tot = `<Row>${cellStr("TOTAL", "bold")}${cellNum(0, "moneyBold", `=SUM(R3C2:R${lastRow}C2)`)}${cellNum(0, "moneyBold", `=SUM(R3C3:R${lastRow}C3)`)}${cellNum(0, "moneyBold", `=SUM(R3C4:R${lastRow}C4)`)}${cellStr("")}${cellNum(0, "moneyBold", `=SUM(R3C6:R${lastRow}C6)`)}${cellNum(0, "moneyBold", `=SUM(R3C7:R${lastRow}C7)`)}${cellNum(0, "moneyBold", `=SUM(R3C8:R${lastRow}C8)`)}${cellStr("")}${cellNum(0, "moneyBold", `=SUM(R3C10:R${lastRow}C10)`)}${cellStr("")}</Row>`;
      return `<Row>${cellStr("VERITAXA — Evolução Parcela a Parcela (Fórmulas Abertas)", "title")}</Row>\n${hdr}\n${body}\n${tot}`;
    };

    return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="title"><Font ss:Bold="1" ss:Size="13" ss:Color="#FFFFFF"/><Interior ss:Color="#0B1D2E" ss:Pattern="Solid"/></Style>
  <Style ss:ID="hdr"><Font ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#14304A" ss:Pattern="Solid"/></Style>
  <Style ss:ID="bold"><Font ss:Bold="1"/></Style>
  <Style ss:ID="money"><NumberFormat ss:Format="#,##0.00"/></Style>
  <Style ss:ID="moneyBold"><Font ss:Bold="1"/><NumberFormat ss:Format="#,##0.00"/></Style>
  <Style ss:ID="pctBold"><Font ss:Bold="1"/><NumberFormat ss:Format="0.00"/></Style>
  <Style ss:ID="num"><NumberFormat ss:Format="0.00"/></Style>
 </Styles>
 <Worksheet ss:Name="Resumo_Pericial"><Table>${summaryRows}</Table></Worksheet>
 <Worksheet ss:Name="Price_BACEN"><Table>${buildSheetRows(sc.schedule)}</Table></Worksheet>
 <Worksheet ss:Name="Gauss_MAJS"><Table>${buildSheetRows(sg.schedule)}</Table></Worksheet>
</Workbook>`;
  }

  function calculateFeesCascadeImpact(embeddedFees, impliedMonthlyRatePct, totalInstallments) {
    if (!embeddedFees || embeddedFees <= 0 || !totalInstallments || totalInstallments <= 0) {
      return { embeddedFees: 0, monthlyFeeInstallment: 0, totalCascadeCost: 0, interestOnFees: 0, multiplier: 1 };
    }
    const r = Math.max(0, impliedMonthlyRatePct) / 100.0;
    const pmtFee = pmtPrice(embeddedFees, r, totalInstallments);
    const totalCost = pmtFee * totalInstallments;
    const interestOnly = Math.max(0, totalCost - embeddedFees);
    return {
      embeddedFees: r2(embeddedFees),
      monthlyFeeInstallment: r2(pmtFee),
      totalCascadeCost: r2(totalCost),
      interestOnFees: r2(interestOnly),
      multiplier: r2(totalCost / embeddedFees),
    };
  }

  function simulateOverindebtednessPlan(netIncome, essentialExpenses, debts, planMonths, graceMonths, maxCommitmentPct) {
    const months = Math.max(1, Math.min(60, parseInt(planMonths, 10) || 60));
    const grace = Math.max(0, Math.min(6, parseInt(graceMonths, 10) || 0));
    const maxPct = Math.max(5, Math.min(70, parseFloat(maxCommitmentPct) || 35));
    const cleanDebts = (debts || [])
      .map((d) => ({
        creditor: String(d.creditor || "Credor").trim(),
        modality: String(d.modality || "Crédito").trim(),
        balance: r2(Math.max(0, parseFloat(d.balance) || 0)),
        currentPayment: r2(Math.max(0, parseFloat(d.currentPayment) || 0)),
      }))
      .filter((d) => d.balance > 0 || d.currentPayment > 0);

    const totalDebt = r2(cleanDebts.reduce((s, x) => s + x.balance, 0));
    const totalCurrentPmt = r2(cleanDebts.reduce((s, x) => s + x.currentPayment, 0));
    const currentCommitmentPct = netIncome > 0 ? r2((totalCurrentPmt / netIncome) * 100) : 0;

    const surplus = Math.max(0, netIncome - Math.max(0, essentialExpenses));
    const capByPct = netIncome * (maxPct / 100.0);
    const availableCapacity = r2(Math.min(surplus, capByPct));

    const fullPayoffMonthly = totalDebt > 0 ? totalDebt / months : 0;
    const proposedMonthlyTotal = r2(Math.min(availableCapacity, fullPayoffMonthly));
    const totalPlanPayment = r2(proposedMonthlyTotal * months);
    const impliedHaircutAmount = r2(Math.max(0, totalDebt - totalPlanPayment));
    const impliedHaircutPct = totalDebt > 0 ? r2((impliedHaircutAmount / totalDebt) * 100) : 0;
    const preservedIncome = r2(netIncome - proposedMonthlyTotal);
    const monthlyRelief = r2(Math.max(0, totalCurrentPmt - proposedMonthlyTotal));
    const monthlyDeficitCurrent = r2(Math.max(0, essentialExpenses + totalCurrentPmt - netIncome));

    const allocations = cleanDebts.map((item) => {
      const share = totalDebt > 0 ? item.balance / totalDebt : 1 / Math.max(1, cleanDebts.length);
      const newPmt = r2(proposedMonthlyTotal * share);
      return {
        creditor: item.creditor,
        modality: item.modality,
        balance: item.balance,
        currentPayment: item.currentPayment,
        sharePct: r2(share * 100),
        proposedMonthlyPayment: newPmt,
        proposedTotalPayment: r2(newPmt * months),
        monthlyReduction: r2(item.currentPayment - newPmt),
      };
    });

    const isOverindebted = totalCurrentPmt > surplus || currentCommitmentPct > maxPct;
    return {
      netMonthlyIncome: r2(netIncome),
      essentialExpenses: r2(essentialExpenses),
      surplusAfterEssentials: r2(surplus),
      availableMonthlyCapacity: availableCapacity,
      totalDebt,
      totalCurrentPayment: totalCurrentPmt,
      currentCommitmentPct,
      monthlyDeficitCurrent,
      planMonths: months,
      graceMonths: grace,
      proposedMonthlyTotal,
      proposedCommitmentPct: netIncome > 0 ? r2((proposedMonthlyTotal / netIncome) * 100) : 0,
      totalPlanPayment,
      impliedHaircutAmount,
      impliedHaircutPct,
      preservedIncome,
      monthlyRelief,
      isOverindebted,
      allocations,
    };
  }

  function buildPetitionAndQuesitos(report, feesDetail, cascade, bacenCode, isEn) {
    const fM = (v) =>
      new Intl.NumberFormat(isEn ? "en-US" : "pt-BR", {
        style: "currency",
        currency: isEn ? "USD" : "BRL",
      }).format(v || 0);
    const fP = (v) => `${Number(v || 0).toFixed(2).replace(".", isEn ? "." : ",")}%`;
    const sp = report.scenarioBacenPrice;
    const sg = report.scenarioGaussBacen;

    if (isEn) {
      const feeBlock = report.embeddedFees > 0
        ? `Additionally, embedded ancillary fees/insurance totaling ${fM(report.embeddedFees)} reduced net cash proceeds to ${fM(report.netPrincipalReleased)}. Compounded over ${report.totalInstallments} months, these fees inflate total borrower outlay by ${fM(cascade.totalCascadeCost)} (${cascade.multiplier}x, including ${fM(cascade.interestOnFees)} in interest charged exclusively on fees).`
        : "No embedded ancillary fees were separated from the stated principal.";

      const quesitos = [
        `1. Confirm the true effective Internal Rate of Return (monthly and annualized APR) implied by ${report.totalInstallments} monthly payments of ${fM(report.installmentValue)} over net cash released of ${fM(report.netPrincipalReleased)}.`,
        `2. Compare the effective rate (${fP(report.impliedMonthlyRateOnNetPct)}/mo; ${fP(report.impliedAnnualRateOnNetPct)}/yr) against the official Central Bank / market benchmark rate of ${fP(report.bacenMonthlyPct)}/mo (ratio: ${report.bacenRatio.toFixed(2)}x).`,
        `3. Quantify the monthly and cumulative overcharge under benchmark-rate amortization (estimated total savings: ${fM(sp.totalSavings)}; paid overcharge across ${report.paidInstallments} installments: ${fM(sp.overchargePaidSimple)}).`,
        report.embeddedFees > 0
          ? `4. Disclose whether embedded fees/insurance of ${fM(report.embeddedFees)} were optional, itemized with free borrower choice, and isolate their compounded cost (${fM(cascade.totalCascadeCost)}).`
          : `4. Verify whether any undisclosed origination charges or financed insurance premiums were included in the financed principal.`,
        `5. Contrast compound amortization (Price) against simple linear interest (Gauss/MAJS — total savings estimate: ${fM(sg.totalSavings)}).`,
      ].join("\n");

      return `EXECUTIVE FORENSIC LOAN AUDIT MEMO — ${report.contractLabel}
Origination Date: ${report.contractDate} | Benchmark Reference: Series #${bacenCode}

I. TECHNICAL FINDINGS
Under deterministic IRR verification, the contract charges an effective monthly rate of ${fP(report.impliedMonthlyRateOnNetPct)} (${fP(report.impliedAnnualRateOnNetPct)} annualized) on net proceeds of ${fM(report.netPrincipalReleased)}, compared to the benchmark rate of ${fP(report.bacenMonthlyPct)}/mo (${report.bacenRatio.toFixed(2)}x benchmark; ${report.excessOverBacenPct >= 0 ? "+" : ""}${report.excessOverBacenPct.toFixed(1)}%).
${feeBlock}

II. RECALCULATION SUMMARY
- Benchmark Rate (Fixed Price): New payment ${fM(sp.firstInstallment)}/mo | Total Savings: ${fM(sp.totalSavings)} | Paid Overcharge (1x): ${fM(sp.overchargePaidSimple)}
- Simple Interest (Gauss/MAJS): New payment ${fM(sg.firstInstallment)}/mo | Total Savings: ${fM(sg.totalSavings)} | Paid Overcharge (1x): ${fM(sg.overchargePaidSimple)}

III. RECOMMENDED EXPERT DISCOVERY QUESTIONS
${quesitos}`;
    }

    const activeFees = [];
    if (feesDetail.seguroPrestamista > 0) activeFees.push(`Seguro Prestamista (${fM(feesDetail.seguroPrestamista)} — Tema 972/STJ)`);
    if (feesDetail.tarifaAvaliacao > 0) activeFees.push(`Tarifa de Avaliação de Bem (${fM(feesDetail.tarifaAvaliacao)} — Tema 958/STJ)`);
    if (feesDetail.registroContrato > 0) activeFees.push(`Registro de Contrato (${fM(feesDetail.registroContrato)} — Tema 958/STJ)`);
    if (feesDetail.servicosTerceiros > 0) activeFees.push(`Serviços de Terceiros (${fM(feesDetail.servicosTerceiros)} — Tema 958/STJ)`);
    if (feesDetail.tacTecOutras > 0) activeFees.push(`TAC/TEC/Cadastro/Outros (${fM(feesDetail.tacTecOutras)} — Tema 618/STJ)`);

    const feeParagraph = report.embeddedFees > 0
      ? `\n2. EXPURGO DE ENCARGOS EMBUTIDOS E EFEITO CASCATA: Foram identificados encargos/tarifas financiados no principal totalizando ${fM(report.embeddedFees)} (${activeFees.join("; ") || "encargos embutidos"}), reduzindo o valor líquido efetivamente liberado para ${fM(report.netPrincipalReleased)}. Pelo efeito cascata dos juros compostos ao longo de ${report.totalInstallments} meses, tais encargos oneram o contrato em ${fM(cascade.totalCascadeCost)} (${cascade.multiplier.toFixed(2).replace(".", ",")}x o valor original — sendo ${fM(cascade.interestOnFees)} apenas de juros incidentes sobre encargos indevidos).`
      : "";

    const discParagraph = report.rateDiscrepancyPp != null && Math.abs(report.rateDiscrepancyPp) >= 0.05
      ? `\n3. DIVERGÊNCIA ENTRE TAXA PACTUADA E TAXA EFETIVA PRATICADA: Embora o instrumento informe taxa nominal de ${fP(report.contractDeclaredMonthlyPct)} a.m., a apuração pela Taxa Interna de Retorno (TIR) evidencia cobrança efetiva real de ${fP(report.impliedMonthlyRateOnNetPct)} a.m. (diferença oculta de ${report.rateDiscrepancyPp > 0 ? "+" : ""}${report.rateDiscrepancyPp.toFixed(2).replace(".", ",")} p.p./mês).`
      : "";

    const quesitos = [
      `1. Queira o(a) Sr.(a) Perito(a) informar qual a Taxa Interna de Retorno (TIR) mensal e anual efetivamente praticada pela instituição financeira sobre o valor líquido liberado ao contratante (${fM(report.netPrincipalReleased)}), considerando ${report.totalInstallments} parcelas de ${fM(report.installmentValue)}.`,
      `2. Queira informar qual a Taxa Média de Mercado oficial divulgada pelo Banco Central do Brasil (Série SGS nº ${bacenCode}) para a mesma modalidade na data-base da contratação (${report.contractDate}), e em que percentual a taxa efetiva do contrato excede referida média oficial (apuração preliminar: ${fP(report.impliedMonthlyRateOnNetPct)} a.m. vs. ${fP(report.bacenMonthlyPct)} a.m. — razão de ${report.bacenRatio.toFixed(2).replace(".", ",")}x).`,
      report.rateDiscrepancyPp != null && Math.abs(report.rateDiscrepancyPp) >= 0.05
        ? `3. Há divergência entre a taxa de juros expressamente declarada no contrato (${fP(report.contractDeclaredMonthlyPct)} a.m.) e a taxa efetivamente cobrada no fluxo das prestações (${fP(report.impliedMonthlyRateOnNetPct)} a.m.)? Em caso positivo, qual o impacto financeiro dessa divergência?`
        : `3. Queira esclarecer se o contrato prevê de forma expressa e clara a capitalização composta de juros (taxa anual superior ao duodécuplo da mensal) e se há cobrança de juros sobre juros na evolução do saldo devedor.`,
      report.embeddedFees > 0
        ? `4. Queira discriminar os valores embutidos no valor financiado a título de ${activeFees.join(", ") || "tarifas e seguros"} (total de ${fM(report.embeddedFees)}), demonstrando o efeito cascata de juros incidentes sobre tais rubricas (estimativa: ${fM(cascade.totalCascadeCost)}) e recalculando o saldo após seu expurgo.`
        : `4. Queira verificar nos extratos de evolução e na CCB se houve financiamento de seguro prestamista, tarifas de cadastro, avaliação de bem, registro de contrato ou serviços de terceiros sem comprovação de efetiva prestação.`,
      `5. Aplicando-se a Taxa Média Oficial do BACEN (${fP(report.bacenMonthlyPct)} a.m. — Série SGS ${bacenCode}) sobre o valor líquido liberado na Tabela Price, qual o valor correto da parcela mensal (estimativa: ${fM(sp.firstInstallment)}), a redução total do contrato (estimativa: ${fM(sp.totalSavings)}) e o saldo devedor atualizado?`,
      `6. Alternativamente, afastando-se a capitalização composta pelo Método de Gauss / MAJS (juros simples lineares) à Taxa Média do BACEN, qual a parcela mensal apurada (estimativa: ${fM(sg.firstInstallment)}) e a diferença total frente ao cobrado pelo banco (estimativa: ${fM(sg.totalSavings)})?`,
      `7. Considerando as ${report.paidInstallments} parcelas já adimplidas até a data-base, qual o montante pago a maior pelo contratante em forma simples (estimativa Price BACEN: ${fM(sp.overchargePaidSimple)}) e em dobro (art. 42, parágrafo único, do CDC — estimativa: ${fM(sp.overchargePaidDouble)})?`,
      `8. Queira apresentar planilha demonstrativa mês a mês (fórmulas abertas) comparando o contrato original com os cenários recalculados, bem como prestar demais esclarecimentos técnicos relevantes ao deslinde da lide.`,
    ];

    return `MEMÓRIA TÉCNICO-FINANCEIRA PRELIMINAR (SUBSÍDIO PARA PETIÇÃO INICIAL)
Referência: ${report.contractLabel} | Contratação: ${report.contractDate} | Base Oficial: BACEN SGS nº ${bacenCode}

I. SÍNTESE DOS CÁLCULOS E DIAGNÓSTICO DE ABUSIVIDADE
1. CONFRONTO COM A TAXA MÉDIA DO BANCO CENTRAL (STJ — REsp 1.061.530/RS, Tema 27): Da análise matemático-financeira do contrato (principal nominal de ${fM(report.principalContracted)}, em ${report.totalInstallments} parcelas mensais de ${fM(report.installmentValue)}), apura-se taxa efetiva real de ${fP(report.impliedMonthlyRateOnNetPct)} ao mês (${fP(report.impliedAnnualRateOnNetPct)} ao ano) sobre o valor líquido liberado (${fM(report.netPrincipalReleased)}). Na mesma data-base (${report.contractDate}), a Taxa Média de Mercado oficial divulgada pelo Banco Central do Brasil (Série SGS ${bacenCode}) era de ${fP(report.bacenMonthlyPct)} ao mês (${fP(report.bacenAnnualPct)} ao ano), configurando cobrança equivalente a ${report.bacenRatio.toFixed(2).replace(".", ",")}x a média de mercado (${report.excessOverBacenPct >= 0 ? "+" : ""}${report.excessOverBacenPct.toFixed(1).replace(".", ",")}% de excesso — classificação preliminar: ${report.abusivenessLabel}).${feeParagraph}${discParagraph}

II. QUADRO-RESUMO DOS CENÁRIOS REVISIONAIS
• Cenário 1 — Taxa Média Oficial BACEN (Tabela Price): Nova parcela de ${fM(sp.firstInstallment)}/mês | Total recalculado de ${fM(sp.totalRecalculated)} vs. ${fM(sp.totalPaidContract)} cobrados | Economia total no contrato: ${fM(sp.totalSavings)} | Indébito nas ${report.paidInstallments} parcelas pagas: ${fM(sp.overchargePaidSimple)} (simples) ou ${fM(sp.overchargePaidDouble)} (em dobro, art. 42 CDC).
• Cenário 2 — Método de Gauss / MAJS (Juros Simples + BACEN): Nova parcela de ${fM(sg.firstInstallment)}/mês | Total recalculado de ${fM(sg.totalRecalculated)} | Economia total: ${fM(sg.totalSavings)} | Indébito pago: ${fM(sg.overchargePaidSimple)} (simples) ou ${fM(sg.overchargePaidDouble)} (em dobro).

III. SUGESTÃO DE QUESITOS PERICIAIS TÉCNICOS (SOB MEDIDA PARA ESTE CONTRATO)
${quesitos.join("\n")}

[Nota: Minuta gerada automaticamente por software matemático (VERITAXA) com base em dados públicos do SGS/BACEN, para revisão, adaptação e subscrição exclusiva pelo(a) advogado(a) constituído(a).]`;
  }

  function buildOverindebtednessExcelXml(plan) {
    const cellStr = (v, style) => `<Cell${style ? ` ss:StyleID="${style}"` : ""}><Data ss:Type="String">${_xmlEsc(v)}</Data></Cell>`;
    const cellNum = (v, style, formula) =>
      `<Cell${style ? ` ss:StyleID="${style}"` : ""}${formula ? ` ss:Formula="${_xmlEsc(formula)}"` : ""}><Data ss:Type="Number">${Number(v || 0)}</Data></Cell>`;

    const n = plan.allocations.length;
    const startR = 11;
    const endR = startR + n - 1;

    const headRows = [
      `<Row>${cellStr("VERITAXA — PLANO DE PAGAMENTO DE SUPERENDIVIDAMENTO (LEI 14.181/2021 — ART. 104-A CDC)", "title")}</Row>`,
      `<Row>${cellStr("Parâmetro Financeiro Familiar", "hdr")}${cellStr("Valor (R$ / %)", "hdr")}</Row>`,
      `<Row>${cellStr("Renda Líquida Mensal")}${cellNum(plan.netMonthlyIncome, "money")}</Row>`,
      `<Row>${cellStr("Despesas Essenciais / Mínimo Existencial")}${cellNum(plan.essentialExpenses, "money")}</Row>`,
      `<Row>${cellStr("Capacidade Mensal Destinada ao Plano", "bold")}${cellNum(plan.proposedMonthlyTotal, "moneyBold")}</Row>`,
      `<Row>${cellStr("Prazo do Plano (meses — máx. 60)")}${cellNum(plan.planMonths)}</Row>`,
      `<Row>${cellStr("Carência Inicial Proposta (meses — máx. 6 / 180 dias)")}${cellNum(plan.graceMonths)}</Row>`,
      `<Row>${cellStr("Renda Preservada p/ Subsistência", "bold")}${cellNum(plan.preservedIncome, "moneyBold", "=R3C2-R5C2")}</Row>`,
      `<Row></Row>`,
      `<Row>${["Credor / Banco", "Modalidade", "Saldo Dívida (R$)", "Parcela Atual (R$)", "Rateio (%)", "Nova Parcela Plano (R$)", "Total 60m Credor (R$)", "Alívio Mensal (R$)"].map((h) => cellStr(h, "hdr")).join("")}</Row>`,
    ];

    const bodyRows = plan.allocations.map((a) =>
      `<Row>${cellStr(a.creditor)}${cellStr(a.modality)}${cellNum(a.balance, "money")}${cellNum(a.currentPayment, "money")}${cellNum(a.sharePct, "num", `=IF(R${endR + 1}C3>0,(RC3/R${endR + 1}C3)*100,0)`)}${cellNum(a.proposedMonthlyPayment, "moneyBold", "=R5C2*(RC5/100)")}${cellNum(a.proposedTotalPayment, "money", "=RC6*R6C2")}${cellNum(a.monthlyReduction, "money", "=RC4-RC6")}</Row>`
    );

    const totRow = `<Row>${cellStr("TOTAL CONSOLIDADO", "bold")}${cellStr("")}${cellNum(plan.totalDebt, "moneyBold", `=SUM(R${startR}C3:R${endR}C3)`)}${cellNum(plan.totalCurrentPayment, "moneyBold", `=SUM(R${startR}C4:R${endR}C4)`)}${cellNum(100, "num", `=SUM(R${startR}C5:R${endR}C5)`)}${cellNum(plan.proposedMonthlyTotal, "moneyBold", `=SUM(R${startR}C6:R${endR}C6)`)}${cellNum(plan.totalPlanPayment, "moneyBold", `=SUM(R${startR}C7:R${endR}C7)`)}${cellNum(plan.monthlyRelief, "moneyBold", `=SUM(R${startR}C8:R${endR}C8)`)}</Row>`;

    return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="title"><Font ss:Bold="1" ss:Size="12" ss:Color="#FFFFFF"/><Interior ss:Color="#0B1D2E" ss:Pattern="Solid"/></Style>
  <Style ss:ID="hdr"><Font ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#14304A" ss:Pattern="Solid"/></Style>
  <Style ss:ID="bold"><Font ss:Bold="1"/></Style>
  <Style ss:ID="money"><NumberFormat ss:Format="#,##0.00"/></Style>
  <Style ss:ID="moneyBold"><Font ss:Bold="1"/><NumberFormat ss:Format="#,##0.00"/></Style>
  <Style ss:ID="num"><NumberFormat ss:Format="0.00"/></Style>
 </Styles>
 <Worksheet ss:Name="Plano_Superendividamento"><Table>${headRows.join("\n")}\n${bodyRows.join("\n")}\n${totRow}</Table></Worksheet>
</Workbook>`;
  }

  global.VeritaxaMath = {
    monthlyToAnnualPct,
    pmtPrice,
    solveImpliedMonthlyRate,
    buildPriceSchedule,
    buildSacSchedule,
    buildGaussSchedule,
    runContractAudit,
    simulateRmcRccConversion,
    benfordFirstDigitAudit,
    calculateFeesCascadeImpact,
    simulateOverindebtednessPlan,
    buildPetitionAndQuesitos,
    buildExcelXmlWorkbook,
    buildOverindebtednessExcelXml,
  };
})(window);
