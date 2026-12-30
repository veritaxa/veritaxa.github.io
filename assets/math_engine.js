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
    buildExcelXmlWorkbook,
  };
})(window);
