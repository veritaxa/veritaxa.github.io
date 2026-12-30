/**
 * VERITAXA v3.0 — Motor de Revisão Bancária & Superendividamento em Lote (Assinatura Recorrente B2B)
 * Permite auditar múltiplos contratos de uma vez (Multi-PDF CCBs, CSV/colagem ou carteira editável),
 * consultando a Taxa Média Oficial do BACEN (SGS) para cada contrato, ranqueando abusividades,
 * gerando Petição Inicial Completa Integrada ao Lote + Planilha Excel Consolidada + envio em 1 clique ao Plano 60m.
 */
(function (global) {
  "use strict";

  function r2(x) { return Math.round((Number(x) || 0) * 100) / 100; }
  function fmtBrl(v) { return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0); }
  function fmtPct(v) { return `${Number(v || 0).toFixed(2).replace(".", ",")}%`; }

  const SAMPLE_BATCH_CONTRACTS = [
    { label: "Banco A — Consignado INSS #01", modalityKey: "consignado_inss", contractDate: "2024-06", principal: 32450, fees: 2650, installment: 968.40, totalInstallments: 84, paidInstallments: 24 },
    { label: "Banco B — Consignado INSS #02", modalityKey: "consignado_inss", contractDate: "2023-11", principal: 18500, fees: 1200, installment: 590.00, totalInstallments: 84, paidInstallments: 30 },
    { label: "Financeira C — Veículo CDC", modalityKey: "veiculos_pf", contractDate: "2024-03", principal: 55000, fees: 3400, installment: 2210.00, totalInstallments: 48, paidInstallments: 18 },
    { label: "Banco D — Empréstimo Pessoal", modalityKey: "pessoal_nao_consignado", contractDate: "2024-08", principal: 14000, fees: 950, installment: 1295.00, totalInstallments: 24, paidInstallments: 10 },
    { label: "Cartão E — Parcelado Rotativo", modalityKey: "cartao_parcelado_pf", contractDate: "2024-09", principal: 9800, fees: 450, installment: 1180.00, totalInstallments: 18, paidInstallments: 8 },
  ];

  function parseCsvBatchText(rawCsv) {
    const lines = String(rawCsv || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const items = [];
    for (const line of lines) {
      if (/^contrato|^identifica|^label/i.test(line)) continue;
      const parts = line.split(/[;\t,]/).map((p) => p.trim());
      if (parts.length < 5) continue;
      const toNum = (s) => parseFloat(String(s || "0").replace(/[R\$\s]/g, "").replace(/\.(?=\d{3}(?:,|$))/g, "").replace(",", ".")) || 0;
      const principal = toNum(parts[3]);
      const installment = toNum(parts[5]);
      const totalN = parseInt(parts[6] || "60", 10) || 60;
      if (principal <= 0 || installment <= 0) continue;
      items.push({
        label: parts[0] || `Contrato ${items.length + 1}`,
        modalityKey: global.VeritaxaBacen.SERIES_CATALOG[parts[1]] ? parts[1] : "consignado_inss",
        contractDate: /^\d{4}-\d{2}$/.test(parts[2] || "") ? parts[2] : "2024-06",
        principal,
        fees: toNum(parts[4]),
        installment,
        totalInstallments: totalN,
        paidInstallments: parseInt(parts[7] || "12", 10) || 0,
      });
    }
    return items;
  }

  async function runBatchAudit(contracts, assetBase, isEn) {
    const audited = [];
    for (const c of contracts) {
      if (!c || !(c.principal > 0) || !(c.installment > 0)) continue;
      const bacen = await global.VeritaxaBacen.fetchLiveBacenRate(
        c.modalityKey || "consignado_inss",
        c.contractDate || "2024-06",
        assetBase || "assets/"
      );
      const report = global.VeritaxaMath.runContractAudit({
        contractLabel: c.label || (isEn ? "Batch Contract" : "Contrato em Lote"),
        modalityKey: c.modalityKey || "consignado_inss",
        contractDate: c.contractDate || "2024-06",
        principalContracted: Number(c.principal),
        embeddedFees: Number(c.fees || 0),
        installmentValue: Number(c.installment),
        totalInstallments: parseInt(c.totalInstallments, 10) || 60,
        paidInstallments: parseInt(c.paidInstallments, 10) || 0,
        contractDeclaredMonthlyPct: null,
        bacenRateMonthlyPct: bacen.rate,
      }, Boolean(isEn));
      const cascade = global.VeritaxaMath.calculateFeesCascadeImpact(
        report.embeddedFees,
        report.impliedMonthlyRateOnContractedPct,
        report.totalInstallments
      );
      audited.push({
        ...c,
        bacenCode: bacen.code,
        bacenRefMonth: bacen.refMonth,
        report,
        cascade,
      });
    }

    const severityRank = { INDICIO_FORTE: 3, INDICIO_MODERADO: 2, ATENCAO: 1, CONFORME: 0 };
    audited.sort((a, b) => (severityRank[b.report.abusivenessTier] - severityRank[a.report.abusivenessTier]) || (b.report.scenarioBacenPrice.totalSavings - a.report.scenarioBacenPrice.totalSavings));

    const totals = audited.reduce((acc, it) => {
      const sp = it.report.scenarioBacenPrice;
      const sg = it.report.scenarioGaussBacen;
      acc.count += 1;
      acc.totalPrincipal += it.report.principalContracted;
      acc.totalFees += it.report.embeddedFees;
      acc.totalCascade += it.cascade.totalCascadeCost;
      acc.totalCurrentMonthly += it.report.installmentValue;
      acc.totalFairMonthly += sp.firstInstallment;
      acc.totalSavingsPrice += sp.totalSavings;
      acc.totalSavingsGauss += sg.totalSavings;
      acc.totalOverchargeSimple += sp.overchargePaidSimple;
      acc.totalOverchargeDouble += sp.overchargePaidDouble;
      acc.totalRemainingFair += sp.remainingBalanceRecalc;
      if (it.report.abusivenessTier === "INDICIO_FORTE" || it.report.abusivenessTier === "INDICIO_MODERADO") acc.abusiveCount += 1;
      return acc;
    }, {
      count: 0, abusiveCount: 0, totalPrincipal: 0, totalFees: 0, totalCascade: 0,
      totalCurrentMonthly: 0, totalFairMonthly: 0, totalSavingsPrice: 0, totalSavingsGauss: 0,
      totalOverchargeSimple: 0, totalOverchargeDouble: 0, totalRemainingFair: 0,
    });

    Object.keys(totals).forEach((k) => { if (k !== "count" && k !== "abusiveCount") totals[k] = r2(totals[k]); });
    totals.monthlyReliefImmediate = r2(Math.max(0, totals.totalCurrentMonthly - totals.totalFairMonthly));

    return { items: audited, totals };
  }

  function buildIntegratedBatchPetition(batchRes, isEn) {
    const t = batchRes.totals;
    if (isEn) {
      const rowsEn = batchRes.items.map((it, idx) => {
        const r = it.report;
        const sp = r.scenarioBacenPrice;
        return `${idx + 1}. ${r.contractLabel} (Date: ${r.contractDate} | BCB SGS #${it.bacenCode})\n` +
          `   • Principal: ${fmtBrl(r.principalContracted)} (Bundled Fees: ${fmtBrl(r.embeddedFees)} -> Cascade: ${fmtBrl(it.cascade.totalCascadeCost)})\n` +
          `   • Effective IRR: ${Number(r.impliedMonthlyRateOnNetPct).toFixed(2)}%/mo vs. BCB Avg ${Number(r.bacenMonthlyPct).toFixed(2)}%/mo (${r.bacenRatio.toFixed(2)}x — ${r.abusivenessLabel})\n` +
          `   • Recalculated Payment: drops from ${fmtBrl(r.installmentValue)} to ${fmtBrl(sp.firstInstallment)} | Savings: ${fmtBrl(sp.totalSavings)} | Paid Overcharge: ${fmtBrl(sp.overchargePaidSimple)} (1x) / ${fmtBrl(sp.overchargePaidDouble)} (2x).`;
      }).join("\n\n");
      return `INTEGRATED BATCH COMPLAINT — MULTI-CONTRACT BANKING REVISION & OVER-INDEBTEDNESS RESTRUCTURING

I. EXECUTIVE SUMMARY OF BATCH AUDIT (${t.count} CONTRACTS AUDITED)
${t.count} active banking contracts were audited by VERITAXA against official Central Bank series (BCB/SGS), detecting abusive pricing indicators in ${t.abusiveCount} loan(s):
• Total Contracted Principal: ${fmtBrl(t.totalPrincipal)} (Bundled Fees: ${fmtBrl(t.totalFees)} compounding to ${fmtBrl(t.totalCascade)})
• Combined Monthly Payments: ${fmtBrl(t.totalCurrentMonthly)}/mo -> Recalculated at BCB Avg: ${fmtBrl(t.totalFairMonthly)}/mo (Immediate Monthly Relief: ${fmtBrl(t.monthlyReliefImmediate)}/mo)
• Portfolio-Wide Savings (Price): ${fmtBrl(t.totalSavingsPrice)} | Gauss Simple Interest Scenario: ${fmtBrl(t.totalSavingsGauss)}
• Already-Paid Restitution: ${fmtBrl(t.totalOverchargeSimple)} (1x) or ${fmtBrl(t.totalOverchargeDouble)} (2x statutory refund).

II. CONTRACT-BY-CONTRACT TECHNICAL BREAKDOWN
${rowsEn}

III. REQUESTS
1. Preliminary injunction capping ongoing installments at the recalculated Central Bank fair value (${fmtBrl(t.totalFairMonthly)}/mo);
2. Final judgment revising all ${t.count} contracts to official market rates, removing bundled fee cascade (${fmtBrl(t.totalCascade)}), and awarding refund/offset of ${fmtBrl(t.totalOverchargeDouble)} (2x) or ${fmtBrl(t.totalOverchargeSimple)} (1x);
3. Full open-formula Excel audit workbook attached for verification.

[Note: Automated integrated legal draft generated by VERITAXA software for review and filing exclusively by licensed counsel.]`;
    }
    const rowsTxt = batchRes.items.map((it, idx) => {
      const r = it.report;
      const sp = r.scenarioBacenPrice;
      return `${idx + 1}. ${r.contractLabel} (Data-Base: ${r.contractDate} | BACEN SGS #${it.bacenCode})\n` +
        `   • Principal: ${fmtBrl(r.principalContracted)} (Tarifas/Seguros: ${fmtBrl(r.embeddedFees)} -> Cascata: ${fmtBrl(it.cascade.totalCascadeCost)})\n` +
        `   • Taxa Efetiva Real (TIR): ${fmtPct(r.impliedMonthlyRateOnNetPct)} a.m. vs. Média BACEN ${fmtPct(r.bacenMonthlyPct)} a.m. (${r.bacenRatio.toFixed(2).replace(".", ",")}x — ${r.abusivenessLabel})\n` +
        `   • Recálculo Price BACEN: Parcela cai de ${fmtBrl(r.installmentValue)} para ${fmtBrl(sp.firstInstallment)} | Economia Total: ${fmtBrl(sp.totalSavings)} | Indébito Pago: ${fmtBrl(sp.overchargePaidSimple)} (1x) / ${fmtBrl(sp.overchargePaidDouble)} (2x CDC).`;
    }).join("\n\n");

    return `PETIÇÃO INICIAL INTEGRADA — AÇÃO REVISIONAL DE CONTRATOS BANCÁRIOS EM LOTE CUMULADA COM REPETIÇÃO DE INDÉBITO E REPACTUAÇÃO (LEI Nº 14.181/2021)

I. RESUMO EXECUTIVO DA AUDITORIA EM LOTE (${t.count} CONTRATOS AUDITADOS)
Foram submetidos à perícia matemático-financeira automatizada (VERITAXA) ${t.count} contratos bancários ativos da parte autora, verificando-se indícios objetivos de abusividade em ${t.abusiveCount} operação(ões) frente às séries oficiais do Banco Central do Brasil (API SGS):
• Volume Total Contratado: ${fmtBrl(t.totalPrincipal)} (sendo ${fmtBrl(t.totalFees)} em tarifas/seguros embutidos, cujo efeito cascata atinge ${fmtBrl(t.totalCascade)})
• Soma Atual das Parcelas Mensais: ${fmtBrl(t.totalCurrentMonthly)}/mês -> Parcelas Recalculadas à Média BACEN: ${fmtBrl(t.totalFairMonthly)}/mês (alívio mensal imediato de ${fmtBrl(t.monthlyReliefImmediate)}/mês)
• Economia Global no Lote (Price BACEN): ${fmtBrl(t.totalSavingsPrice)} | Cenário Gauss/MAJS (Juros Simples): ${fmtBrl(t.totalSavingsGauss)}
• Restituição do Indébito Já Pago: ${fmtBrl(t.totalOverchargeSimple)} (simples) ou ${fmtBrl(t.totalOverchargeDouble)} (em dobro — art. 42, parágrafo único, CDC).

II. INDIVIDUALIZAÇÃO TÉCNICA DE CADA CONTRATO AUDITADO
${rowsTxt}

III. FUNDAMENTAÇÃO JURÍDICA CONSOLIDADA
1. Abusividade dos Juros Remuneratórios (STJ — REsp 1.061.530/RS, Tema 27): demonstrado o descompasso significativo entre a TIR efetiva sobre o valor líquido liberado e a Taxa Média Oficial divulgada pelo BACEN para a mesma modalidade e época da contratação.
2. Expurgo de Seguro Prestamista e Tarifas Acessórias (STJ — Temas 972, 958 e 618): nulidade da venda casada e da cobrança de tarifas sem comprovação de serviço, com decote integral do efeito cascata dos juros compostos (${fmtBrl(t.totalCascade)}).
3. Repetição de Indébito em Dobro (Art. 42, parágrafo único, CDC; EAREsp 676.608/RS — STJ) e Preservação do Mínimo Existencial (Lei nº 14.181/2021 — art. 104-A do CDC), caso cumulada com plano de pagamento em até 60 meses.

IV. PEDIDOS PRINCIPAIS & TUTELA DE URGÊNCIA
1. Concessão de tutela de urgência (art. 300 CPC) para limitação das parcelas vincendas aos valores incontroversos recalculados à Taxa Média do BACEN (${fmtBrl(t.totalFairMonthly)}/mês) e abstenção de negativação;
2. No mérito, revisão dos ${t.count} contratos listados com aplicação da Taxa Média Oficial do BACEN (ou subsidiariamente Método de Gauss/MAJS), expurgo das tarifas/seguros embutidos e restituição/compensação do indébito de ${fmtBrl(t.totalOverchargeDouble)} (dobro) ou ${fmtBrl(t.totalOverchargeSimple)} (simples);
3. Produção de prova pericial contábil-financeira caso impugnada a planilha consolidada em lote com fórmulas abertas anexa.

[Nota: Minuta integrada gerada automaticamente pelo software VERITAXA para revisão, qualificação das partes e protocolo exclusivo pelo(a) advogado(a).]`;
  }

  function _esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function buildBatchExcelXml(batchRes) {
    const cs = (v, st) => `<Cell${st ? ` ss:StyleID="${st}"` : ""}><Data ss:Type="String">${_esc(v)}</Data></Cell>`;
    const cn = (v, st, f) => `<Cell${st ? ` ss:StyleID="${st}"` : ""}${f ? ` ss:Formula="${_esc(f)}"` : ""}><Data ss:Type="Number">${Number(v || 0)}</Data></Cell>`;
    const startR = 3;
    const endR = startR + Math.max(0, batchRes.items.length - 1);

    const hdr = `<Row>${["Contrato", "Data", "SGS", "Principal", "Tarifas", "Cascata STJ", "TIR Real %", "BACEN %", "Razão", "Parc. Banco", "Parc. BACEN", "Economia Price", "Economia Gauss", "Indébito 1x", "Indébito 2x"].map((h) => cs(h, "hdr")).join("")}</Row>`;
    const body = batchRes.items.map((it) => {
      const r = it.report;
      const sp = r.scenarioBacenPrice;
      const sg = r.scenarioGaussBacen;
      return `<Row>${cs(r.contractLabel)}${cs(r.contractDate)}${cn(it.bacenCode)}${cn(r.principalContracted, "money")}${cn(r.embeddedFees, "money")}${cn(it.cascade.totalCascadeCost, "money")}${cn(r.impliedMonthlyRateOnNetPct, "num")}${cn(r.bacenMonthlyPct, "num")}${cn(r.bacenRatio, "num", "=IF(RC8>0,RC7/RC8,1)")}${cn(r.installmentValue, "money")}${cn(sp.firstInstallment, "money")}${cn(sp.totalSavings, "moneyBold")}${cn(sg.totalSavings, "money")}${cn(sp.overchargePaidSimple, "money")}${cn(sp.overchargePaidDouble, "moneyBold", "=RC14*2")}</Row>`;
    }).join("\n");

    const tot = batchRes.items.length > 0
      ? `<Row>${cs("TOTAL DO LOTE", "bold")}${cs("")}${cs("")}${cn(0, "moneyBold", `=SUM(R${startR}C4:R${endR}C4)`)}${cn(0, "moneyBold", `=SUM(R${startR}C5:R${endR}C5)`)}${cn(0, "moneyBold", `=SUM(R${startR}C6:R${endR}C6)`)}${cs("")}${cs("")}${cs("")}${cn(0, "moneyBold", `=SUM(R${startR}C10:R${endR}C10)`)}${cn(0, "moneyBold", `=SUM(R${startR}C11:R${endR}C11)`)}${cn(0, "moneyBold", `=SUM(R${startR}C12:R${endR}C12)`)}${cn(0, "moneyBold", `=SUM(R${startR}C13:R${endR}C13)`)}${cn(0, "moneyBold", `=SUM(R${startR}C14:R${endR}C14)`)}${cn(0, "moneyBold", `=SUM(R${startR}C15:R${endR}C15)`)}</Row>`
      : "";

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
 <Worksheet ss:Name="Revisao_em_Lote"><Table><Row>${cs("VERITAXA — CONSOLIDAÇÃO DE REVISÃO BANCÁRIA EM LOTE (FÓRMULAS ABERTAS)", "title")}</Row>\n${hdr}\n${body}\n${tot}</Table></Worksheet>
</Workbook>`;
  }

  global.VeritaxaBatch = {
    SAMPLE_BATCH_CONTRACTS,
    parseCsvBatchText,
    runBatchAudit,
    buildIntegratedBatchPetition,
    buildBatchExcelXml,
  };
})(window);
