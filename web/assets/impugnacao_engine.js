/**
 * VERITAXA v3.0 — Motor de Impugnação Automática de Cálculos & Excesso de Execução (Art. 525 CPC)
 * Produto Carro-Chefe (Ticket Premium):
 * - Lê localmente PDF/Texto da Sentença e do Laudo/Cálculo Contrários (100% LGPD);
 * - Apura deterministicamente o Excesso de Execução (R$ e %) e cada divergência técnica;
 * - Exporta Planilha Excel com Fórmulas Abertas de Excesso de Execução;
 * - Redige tópicos jurídicos completos (Híbrido: Gemini via Cloudflare Worker + Fallback Determinístico).
 */
(function (global) {
  "use strict";

  function r2(x) { return Math.round((Number(x) || 0) * 100) / 100; }

  function fmtBrl(v) {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0);
  }

  function parseLegalDocText(rawText, role) {
    const text = String(rawText || "").replace(/\s+/g, " ");
    const low = text.toLowerCase();
    const out = { matched: [] };

    const moneyRe = "(?:R\\$)?\\s*([\\d\\.]+,[\\d]{2})";
    const parseMoney = (s) => {
      if (!s) return null;
      const v = parseFloat(String(s).replace(/\./g, "").replace(",", "."));
      return isFinite(v) && v > 0 ? v : null;
    };

    const rateM = text.match(/(?:taxa(?:\s+m[ée]dia)?(?:\s+de\s+juros)?|juros(?:\s+remunerat[óo]rios|\s+morat[óo]rios)?|limitad[ao]\s+a)[^\d]{0,35}(\d{1,2}[.,]\d{1,4})\s*%/i);
    if (rateM) {
      out.rateMonthlyPct = parseFloat(rateM[1].replace(",", "."));
      out.matched.push(`Taxa: ${out.rateMonthlyPct}% a.m.`);
    }

    const monthsM = text.match(/(?:prazo|em|per[íi]odo\s+de)[^\d]{0,20}(\d{1,3})\s*(?:parcelas|meses|presta[çc][õo]es)/i);
    if (monthsM) {
      const m = parseInt(monthsM[1], 10);
      if (m >= 1 && m <= 600) { out.months = m; out.matched.push(`Prazo: ${m} meses`); }
    }

    const capSimple = /juros\s+simples|m[ée]todo\s+de\s+gauss|afast[ao]\w*\s+a?\s*capitaliza[çc][ãa]o|vedad[ao]\s+o?\s*anatocismo/.test(low);
    const capComp = /juros\s+compostos|tabela\s+price|capitaliza[çc][ãa]o\s+(?:mensal|composta|di[áa]ria)|anatocismo/.test(low);
    if (capSimple && !capComp) { out.capitalization = "simples"; out.matched.push("Juros Simples / Gauss"); }
    else if (capComp) { out.capitalization = "composta"; out.matched.push("Capitalização Composta"); }

    if (/ipca-?e|ipca/.test(low)) { out.indexName = "IPCA-E"; out.matched.push("Índice: IPCA-E"); }
    else if (/inpc/.test(low)) { out.indexName = "INPC"; out.matched.push("Índice: INPC"); }
    else if (/igp-?m/.test(low)) { out.indexName = "IGP-M"; out.matched.push("Índice: IGP-M"); }
    else if (/selic/.test(low)) { out.indexName = "SELIC"; out.matched.push("Índice: SELIC"); }
    else if (/\btr\b|taxa\s+referencial/.test(low)) { out.indexName = "TR"; out.matched.push("Índice: TR"); }

    if (/a\s+partir\s+da\s+cita[çc][ãa]o|desde\s+a\s+cita[çc][ãa]o/.test(low)) { out.moraStart = "citacao"; out.matched.push("Mora: Citação"); }
    else if (/evento\s+danoso|inadimplemento|vencimento|contrata[çc][ãa]o/.test(low)) { out.moraStart = "contrato"; out.matched.push("Mora: Contrato/Inadimp."); }

    const principalRe = new RegExp(`(?:valor\\s+(?:principal|financiado|l[íi]quido|da\\s+condena[çc][ãa]o|do\\s+d[ée]bito\\s+original))[^\\d]{0,35}${moneyRe}`, "i");
    const pm = text.match(principalRe);
    if (pm) { out.principal = parseMoney(pm[1]); if (out.principal) out.matched.push(`Principal: ${fmtBrl(out.principal)}`); }

    if (role === "calc") {
      const totalRe = new RegExp(`(?:total\\s+(?:devido|cobrado|exequendo|apurado|atualizado)|valor\\s+(?:total\\s+)?da\\s+execu[çc][ãa]o)[^\\d]{0,35}${moneyRe}`, "i");
      const tm = text.match(totalRe);
      if (tm) { out.claimedTotal = parseMoney(tm[1]); if (out.claimedTotal) out.matched.push(`Total Cobrado: ${fmtBrl(out.claimedTotal)}`); }

      const feeRe = new RegExp(`(?:seguro\\s+prestamista|tarifas?\\s+mantidas?|tarifa\\s+de\\s+avalia[çc][ãa]o|TAC)[^\\d]{0,30}${moneyRe}`, "i");
      const fm = text.match(feeRe);
      if (fm) { out.undueFeesKept = parseMoney(fm[1]); if (out.undueFeesKept) out.matched.push(`Tarifas Mantidas: ${fmtBrl(out.undueFeesKept)}`); }

      const cumRe = new RegExp(`(?:comiss[ãa]o\\s+de\\s+perman[êe]ncia|encargos\\s+cumulados|multa\\s+morat[óo]ria)[^\\d]{0,30}${moneyRe}`, "i");
      const cm = text.match(cumRe);
      if (cm) { out.illegalCumulation = parseMoney(cm[1]); if (out.illegalCumulation) out.matched.push(`Cumulação Súm. 472: ${fmtBrl(out.illegalCumulation)}`); }
    }

    return out;
  }

  function computeTotalObligation(principal, monthlyPct, months, cap) {
    const r = Math.max(0, Number(monthlyPct) || 0) / 100.0;
    if (r <= 1e-12) return principal;
    const rows = cap === "simples"
      ? global.VeritaxaMath.buildGaussSchedule(principal, r, months)
      : global.VeritaxaMath.buildPriceSchedule(principal, r, months);
    return rows.reduce((s, row) => s + row[0], 0);
  }

  function runImpugnacaoAudit(inp) {
    const principal = Math.max(1, Number(inp.principalBase) || 0);
    const months = Math.max(1, Math.min(600, parseInt(inp.monthsPeriod, 10) || 48));
    const sentRate = Math.max(0, Number(inp.sentenceRatePct) || 0);
    const claimRate = Math.max(0, Number(inp.claimedRatePct) || 0);
    const sentCap = inp.sentenceCap === "composta" ? "composta" : "simples";
    const claimCap = inp.claimedCap === "simples" ? "simples" : "composta";
    const sentIdx = String(inp.sentenceIndex || "IPCA-E").trim();
    const claimIdx = String(inp.claimedIndex || "IGP-M").trim();
    const sentMora = String(inp.sentenceMoraStart || "citacao");
    const claimMora = String(inp.claimedMoraStart || "contrato");
    const idxDivPct = Math.max(0, Number(inp.indexDivergencePct) || 0);
    const undueFees = Math.max(0, Number(inp.undueFeesKept) || 0);
    const cumAmt = Math.max(0, Number(inp.illegalCumulation) || 0);
    const explicitTotal = inp.claimedTotalExplicit != null && Number(inp.claimedTotalExplicit) > 0
      ? Number(inp.claimedTotalExplicit) : null;

    const fairBase = computeTotalObligation(principal, sentRate, months, sentCap);
    const divergences = [];

    let capImpact = 0;
    if (sentCap === "simples" && claimCap === "composta") {
      const compAtSent = computeTotalObligation(principal, sentRate, months, "composta");
      capImpact = Math.max(0, compAtSent - fairBase);
      if (capImpact > 1) {
        divergences.push({
          code: "ANATOCISMO_NAO_AUTORIZADO",
          title: "Capitalização Composta (Anatocismo) Não Autorizada pela Sentença",
          legalBasis: "Art. 502 e art. 525, § 1º, V, CPC; Súmula 121/STF",
          sentenceRule: "Juros simples lineares (Método de Gauss / sem juros sobre juros)",
          claimedPractice: "Capitalização composta (Tabela Price / juros sobre juros)",
          impactAmount: r2(capImpact),
          severity: "CRITICA",
          laymanExplanation: "A sentença proibiu juros sobre juros, mas a planilha contrária aplicou juros compostos — gerando cobrança extra em bola de neve.",
        });
      }
    }

    let rateImpact = 0;
    if (claimRate > sentRate + 0.0001) {
      const withClaimRate = computeTotalObligation(principal, claimRate, months, claimCap);
      const baseSameCap = computeTotalObligation(principal, sentRate, months, claimCap);
      rateImpact = Math.max(0, withClaimRate - baseSameCap);
      if (rateImpact > 1) {
        divergences.push({
          code: "TAXA_ACIMA_SENTENCA",
          title: "Ofensa à Coisa Julgada — Taxa de Juros Acima do Comando Judicial",
          legalBasis: "Art. 502, art. 509, § 4º e art. 525, § 1º, V, CPC; STJ Tema 27",
          sentenceRule: `Taxa fixada em ${sentRate.toFixed(2).replace(".", ",")}% a.m.`,
          claimedPractice: `Taxa aplicada de ${claimRate.toFixed(2).replace(".", ",")}% a.m.`,
          impactAmount: r2(rateImpact),
          severity: "CRITICA",
          laymanExplanation: `O juiz limitou os juros a ${sentRate.toFixed(2).replace(".", ",")}% ao mês, mas o cálculo contrário cobrou ${claimRate.toFixed(2).replace(".", ",")}% ao mês.`,
        });
      }
    }

    let feesCascade = 0;
    if (undueFees > 0) {
      const rClaim = claimRate / 100.0;
      feesCascade = global.VeritaxaMath.pmtPrice(undueFees, rClaim, months) * months;
      divergences.push({
        code: "TARIFAS_EXPURGADAS_MANTIDAS",
        title: "Manutenção de Tarifas/Seguros Já Expurgados + Efeito Cascata",
        legalBasis: "Temas 972, 958 e 618/STJ; art. 525, § 1º, V, CPC",
        sentenceRule: "Exclusão integral de seguro prestamista e tarifas ilegais do principal",
        claimedPractice: `${fmtBrl(undueFees)} mantidos no saldo (viram ${fmtBrl(feesCascade)} com juros)`,
        impactAmount: r2(feesCascade),
        severity: "ALTA",
        laymanExplanation: `Tarifas e seguros que a sentença mandou retirar (${fmtBrl(undueFees)}) continuaram na conta e cresceram com juros até ${fmtBrl(feesCascade)}.`,
      });
    }

    if (cumAmt > 0) {
      divergences.push({
        code: "CUMULACAO_SUMULA_472",
        title: "Cumulação Ilícita de Encargos Moratórios / Comissão de Permanência",
        legalBasis: "Súmulas 30, 294, 296 e 472 do STJ",
        sentenceRule: "Proibição de acumular comissão de permanência com juros/multa/correção",
        claimedPractice: `Encargos cumulados irregularmente de ${fmtBrl(cumAmt)}`,
        impactAmount: r2(cumAmt),
        severity: "ALTA",
        laymanExplanation: "O banco somou encargos proibidos ao mesmo tempo (comissão de permanência + juros + multa), violando súmula consolidada do STJ.",
      });
    }

    let indexImpact = 0;
    if (idxDivPct > 0 || sentIdx.toUpperCase() !== claimIdx.toUpperCase() || sentMora !== claimMora) {
      const pct = idxDivPct > 0 ? idxDivPct : 4.5;
      indexImpact = principal * (pct / 100.0);
      divergences.push({
        code: "INDICE_CORRECAO_DIVERGENTE",
        title: "Divergência de Índice de Correção Monetária / Termo Inicial de Mora",
        legalBasis: "Art. 509, § 4º, CPC; Lei 14.905/2024; Súmula 54/STJ",
        sentenceRule: `Índice ${sentIdx} | Início mora: ${sentMora}`,
        claimedPractice: `Índice ${claimIdx} | Início mora: ${claimMora} (+${pct.toFixed(2).replace(".", ",")}%)`,
        impactAmount: r2(indexImpact),
        severity: "MEDIA",
        laymanExplanation: `Foi usado um índice de inflação mais caro (${claimIdx}) ou data de início anterior à definida na sentença (${sentIdx}).`,
      });
    }

    const computedClaimed = fairBase + capImpact + rateImpact + feesCascade + cumAmt + indexImpact;
    const claimedTotal = explicitTotal != null ? explicitTotal : computedClaimed;

    const residual = claimedTotal - computedClaimed;
    if (explicitTotal != null && residual > 5) {
      divergences.push({
        code: "ERRO_ARITMETICO_RESIDUAL",
        title: "Diferença Aritmética / Lançamento sem Lastro no Título Judicial",
        legalBasis: "Art. 525, § 1º, V e § 4º, CPC",
        sentenceRule: "Fidelidade aritmética absoluta aos parâmetros da sentença",
        claimedPractice: `Diferença adicional de ${fmtBrl(residual)} sem amparo no comando judicial`,
        impactAmount: r2(residual),
        severity: "ALTA",
        laymanExplanation: `Além dos erros acima, sobra uma diferença extra de ${fmtBrl(residual)} na conta contrária sem explicação na sentença.`,
      });
    }

    const excessAmt = Math.max(0, claimedTotal - fairBase);
    const excessPct = fairBase > 0 ? (excessAmt / fairBase) * 100.0 : 0;

    return {
      processRef: inp.processRef || "Cumprimento de Sentença / Impugnação ao Laudo",
      principalBase: r2(principal),
      monthsPeriod: months,
      sentenceRatePct: sentRate,
      claimedRatePct: claimRate,
      sentenceCap: sentCap,
      claimedCap: claimCap,
      sentenceIndex: sentIdx,
      claimedIndex: claimIdx,
      fairValueDue: r2(fairBase),
      claimedValueTotal: r2(claimedTotal),
      excessExecutionAmount: r2(excessAmt),
      excessExecutionPct: r2(excessPct),
      hasExcess: excessAmt > 1,
      divergences,
    };
  }

  function buildDeterministicImpugnacaoText(rep, isEn) {
    if (isEn) {
      const topicsEn = rep.divergences.map((d, idx) =>
        `2.${idx + 1}. ${d.title.toUpperCase()} — Audited Excess: ${fmtBrl(d.impactAmount)} (${d.severity})\n` +
        `• Judgment Mandate: ${d.sentenceRule}\n` +
        `• Irregularity in Challenged Calculation: ${d.claimedPractice}\n` +
        `• Legal Basis: ${d.legalBasis}\n` +
        `• Technical Summary: Departing from this ruling breaches res judicata and inflates the claim by ${fmtBrl(d.impactAmount)}, requiring full reduction.`
      ).join("\n\n");
      const linesEn = rep.divergences.map((d, i) => `  ${i + 1}. ${d.title}: ${fmtBrl(d.impactAmount)}`).join("\n");
      return `CHALLENGE TO JUDGMENT ENFORCEMENT CALCULATION / FORENSIC REPORT REBUTTAL (ART. 525, § 1, V & § 4 CPC)
Case Reference: ${rep.processRef}

I. SUMMARY OF EXCESS EXECUTION
The opposing calculation claims a total of ${fmtBrl(rep.claimedValueTotal)}. Strictly applying the court judgment parameters (base principal ${fmtBrl(rep.principalBase)} over ${rep.monthsPeriod} months, rate ${rep.sentenceRatePct.toFixed(2)}%/mo, ${rep.sentenceCap === "simples" ? "simple interest" : "compound interest"} and ${rep.sentenceIndex} indexing), the true undisputed amount due is ${fmtBrl(rep.fairValueDue)}.
Therefore, an unequivocal EXCESS EXECUTION of ${fmtBrl(rep.excessExecutionAmount)} (+${rep.excessExecutionPct.toFixed(2)}% above the court mandate) is established.

II. DETECTED TECHNICAL-MATHEMATICAL DIVERGENCES
${topicsEn || "No material divergence detected under the provided parameters."}

III. CONSOLIDATED OVERCHARGE SUMMARY
• Claimed / Challenged Total: ${fmtBrl(rep.claimedValueTotal)}
• Undisputed Amount (Per Court Judgment): ${fmtBrl(rep.fairValueDue)}
• TOTAL EXCESS EXECUTION TO DEDUCT: ${fmtBrl(rep.excessExecutionAmount)} (+${rep.excessExecutionPct.toFixed(2)}%)
Breakdown by Item:
${linesEn || "  (No excess)"}

IV. REQUESTS & SUPPLEMENTAL EXPERT QUESTIONS
1. Uphold this Challenge, declaring excess execution of ${fmtBrl(rep.excessExecutionAmount)} and confirming the undisputed amount of ${fmtBrl(rep.fairValueDue)} per the attached open-formula Excel workbook;
2. Subsidiarily, order the Court Expert / Accounting Office to address each of the ${rep.divergences.length} divergences itemized above in strict compliance with res judicata;
3. Award attorney fees over the economic benefit achieved by striking the overcharge.

[Note: Automated technical-legal draft generated by VERITAXA software from deterministic math for review and filing exclusively by licensed counsel.]`;
    }
    const topics = rep.divergences.map((d, idx) =>
      `2.${idx + 1}. ${d.title.toUpperCase()} — Excesso Apurado: ${fmtBrl(d.impactAmount)} (${d.severity})\n` +
      `• Comando da Sentença: ${d.sentenceRule}\n` +
      `• Irregularidade no Cálculo/Laudo Impugnado: ${d.claimedPractice}\n` +
      `• Fundamento Jurídico: ${d.legalBasis}\n` +
      `• Síntese Técnica: A inobservância desse critério viola frontalmente a coisa julgada material (art. 502 do CPC) e infla artificialmente o débito em ${fmtBrl(d.impactAmount)}, impondo-se seu integral decote.`
    ).join("\n\n");

    const tableLines = rep.divergences.map(
      (d, i) => `  ${i + 1}. ${d.title}: ${fmtBrl(d.impactAmount)}`
    ).join("\n");

    return `IMPUGNAÇÃO AO CUMPRIMENTO DE SENTENÇA / MANIFESTAÇÃO SOBRE LAUDO PERICIAL (ART. 525, § 1º, V E § 4º; ART. 477, § 1º DO CPC)
Referência Processual: ${rep.processRef}

I. SÍNTESE DO EXCESSO DE EXECUÇÃO (CUMPRIMENTO DO ART. 525, § 4º DO CPC)
A parte exequente / o cálculo impugnado apresenta pretensão total de ${fmtBrl(rep.claimedValueTotal)}. Contudo, aplicada com rigor a metodologia fixada no título judicial (principal base de ${fmtBrl(rep.principalBase)} em ${rep.monthsPeriod} meses, taxa de ${rep.sentenceRatePct.toFixed(2).replace(".", ",")}% a.m., regime ${rep.sentenceCap === "simples" ? "de juros simples" : "composto"} e correção pelo ${rep.sentenceIndex}), o valor efetivamente devido (valor incontroverso) corresponde a ${fmtBrl(rep.fairValueDue)}.
Apura-se, portanto, EXCESSO DE EXECUÇÃO inequívoco de ${fmtBrl(rep.excessExecutionAmount)}, equivalente a +${rep.excessExecutionPct.toFixed(2).replace(".", ",")}% acima do comando judicial transitado em julgado.

II. DAS DIVERGÊNCIAS TÉCNICO-MATEMÁTICAS DETECTADAS
${topics || "Nenhuma divergência material relevante foi apontada nos parâmetros informados."}

III. QUADRO DEMONSTRATIVO CONSOLIDADO DO EXCESSO
• Valor Cobrado / Laudo Impugnado: ${fmtBrl(rep.claimedValueTotal)}
• Valor Correto (Fiel à Sentença — Incontroverso): ${fmtBrl(rep.fairValueDue)}
• EXCESSO DE EXECUÇÃO TOTAL A DECOTAR: ${fmtBrl(rep.excessExecutionAmount)} (+${rep.excessExecutionPct.toFixed(2).replace(".", ",")}%)
Detalhamento das Rubricas Impugnadas:
${tableLines || "  (Sem excesso)"}

IV. REQUERIMENTOS E QUESITOS SUPLEMENTARES
1. Seja acolhida a presente Impugnação (art. 525, § 1º, V, CPC), declarando-se o excesso de execução no importe de ${fmtBrl(rep.excessExecutionAmount)} e homologando-se o valor correto de ${fmtBrl(rep.fairValueDue)} conforme memória de cálculo com fórmulas abertas anexa;
2. Subsidiariamente, seja intimado o Sr. Perito / Contadoria Judicial (art. 477, § 2º, CPC) para esclarecer expressamente cada uma das ${rep.divergences.length} divergências apontadas no item II e retificar o cálculo em estrita observância à coisa julgada;
3. Condenação da parte impugnada ao pagamento de honorários advocatícios sobre o proveito econômico obtido com o decote do excesso de execução (art. 85, § 1º, CPC).

[Nota: Minuta técnico-jurídica gerada automaticamente pelo software VERITAXA com base em auditoria matemática determinística, para revisão, adaptação e subscrição exclusiva pelo(a) advogado(a) constituído(a).]`;
  }

  function _esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function buildImpugnacaoExcelXml(rep) {
    const cs = (v, st) => `<Cell${st ? ` ss:StyleID="${st}"` : ""}><Data ss:Type="String">${_esc(v)}</Data></Cell>`;
    const cn = (v, st, f) => `<Cell${st ? ` ss:StyleID="${st}"` : ""}${f ? ` ss:Formula="${_esc(f)}"` : ""}><Data ss:Type="Number">${Number(v || 0)}</Data></Cell>`;

    const startR = 9;
    const endR = startR + Math.max(0, rep.divergences.length - 1);
    const head = [
      `<Row>${cs("VERITAXA — MEMÓRIA DE EXCESSO DE EXECUÇÃO / IMPUGNAÇÃO DE CÁLCULOS (ART. 525, § 4º CPC)", "title")}</Row>`,
      `<Row>${cs("Referência Processual", "hdr")}${cs(rep.processRef)}</Row>`,
      `<Row>${cs("Valor Cobrado / Laudo Impugnado (R$)", "bold")}${cn(rep.claimedValueTotal, "moneyBold")}</Row>`,
      `<Row>${cs("Valor Devido / Incontroverso — Sentença (R$)", "bold")}${cn(rep.fairValueDue, "moneyBold")}</Row>`,
      `<Row>${cs("EXCESSO DE EXECUÇÃO APURADO (R$)", "bold")}${cn(rep.excessExecutionAmount, "moneyBold", "=MAX(0,R3C2-R4C2)")}</Row>`,
      `<Row>${cs("Percentual de Excesso (%)", "bold")}${cn(rep.excessExecutionPct, "num", "=IF(R4C2>0,(R5C2/R4C2)*100,0)")}</Row>`,
      `<Row></Row>`,
      `<Row>${["#", "Divergência Detectada", "Comando da Sentença", "Cálculo Impugnado", "Fundamento Jurídico", "Excesso Apurado (R$)"].map((h) => cs(h, "hdr")).join("")}</Row>`,
    ];
    const body = rep.divergences.map((d, i) =>
      `<Row>${cn(i + 1)}${cs(d.title)}${cs(d.sentenceRule)}${cs(d.claimedPractice)}${cs(d.legalBasis)}${cn(d.impactAmount, "moneyBold")}</Row>`
    );
    const tot = rep.divergences.length > 0
      ? `<Row>${cs("TOTAL DIVERGÊNCIAS", "bold")}${cs("")}${cs("")}${cs("")}${cs("")}${cn(rep.excessExecutionAmount, "moneyBold", `=SUM(R${startR}C6:R${endR}C6)`)}</Row>`
      : "";

    return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="title"><Font ss:Bold="1" ss:Size="12" ss:Color="#FFFFFF"/><Interior ss:Color="#0B1D2E" ss:Pattern="Solid"/></Style>
  <Style ss:ID="hdr"><Font ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#14304A" ss:Pattern="Solid"/></Style>
  <Style ss:ID="bold"><Font ss:Bold="1"/></Style>
  <Style ss:ID="moneyBold"><Font ss:Bold="1"/><NumberFormat ss:Format="#,##0.00"/></Style>
  <Style ss:ID="num"><NumberFormat ss:Format="0.00"/></Style>
 </Styles>
 <Worksheet ss:Name="Excesso_de_Execucao"><Table>${head.join("\n")}\n${body.join("\n")}\n${tot}</Table></Worksheet>
</Workbook>`;
  }

  const SAMPLE_SENTENCE_TEXT = `SENTENÇA — PROCESSO Nº 0814229-74.2025.8.07.0001 (VARA CÍVEL)
JULGO PROCEDENTE EM PARTE o pedido revisional para: (1) limitar os juros remuneratórios à Taxa Média de Mercado do BACEN de 1,63% a.m. sobre o principal líquido de R$ 45.000,00 em 60 parcelas; (2) afastar a capitalização composta (vedado o anatocismo — aplicar juros simples / Método de Gauss); (3) determinar o expurgo do seguro prestamista embutido (R$ 2.800,00 — Tema 972/STJ); (4) correção monetária pelo IPCA-E e juros de mora a partir da citação.`;

  const SAMPLE_CALC_TEXT = `PLANILHA DE CUMPRIMENTO DE SENTENÇA APRESENTADA PELO BANCO / PARTE CONTRÁRIA
Principal considerado: R$ 45.000,00 + Seguro Prestamista mantido R$ 2.800,00 em 60 parcelas.
Taxa aplicada na evolução: 2,45% a.m. com capitalização composta (Tabela Price).
Correção aplicada pelo IGP-M desde a contratação (+6,2% acima do IPCA-E).
Comissão de permanência cumulada com multa moratória: R$ 3.450,00.
Total cobrado na execução: R$ 104.850,00.`;

  const SAMPLE_SENTENCE_TEXT_EN = `COURT JUDGMENT — CASE #0814229-74.2025.8.07.0001 (CIVIL COURT)
JUDGMENT PARTIALLY GRANTED to: (1) cap interest at the Central Bank market average of 1.63%/mo over net principal of R$ 45.000,00 in 60 months; (2) bar compound interest (apply simple interest / Gauss Method); (3) strike bundled credit insurance (R$ 2.800,00); (4) index by IPCA-E with default interest from service of process.`;

  const SAMPLE_CALC_TEXT_EN = `OPPOSING ENFORCEMENT CALCULATION SUBMITTED BY LENDER
Base principal: R$ 45.000,00 + credit insurance retained R$ 2.800,00 over 60 months.
Rate applied: 2.45%/mo with compound capitalization (Price table).
Inflation indexing applied via IGP-M from signing (+6.2% above IPCA-E).
Stacked default charges / commission: R$ 3.450,00.
Total claimed in enforcement: R$ 104.850,00.`;

  global.VeritaxaImpugnacao = {
    parseLegalDocText,
    runImpugnacaoAudit,
    buildDeterministicImpugnacaoText,
    buildImpugnacaoExcelXml,
    SAMPLE_SENTENCE_TEXT,
    SAMPLE_CALC_TEXT,
    SAMPLE_SENTENCE_TEXT_EN,
    SAMPLE_CALC_TEXT_EN,
  };
})(window);
