/**
 * VERITAXA v3.2 — Visualizador Forense & Educacional Interativo em Grafo (100% Bilíngue PT-BR / EN)
 * Explica de forma visual, elegante e intuitiva a relação entre contratos, tarifas em cascata,
 * juros BACEN, sentença judicial, excesso de execução, plano de superendividamento e o ecossistema VERITAXA.
 */
(function (global) {
  "use strict";

  function isEn() {
    return Boolean(global.VERITAXA_PAGE && global.VERITAXA_PAGE.lang === "en");
  }
  function fmtBrl(v) {
    return isEn()
      ? new Intl.NumberFormat("en-US", { style: "currency", currency: "BRL", maximumFractionDigits: 2 }).format(v || 0)
      : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 2 }).format(v || 0);
  }
  function fmtPct(v) {
    const s = Number(v || 0).toFixed(2);
    return isEn() ? `${s}%` : `${s.replace(".", ",")}%`;
  }
  function fmtNum(v, dec) {
    const s = Number(v || 0).toFixed(dec == null ? 2 : dec);
    return isEn() ? s : s.replace(".", ",");
  }
  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  const PALETTE = {
    navy: { bg: "#102840", stroke: "#3b82f6", text: "#e2e8f0", badgeBg: "#1e3a5f", badgeText: "#93c5fd" },
    crimson: { bg: "#3b1117", stroke: "#ef4444", text: "#fee2e2", badgeBg: "#7f1d1d", badgeText: "#fecaca" },
    amber: { bg: "#3b230b", stroke: "#f59e0b", text: "#fef3c7", badgeBg: "#78350f", badgeText: "#fde68a" },
    emerald: { bg: "#0a2e2a", stroke: "#10b981", text: "#d1fae5", badgeBg: "#065f46", badgeText: "#a7f3d0" },
    gold: { bg: "#2e240e", stroke: "#eab308", text: "#fef9c3", badgeBg: "#854d0e", badgeText: "#fef08a" },
  };

  function renderInteractiveGraph(containerId, graphSpec) {
    const host = document.getElementById(containerId);
    if (!host) return;
    const en = isEn();
    const W = 820;
    const H = 370;
    const nodes = graphSpec.nodes || [];
    const edges = graphSpec.edges || [];

    const nodeMap = {};
    nodes.forEach((n) => { nodeMap[n.id] = n; });

    const edgeSvg = edges.map((e, idx) => {
      const a = nodeMap[e.from];
      const b = nodeMap[e.to];
      if (!a || !b) return "";
      const x1 = a.x + (a.w || 168) / 2;
      const y1 = a.y;
      const x2 = b.x - (b.w || 168) / 2;
      const y2 = b.y;
      const dx = Math.max(40, Math.abs(x2 - x1) * 0.48);
      const pathD = x2 >= x1 - 10
        ? `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`
        : `M ${a.x} ${a.y + 34} C ${a.x} ${a.y + 85}, ${b.x} ${b.y - 85}, ${b.x} ${b.y - 34}`;
      const col = e.color || "#94a3b8";
      const midX = (x1 + x2) / 2;
      const midY = (y1 + y2) / 2 - 8;
      return `
        <g class="vtx-edge">
          <path id="edge_${containerId}_${idx}" d="${pathD}" fill="none" stroke="${col}" stroke-width="${e.thick ? 3 : 2}" stroke-opacity="0.72" marker-end="url(#arrow_${containerId}_${e.tone || "slate"})" ${e.dashed ? 'stroke-dasharray="6,5"' : ""}/>
          <circle r="3.5" fill="${col}">
            <animateMotion dur="${e.dur || "2.8s"}" repeatCount="indefinite" path="${pathD}"/>
          </circle>
          ${e.label ? `<rect x="${midX - 48}" y="${midY - 11}" width="96" height="17" rx="8" fill="#0b1d2e" fill-opacity="0.92" stroke="${col}" stroke-opacity="0.5"/><text x="${midX}" y="${midY + 1}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#e2e8f0">${esc(e.label)}</text>` : ""}
        </g>`;
    }).join("");

    const nodeSvg = nodes.map((n, idx) => {
      const pal = PALETTE[n.tone || "navy"] || PALETTE.navy;
      const w = n.w || 170;
      const h = n.h || 74;
      const rx = n.x - w / 2;
      const ry = n.y - h / 2;
      return `
        <g class="vtx-node" data-node-idx="${idx}" style="cursor:pointer;">
          <rect x="${rx}" y="${ry}" width="${w}" height="${h}" rx="12" fill="${pal.bg}" stroke="${pal.stroke}" stroke-width="${idx === 0 ? 2.4 : 1.8}" filter="url(#glow_${containerId})"/>
          <rect x="${rx + 8}" y="${ry + 7}" width="${w - 16}" height="17" rx="6" fill="${pal.badgeBg}"/>
          <text x="${n.x}" y="${ry + 19}" text-anchor="middle" font-size="9.5" font-weight="800" fill="${pal.badgeText}" letter-spacing="0.4">${esc(n.tag)}</text>
          <text x="${n.x}" y="${ry + 41}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${pal.text}">${esc(n.title)}</text>
          <text x="${n.x}" y="${ry + 61}" text-anchor="middle" font-size="13.5" font-weight="900" fill="#ffffff">${esc(n.value)}</text>
        </g>`;
    }).join("");

    const defaultSub = en
      ? "Click any node in the graph to read a plain-language explanation for clients and non-experts."
      : "Clique em qualquer bloco do grafo para ler a explicação simples para clientes e leigos.";

    const svgMarkup = `
      <svg id="svg_${containerId}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(graphSpec.title)}">
        <defs>
          <radialGradient id="bg_${containerId}" cx="50%" cy="40%" r="70%">
            <stop offset="0%" stop-color="#132c47"/>
            <stop offset="100%" stop-color="#081524"/>
          </radialGradient>
          <pattern id="dots_${containerId}" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" fill="#334155" fill-opacity="0.45"/>
          </pattern>
          <filter id="glow_${containerId}" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000000" flood-opacity="0.35"/>
          </filter>
          ${[["slate", "#94a3b8"], ["crimson", "#ef4444"], ["amber", "#f59e0b"], ["emerald", "#10b981"], ["gold", "#eab308"]].map(([name, c]) =>
            `<marker id="arrow_${containerId}_${name}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="${c}"/></marker>`
          ).join("")}
        </defs>
        <rect width="${W}" height="${H}" rx="12" fill="url(#bg_${containerId})"/>
        <rect width="${W}" height="${H}" rx="12" fill="url(#dots_${containerId})"/>
        <text x="20" y="26" font-size="12" font-weight="800" fill="#f8de9d" letter-spacing="0.4">${esc(graphSpec.title)}</text>
        <text x="20" y="42" font-size="10.5" fill="#94a3b8">${esc(graphSpec.subtitle || defaultSub)}</text>
        ${edgeSvg}
        ${nodeSvg}
      </svg>`;

    const firstNode = nodes[nodes.length - 1] || nodes[0];
    const hintHtml = en
      ? "&#10024; <strong>Interactive Visual Map (Layperson &amp; Forensic Mode):</strong> click any node to understand the real impact"
      : "&#10024; <strong>Mapa Visual Interativo (Modo Leigo &amp; Pericial):</strong> clique em qualquer nó para entender o impacto real";
    const exportBtns = graphSpec.hideExportButtons
      ? `<span class="edu-demo-pill">${en ? "Conceptual Illustration • Click any node" : "Ilustração Conceitual • Clique nos nós"}</span>`
      : `<div class="btn-row">
            <button type="button" class="btn btn-sm btn-outline vtx-btn-png">${en ? "Download Graph (PNG)" : "Baixar Grafo (PNG)"}</button>
            <button type="button" class="btn btn-sm btn-outline vtx-btn-svg">${en ? "Download SVG" : "Baixar SVG"}</button>
          </div>`;

    host.innerHTML = `
      <div class="vtx-graph-shell">
        <div class="vtx-graph-toolbar no-print">
          <span class="vtx-graph-hint">${hintHtml}</span>
          ${exportBtns}
        </div>
        <div class="vtx-graph-canvas">${svgMarkup}</div>
        <div class="vtx-graph-explainer" id="exp_${containerId}">
          <div class="vtx-exp-tag">${esc(firstNode ? firstNode.tag : (en ? "EXPLANATION" : "EXPLICAÇÃO"))}</div>
          <div class="vtx-exp-title">${esc(firstNode ? `${firstNode.title} — ${firstNode.value}` : "")}</div>
          <p class="vtx-exp-text">${esc(firstNode ? firstNode.explain : "")}</p>
        </div>
      </div>`;

    const svgEl = host.querySelector("svg");
    const expEl = document.getElementById(`exp_${containerId}`);
    if (svgEl && expEl) {
      const plainSuffix = en ? "Plain-Language Explanation" : "Explicação em Linguagem Simples";
      svgEl.querySelectorAll(".vtx-node").forEach((g) => {
        const showExplain = () => {
          const idx = parseInt(g.dataset.nodeIdx, 10);
          const n = nodes[idx];
          if (!n) return;
          expEl.innerHTML = `
            <div class="vtx-exp-tag">${esc(n.tag)} • ${plainSuffix}</div>
            <div class="vtx-exp-title">${esc(n.title)} — <strong>${esc(n.value)}</strong></div>
            <p class="vtx-exp-text">${esc(n.explain)}</p>`;
        };
        g.addEventListener("click", showExplain);
        g.addEventListener("mouseenter", showExplain);
      });
    }

    const btnSvg = host.querySelector(".vtx-btn-svg");
    if (btnSvg) {
      btnSvg.addEventListener("click", () => {
        const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = `VERITAXA_Graph_${containerId}.svg`;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      });
    }

    const btnPng = host.querySelector(".vtx-btn-png");
    if (btnPng) {
      btnPng.addEventListener("click", () => {
        const img = new Image();
        const svgClean = svgMarkup.replace(/<animateMotion[^>]*\/>/g, "");
        const blob = new Blob([svgClean], { type: "image/svg+xml;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        img.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = W * 2; canvas.height = H * 2;
          const ctx = canvas.getContext("2d");
          ctx.scale(2, 2);
          ctx.drawImage(img, 0, 0);
          URL.revokeObjectURL(url);
          const a = document.createElement("a");
          a.href = canvas.toDataURL("image/png");
          a.download = `VERITAXA_Graph_${containerId}.png`;
          document.body.appendChild(a); a.click(); document.body.removeChild(a);
        };
        img.src = url;
      });
    }
  }

  function renderContractGraph(containerId, report, cascade) {
    const en = isEn();
    const sp = report.scenarioBacenPrice;
    const nodes = en ? [
      { id: "net", x: 112, y: 120, w: 174, tag: "1. CASH RECEIVED", title: "Net Principal Released", value: fmtBrl(report.netPrincipalReleased), tone: "navy", explain: `Actual cash deposited into the borrower's account (${fmtBrl(report.netPrincipalReleased)}) after excluding bundled insurance and financed fees.` },
      { id: "fees", x: 112, y: 270, w: 174, tag: "2. EMBEDDED FEES", title: "Bundled Insurance / Fees", value: report.embeddedFees > 0 ? `${fmtBrl(report.embeddedFees)} → ${fmtBrl(cascade.totalCascadeCost)}` : fmtBrl(0), tone: report.embeddedFees > 0 ? "amber" : "navy", explain: report.embeddedFees > 0 ? `The bank financed ${fmtBrl(report.embeddedFees)} in bundled fees/insurance. Compounded over ${report.totalInstallments} months, it grows to ${fmtBrl(cascade.totalCascadeCost)} (${fmtNum(cascade.multiplier)}x).` : "No bundled ancillary fees or insurance were separated from principal on this loan." },
      { id: "bank", x: 385, y: 120, w: 186, tag: "3. REAL BANK RATE", title: `IRR ${fmtPct(report.impliedMonthlyRateOnNetPct)} /mo`, value: `${fmtNum(report.bacenRatio)}x Benchmark`, tone: report.bacenRatio >= 1.25 ? "crimson" : "amber", explain: `Solving the true IRR across ${report.totalInstallments} payments of ${fmtBrl(report.installmentValue)} over net cash received yields ${fmtPct(report.impliedMonthlyRateOnNetPct)}/mo (${fmtPct(report.impliedAnnualRateOnNetPct)}/yr).` },
      { id: "bacen", x: 385, y: 270, w: 186, tag: "4. OFFICIAL BENCHMARK", title: "Central Bank Avg (SGS)", value: `${fmtPct(report.bacenMonthlyPct)} /mo`, tone: "emerald", explain: `On the origination date (${report.contractDate}), the official Central Bank market average was ${fmtPct(report.bacenMonthlyPct)}/mo (STJ Theme 27 benchmark).` },
      { id: "savings", x: 685, y: 120, w: 196, tag: "5. CONTRACT REDUCTION", title: "Estimated Total Savings", value: fmtBrl(sp.totalSavings), tone: "gold", explain: `Recalculating at the official Central Bank rate over net principal drops the monthly payment from ${fmtBrl(report.installmentValue)} to ${fmtBrl(sp.firstInstallment)} — saving ${fmtBrl(sp.totalSavings)} in total.` },
      { id: "refund", x: 685, y: 270, w: 196, tag: "6. OVERPAYMENT REFUND", title: `Paid (${report.paidInstallments} installments)`, value: `${fmtBrl(sp.overchargePaidSimple)} / 2x ${fmtBrl(sp.overchargePaidDouble)}`, tone: "emerald", explain: `Across the ${report.paidInstallments} installments already paid, the borrower overpaid ${fmtBrl(sp.overchargePaidSimple)} (or ${fmtBrl(sp.overchargePaidDouble)} under double statutory restitution).` },
    ] : [
      { id: "net", x: 112, y: 120, w: 174, tag: "1. DINHEIRO NA CONTA", title: "Valor Líquido Liberado", value: fmtBrl(report.netPrincipalReleased), tone: "navy", explain: `Este é o dinheiro que realmente caiu na conta do cliente (${fmtBrl(report.netPrincipalReleased)}), descontando tarifas e seguros financiados no contrato.` },
      { id: "fees", x: 112, y: 270, w: 174, tag: "2. TARIFAS EMBUTIDAS", title: "Venda Casada / Seguros", value: report.embeddedFees > 0 ? `${fmtBrl(report.embeddedFees)} → ${fmtBrl(cascade.totalCascadeCost)}` : "R$ 0,00", tone: report.embeddedFees > 0 ? "amber" : "navy", explain: report.embeddedFees > 0 ? `O banco financiou ${fmtBrl(report.embeddedFees)} de tarifas/seguros no principal. Com juros compostos por ${report.totalInstallments} meses, isso vira ${fmtBrl(cascade.totalCascadeCost)} (${fmtNum(cascade.multiplier)}x)!` : "Nenhuma tarifa/seguro acessório foi separado do valor financiado neste contrato." },
      { id: "bank", x: 385, y: 120, w: 186, tag: "3. TAXA REAL DO BANCO", title: `TIR ${fmtPct(report.impliedMonthlyRateOnNetPct)} a.m.`, value: `${fmtNum(report.bacenRatio)}x a Média BACEN`, tone: report.bacenRatio >= 1.25 ? "crimson" : "amber", explain: `Calculando o fluxo real de ${report.totalInstallments} parcelas de ${fmtBrl(report.installmentValue)} sobre o líquido recebido, o banco cobra ${fmtPct(report.impliedMonthlyRateOnNetPct)} ao mês (${fmtPct(report.impliedAnnualRateOnNetPct)} ao ano).` },
      { id: "bacen", x: 385, y: 270, w: 186, tag: "4. REFERÊNCIA OFICIAL", title: "Taxa Média BACEN (SGS)", value: `${fmtPct(report.bacenMonthlyPct)} a.m.`, tone: "emerald", explain: `Na data do contrato (${report.contractDate}), os bancos no Brasil cobravam em média ${fmtPct(report.bacenMonthlyPct)} ao mês segundo o Banco Central (parâmetro do STJ — Tema 27).` },
      { id: "savings", x: 685, y: 120, w: 196, tag: "5. REDUÇÃO NO CONTRATO", title: "Economia Total Estimada", value: fmtBrl(sp.totalSavings), tone: "gold", explain: `Ajustando o contrato para a Taxa Média Oficial do BACEN sobre o líquido liberado, a parcela cai de ${fmtBrl(report.installmentValue)} para ${fmtBrl(sp.firstInstallment)} — gerando ${fmtBrl(sp.totalSavings)} de economia total.` },
      { id: "refund", x: 685, y: 270, w: 196, tag: "6. RESTITUIÇÃO (ART. 42 CDC)", title: `Indébito (${report.paidInstallments} pagas)`, value: `${fmtBrl(sp.overchargePaidSimple)} / 2x ${fmtBrl(sp.overchargePaidDouble)}`, tone: "emerald", explain: `Nas ${report.paidInstallments} parcelas já pagas, o cliente pagou ${fmtBrl(sp.overchargePaidSimple)} a mais (ou ${fmtBrl(sp.overchargePaidDouble)} na repetição em dobro prevista no art. 42 do CDC).` },
    ];
    const edges = [
      { from: "net", to: "bank", label: en ? `${report.totalInstallments} payments` : `${report.totalInstallments}x parcelas`, color: "#ef4444", tone: "crimson", thick: true },
      { from: "fees", to: "bank", label: en ? "Cascade Effect" : "Efeito Cascata", color: "#f59e0b", tone: "amber", dashed: true },
      { from: "bank", to: "savings", label: en ? "Rate Audit" : "Confronto STJ", color: "#eab308", tone: "gold", thick: true },
      { from: "bacen", to: "savings", label: en ? "Price Recalc" : "Recálculo Price", color: "#10b981", tone: "emerald" },
      { from: "bacen", to: "refund", label: en ? "Paid Schedule" : "Parcelas Pagas", color: "#10b981", tone: "emerald" },
    ];
    renderInteractiveGraph(containerId, {
      title: en ? `FORENSIC CONTRACT GRAPH — ${report.contractLabel}` : `GRAFO FORENSE DO CONTRATO — ${report.contractLabel}`,
      subtitle: en ? "See visually how interest and hidden fees inflated the contract compared to the official Central Bank benchmark." : "Entenda visualmente como os juros e tarifas ocultas transformaram o contrato e qual o valor justo pelo BACEN.",
      nodes, edges,
    });
  }

  function renderImpugnacaoGraph(containerId, rep) {
    const en = isEn();
    const topDiv1 = rep.divergences[0];
    const topDiv2 = rep.divergences[1];
    const nodes = en ? [
      { id: "sent", x: 118, y: 120, w: 184, tag: "1. COURT JUDGMENT", title: "Judicial Mandate", value: `${fmtPct(rep.sentenceRatePct)}/mo (${rep.sentenceCap === "simples" ? "simple" : "compound"})`, tone: "emerald", explain: `The judgment set interest at ${fmtPct(rep.sentenceRatePct)}/mo under ${rep.sentenceCap === "simples" ? "simple interest" : "compound interest"} and ${rep.sentenceIndex} indexing, yielding the true amount due of ${fmtBrl(rep.fairValueDue)}.` },
      { id: "calc", x: 118, y: 270, w: 184, tag: "2. CHALLENGED CLAIM", title: "Opposing Calculation", value: fmtBrl(rep.claimedValueTotal), tone: "crimson", explain: `The challenged calculation claims ${fmtBrl(rep.claimedValueTotal)} applying ${fmtPct(rep.claimedRatePct)}/mo (${rep.claimedCap === "simples" ? "simple" : "compound"}) and ${rep.claimedIndex}, departing from res judicata.` },
      { id: "div1", x: 405, y: 120, w: 204, tag: "3. PRIMARY DIVERGENCE", title: topDiv1 ? topDiv1.title.slice(0, 26) : "Compliance Verified", value: topDiv1 ? fmtBrl(topDiv1.impactAmount) : fmtBrl(0), tone: topDiv1 ? "amber" : "emerald", explain: topDiv1 ? `${topDiv1.laymanExplanation} (${topDiv1.legalBasis}).` : "No material divergence detected." },
      { id: "div2", x: 405, y: 270, w: 204, tag: `4. OTHER ERRORS (${Math.max(0, rep.divergences.length - 1)})`, title: topDiv2 ? topDiv2.title.slice(0, 26) : "Other Charges / Indexes", value: fmtBrl(rep.divergences.slice(1).reduce((s, d) => s + d.impactAmount, 0)), tone: rep.divergences.length > 1 ? "crimson" : "navy", explain: topDiv2 ? rep.divergences.slice(1).map((d) => `${d.title}: ${fmtBrl(d.impactAmount)}`).join(" | ") : "No secondary divergences detected." },
      { id: "fair", x: 690, y: 120, w: 196, tag: "5. UNDISPUTED VALUE", title: "Due per Judgment", value: fmtBrl(rep.fairValueDue), tone: "emerald", explain: `Exact amount faithful to the court ruling (Art. 525, § 4 CPC) that counsel states as undisputed in the challenge brief.` },
      { id: "excess", x: 690, y: 270, w: 196, tag: "6. EXCESS EXECUTION", title: `Overcharge (+${fmtNum(rep.excessExecutionPct, 1)}%)`, value: fmtBrl(rep.excessExecutionAmount), tone: "gold", explain: `Total overcharge of ${fmtBrl(rep.excessExecutionAmount)} claimed above the court judgment — direct mathematical basis for reduction and fee recovery.` },
    ] : [
      { id: "sent", x: 118, y: 120, w: 184, tag: "1. TÍTULO JUDICIAL", title: "Comando da Sentença", value: `${fmtPct(rep.sentenceRatePct)} a.m. (${rep.sentenceCap})`, tone: "emerald", explain: `A decisão judicial determinou taxa de ${fmtPct(rep.sentenceRatePct)} a.m., regime ${rep.sentenceCap === "simples" ? "de juros simples" : "composto"} e correção pelo ${rep.sentenceIndex}, resultando no valor correto de ${fmtBrl(rep.fairValueDue)}.` },
      { id: "calc", x: 118, y: 270, w: 184, tag: "2. CÁLCULO IMPUGNADO", title: "Planilha Contrária / Laudo", value: fmtBrl(rep.claimedValueTotal), tone: "crimson", explain: `O cálculo impugnado cobra ${fmtBrl(rep.claimedValueTotal)} aplicando ${fmtPct(rep.claimedRatePct)} a.m. (${rep.claimedCap}) e índice ${rep.claimedIndex}, desrespeitando a coisa julgada.` },
      { id: "div1", x: 405, y: 120, w: 204, tag: "3. PRINCIPAL DIVERGÊNCIA", title: topDiv1 ? topDiv1.title.slice(0, 26) : "Conformidade Verificada", value: topDiv1 ? fmtBrl(topDiv1.impactAmount) : "R$ 0,00", tone: topDiv1 ? "amber" : "emerald", explain: topDiv1 ? `${topDiv1.laymanExplanation} (${topDiv1.legalBasis}).` : "Nenhuma divergência material encontrada." },
      { id: "div2", x: 405, y: 270, w: 204, tag: `4. DEMAIS ERROS (${Math.max(0, rep.divergences.length - 1)})`, title: topDiv2 ? topDiv2.title.slice(0, 26) : "Outros Encargos / Índices", value: fmtBrl(rep.divergences.slice(1).reduce((s, d) => s + d.impactAmount, 0)), tone: rep.divergences.length > 1 ? "crimson" : "navy", explain: topDiv2 ? rep.divergences.slice(1).map((d) => `${d.title}: ${fmtBrl(d.impactAmount)}`).join(" | ") : "Não houve divergências secundárias adicionais." },
      { id: "fair", x: 690, y: 120, w: 196, tag: "5. VALOR INCONTROVERSO", title: "Devido pela Sentença", value: fmtBrl(rep.fairValueDue), tone: "emerald", explain: `Este é o valor matematicamente fiel à sentença (art. 525, § 4º do CPC), que o advogado indica como incontroverso na Impugnação.` },
      { id: "excess", x: 690, y: 270, w: 196, tag: "6. EXCESSO DE EXECUÇÃO", title: `Decote (+${fmtNum(rep.excessExecutionPct, 1)}%)`, value: fmtBrl(rep.excessExecutionAmount), tone: "gold", explain: `Excesso total de ${fmtBrl(rep.excessExecutionAmount)} cobrado acima do que o juiz decidiu — base direta para o pedido de decote e honorários na impugnação!` },
    ];
    const edges = [
      { from: "sent", to: "fair", label: en ? "Res Judicata" : "Coisa Julgada", color: "#10b981", tone: "emerald", thick: true },
      { from: "calc", to: "div1", label: en ? "Error #1" : "Desvio #1", color: "#f59e0b", tone: "amber", thick: true },
      { from: "calc", to: "div2", label: en ? "Extra Errors" : "Desvios Extras", color: "#ef4444", tone: "crimson", dashed: true },
      { from: "div1", to: "excess", label: en ? "Excess Sum" : "Soma Excesso", color: "#eab308", tone: "gold", thick: true },
      { from: "div2", to: "excess", label: en ? "Excess Sum" : "Soma Excesso", color: "#ef4444", tone: "crimson" },
    ];
    renderInteractiveGraph(containerId, {
      title: en ? "CALCULATION CHALLENGE GRAPH — JUDGMENT × OPPOSING CLAIM" : "GRAFO DE IMPUGNAÇÃO — SENTENÇA × CÁLCULO CONTRÁRIO",
      subtitle: en ? "Visual map of res judicata violations generating the Excess Execution overcharge." : "Mapa visual das violações à coisa julgada que geraram o Excesso de Execução (art. 525, § 4º do CPC).",
      nodes, edges,
    });
  }

  function renderBatchGraph(containerId, batchRes) {
    const en = isEn();
    const t = batchRes.totals;
    const nodes = en ? [
      { id: "port", x: 118, y: 195, w: 184, tag: "1. BATCH PORTFOLIO", title: `${t.count} Audited Loans`, value: fmtBrl(t.totalPrincipal), tone: "navy", explain: `${t.count} banking contracts were audited simultaneously against official Central Bank series, totaling ${fmtBrl(t.totalPrincipal)} in contracted principal.` },
      { id: "abuse", x: 395, y: 115, w: 198, tag: "2. BENCHMARK SCREEN", title: `${t.abusiveCount} of ${t.count} Abusive`, value: `Fee Cascade: ${fmtBrl(t.totalCascade)}`, tone: t.abusiveCount > 0 ? "crimson" : "emerald", explain: `${t.abusiveCount} contract(s) exceeded Central Bank averages, plus ${fmtBrl(t.totalFees)} in bundled fees compounding into ${fmtBrl(t.totalCascade)}.` },
      { id: "relief", x: 395, y: 275, w: 198, tag: "3. MONTHLY CASHFLOW", title: "Immediate Monthly Relief", value: `${fmtBrl(t.monthlyReliefImmediate)}/mo`, tone: "emerald", explain: `Combined monthly payments fall from ${fmtBrl(t.totalCurrentMonthly)} to ${fmtBrl(t.totalFairMonthly)} when recalculated at official Central Bank rates.` },
      { id: "eco", x: 685, y: 115, w: 200, tag: "4. GLOBAL SAVINGS", title: "Total Portfolio Reduction", value: fmtBrl(t.totalSavingsPrice), tone: "gold", explain: `Consolidated savings of ${fmtBrl(t.totalSavingsPrice)} under Price recalculation (or up to ${fmtBrl(t.totalSavingsGauss)} under Gauss simple interest).` },
      { id: "dobro", x: 685, y: 275, w: 200, tag: "5. RESTITUTION", title: "Double Refund (2x)", value: fmtBrl(t.totalOverchargeDouble), tone: "emerald", explain: `Total overpayment across already-paid installments: ${fmtBrl(t.totalOverchargeSimple)} simple or ${fmtBrl(t.totalOverchargeDouble)} double statutory restitution, embedded in the integrated brief.` },
    ] : [
      { id: "port", x: 118, y: 195, w: 184, tag: "1. CARTEIRA EM LOTE", title: `${t.count} Contratos Auditados`, value: fmtBrl(t.totalPrincipal), tone: "navy", explain: `Foram auditados ${t.count} contratos simultaneamente contra as séries oficiais do Banco Central, somando ${fmtBrl(t.totalPrincipal)} de principal contratado.` },
      { id: "abuse", x: 395, y: 115, w: 198, tag: "2. TRIAGEM BACEN", title: `${t.abusiveCount} de ${t.count} Abusivos`, value: `Cascata STJ: ${fmtBrl(t.totalCascade)}`, tone: t.abusiveCount > 0 ? "crimson" : "emerald", explain: `${t.abusiveCount} contrato(s) apresentaram taxa significativamente acima da média BACEN, além de ${fmtBrl(t.totalFees)} em tarifas/seguros que viram ${fmtBrl(t.totalCascade)} com juros.` },
      { id: "relief", x: 395, y: 275, w: 198, tag: "3. FLUXO MENSAL", title: "Alívio Mensal Imediato", value: `${fmtBrl(t.monthlyReliefImmediate)}/mês`, tone: "emerald", explain: `As parcelas mensais somadas caem de ${fmtBrl(t.totalCurrentMonthly)} para ${fmtBrl(t.totalFairMonthly)} ao aplicar a Taxa Média Oficial do BACEN em todo o lote.` },
      { id: "eco", x: 685, y: 115, w: 200, tag: "4. ECONOMIA GLOBAL", title: "Redução Total no Lote", value: fmtBrl(t.totalSavingsPrice), tone: "gold", explain: `Economia consolidada de ${fmtBrl(t.totalSavingsPrice)} na Tabela Price BACEN (ou até ${fmtBrl(t.totalSavingsGauss)} pelo Método de Gauss / juros simples).` },
      { id: "dobro", x: 685, y: 275, w: 200, tag: "5. REPETIÇÃO DE INDÉBITO", title: "Restituição em Dobro (CDC)", value: fmtBrl(t.totalOverchargeDouble), tone: "emerald", explain: `Soma do indébito nas parcelas já pagas em todo o lote: ${fmtBrl(t.totalOverchargeSimple)} simples ou ${fmtBrl(t.totalOverchargeDouble)} em dobro (art. 42 CDC), já integrado na Petição Inicial.` },
    ];
    const edges = [
      { from: "port", to: "abuse", label: en ? "SGS API Check" : "API SGS BACEN", color: "#ef4444", tone: "crimson", thick: true },
      { from: "port", to: "relief", label: en ? "Batch Recalc" : "Recálculo Lote", color: "#10b981", tone: "emerald", thick: true },
      { from: "abuse", to: "eco", label: en ? "Rate Cut" : "Expurgo Juros", color: "#eab308", tone: "gold", thick: true },
      { from: "relief", to: "dobro", label: en ? "2x Refund" : "Art. 42 CDC", color: "#10b981", tone: "emerald" },
    ];
    renderInteractiveGraph(containerId, {
      title: en ? `CONSOLIDATED PORTFOLIO BATCH GRAPH (${t.count} CONTRACTS)` : `GRAFO CONSOLIDADO DA CARTEIRA EM LOTE (${t.count} CONTRATOS)`,
      subtitle: en ? "Panoramic overview of detected rate abuses and total financial recovery for clients and judges." : "Visão panorâmica das abusividades detectadas e do retorno financeiro total para apresentar ao cliente e ao juiz.",
      nodes, edges,
    });
  }

  function renderSuperGraph(containerId, plan) {
    const en = isEn();
    const nodes = en ? [
      { id: "inc", x: 118, y: 195, w: 184, tag: "1. FAMILY INCOME", title: "Net Monthly Income", value: fmtBrl(plan.netMonthlyIncome), tone: "navy", explain: `Verified monthly income (${fmtBrl(plan.netMonthlyIncome)}), currently burdened at ${fmtPct(plan.currentCommitmentPct)} by debt installments (${fmtBrl(plan.totalCurrentPayment)}/mo).` },
      { id: "min", x: 405, y: 115, w: 198, tag: "2. LEGAL SHIELD", title: "Living Minimum Protected", value: `${fmtBrl(plan.preservedIncome)}/mo`, tone: "emerald", explain: `Over-Indebtedness Law (Law 14,181/2021) shields ${fmtBrl(plan.preservedIncome)}/mo for housing, food, healthcare, and family dignity.` },
      { id: "cap", x: 405, y: 275, w: 198, tag: "3. 60-MONTH PLAN", title: `Unified Payment (${plan.planMonths}x)`, value: `${fmtBrl(plan.proposedMonthlyTotal)}/mo`, tone: "gold", explain: `Only ${fmtBrl(plan.proposedMonthlyTotal)}/mo (${fmtPct(plan.proposedCommitmentPct)} of income) goes to the unified ${plan.planMonths}-month restructuring plan (${plan.graceMonths}-month grace period).` },
      { id: "alivio", x: 685, y: 115, w: 200, tag: "4. BUDGET RELIEF", title: "Immediate Monthly Relief", value: `+${fmtBrl(plan.monthlyRelief)}/mo`, tone: "emerald", explain: `Immediate monthly drop of ${fmtBrl(plan.monthlyRelief)} in debt payments, eliminating the ${fmtBrl(plan.monthlyDeficitCurrent)}/mo household deficit.` },
      { id: "cred", x: 685, y: 275, w: 200, tag: `5. ALLOCATION (${plan.allocations.length} LENDERS)`, title: "Consolidated Debt", value: fmtBrl(plan.totalDebt), tone: "amber", explain: `All ${plan.allocations.length} lenders receive a fair pro-rata share (pari passu) of the ${fmtBrl(plan.totalDebt)} consolidated balance.` },
    ] : [
      { id: "inc", x: 118, y: 195, w: 184, tag: "1. RENDA FAMILIAR", title: "Renda Líquida Mensal", value: fmtBrl(plan.netMonthlyIncome), tone: "navy", explain: `Renda mensal comprovada do consumidor (${fmtBrl(plan.netMonthlyIncome)}), que hoje sofre comprometimento de ${fmtPct(plan.currentCommitmentPct)} com dívidas (${fmtBrl(plan.totalCurrentPayment)}/mês).` },
      { id: "min", x: 405, y: 115, w: 198, tag: "2. PROTEÇÃO LEGAL", title: "Mínimo Existencial", value: `${fmtBrl(plan.preservedIncome)}/mês`, tone: "emerald", explain: `A Lei nº 14.181/2021 (art. 104-A do CDC) blinda ${fmtBrl(plan.preservedIncome)}/mês para alimentação, moradia, saúde e subsistência digna da família.` },
      { id: "cap", x: 405, y: 275, w: 198, tag: "3. PLANO EM BLOCO (60M)", title: `Nova Parcela (${plan.planMonths}x)`, value: `${fmtBrl(plan.proposedMonthlyTotal)}/mês`, tone: "gold", explain: `Apenas ${fmtBrl(plan.proposedMonthlyTotal)}/mês (${fmtPct(plan.proposedCommitmentPct)} da renda) vai para o plano unificado de ${plan.planMonths} meses (com carência inicial de ${plan.graceMonths} meses).` },
      { id: "alivio", x: 685, y: 115, w: 200, tag: "4. RESPIRO NO ORÇAMENTO", title: "Alívio Mensal Imediato", value: `+${fmtBrl(plan.monthlyRelief)}/mês`, tone: "emerald", explain: `Redução mensal imediata de ${fmtBrl(plan.monthlyRelief)} nas parcelas, eliminando o déficit de ${fmtBrl(plan.monthlyDeficitCurrent)}/mês.` },
      { id: "cred", x: 685, y: 275, w: 200, tag: `5. RATEIO (${plan.allocations.length} CREDORES)`, title: "Passivo Consolidado", value: fmtBrl(plan.totalDebt), tone: "amber", explain: `Todos os ${plan.allocations.length} bancos recebem proporcionalmente (pari passu) conforme sua fatia na dívida total de ${fmtBrl(plan.totalDebt)}.` },
    ];
    const edges = [
      { from: "inc", to: "min", label: en ? "Protects Family" : "Blinda Família", color: "#10b981", tone: "emerald", thick: true },
      { from: "inc", to: "cap", label: en ? "Legal Cap" : "Teto Legal", color: "#eab308", tone: "gold", thick: true },
      { from: "min", to: "alivio", label: en ? "Ends Deficit" : "Fim do Déficit", color: "#10b981", tone: "emerald" },
      { from: "cap", to: "cred", label: en ? "Pro-Rata Split" : "Rateio Pari Passu", color: "#f59e0b", tone: "amber", thick: true },
    ];
    renderInteractiveGraph(containerId, {
      title: en ? "OVER-INDEBTEDNESS RESTRUCTURING GRAPH (60-MONTH PLAN)" : "GRAFO DO PLANO DE SUPERENDIVIDAMENTO (LEI Nº 14.181/2021)",
      subtitle: en ? "Clear visual breakdown for conciliation hearings: how household income is protected and split across lenders." : "Visualização didática para audiência de conciliação: como a renda é protegida e distribuída entre os bancos.",
      nodes, edges,
    });
  }

  function renderEcosystemGraph(containerId) {
    const host = document.getElementById(containerId);
    if (!host) return;
    const en = isEn();
    const W = 920;
    const H = 456;

    const nodes = en ? [
      {
        id: "p1", x: 142, y: 108, w: 222, h: 70, tone: "crimson",
        tag: "PROBLEM 01", title: "Inflated Claim / Report", value: "Excess Execution",
        pain: "In judgment enforcement or forensic reviews, opposing spreadsheets often sneak in unauthorized compound interest, inflated rates, or fees already struck down by the court.",
        how: "VERITAXA checks the court judgment parameters against the opposing calculation using deterministic math and drafts the structured legal challenge topics with hybrid AI.",
        outcome: "Exact undisputed value, line-by-line excess breakdown, Divergence Graph, open-formula Excel workbook, and ready-to-review challenge brief.",
      },
      {
        id: "p2", x: 142, y: 204, w: 222, h: 70, tone: "amber",
        tag: "PROBLEM 02", title: "Hidden Rates & Insurance", value: "Above Market Benchmark",
        pain: "Lenders bundle credit insurance and fees inside the financed principal. Compounded over 60 to 84 months, a small fee quietly multiplies total debt (cascade effect).",
        how: "The engine solves the true effective IRR on actual net cash released and benchmarks it automatically against official Central Bank series (SGS) on the exact signing month.",
        outcome: "Objective abusiveness verdict, Price × SAC × Gauss comparison, open-formula audit spreadsheet, and technical legal brief + 8 expert questions.",
      },
      {
        id: "p3", x: 142, y: 300, w: 222, h: 70, tone: "amber",
        tag: "PROBLEM 03", title: "Multiple Loans at Once", value: "Law Firm Portfolio",
        pain: "Law firms lose hours auditing contracts one by one in disconnected spreadsheets whenever a client holds 4, 6, or 10 concurrent bank loans and credit cards.",
        how: "Law Firm Batch reads multiple loan PDFs or CSV rows locally in the browser and automatically queries official Central Bank benchmarks for every contract.",
        outcome: "Consolidated abusiveness ranking, portfolio-wide savings, unified Excel workbook, integrated initial complaint, and 1-click transfer to a 60-month Debt Plan.",
      },
      {
        id: "p4", x: 142, y: 396, w: 222, h: 70, tone: "crimson",
        tag: "PROBLEM 04", title: "Suffocated Household", value: "Over-Indebtedness",
        pain: "Consumers face 50%–80% of monthly income consumed by installments without an intuitive way to show judges how to pay lenders while preserving basic living needs.",
        how: "Applies the Over-Indebtedness Law framework: shields the essential living minimum first and allocates sustainable payment capacity pro-rata (pari passu) over up to 60 months.",
        outcome: "Unified debt plan with up to 180-day grace period, court-ready Layperson Graph for hearings, open-formula Excel workbook, and structured legal draft.",
      },
      {
        id: "core", x: 460, y: 252, w: 236, h: 142, tone: "gold", isCore: true,
        tag: "CORE ENGINE", title: "VERITAXA ENGINE", value: "Math + Central Bank + AI",
        sub: "100% Local (Privacy) • Zero Hallucination",
        pain: "Homegrown spreadsheets are opaque, legacy tools charge steep fees without visual clarity, and generic AI chats routinely hallucinate compound-interest schedules.",
        how: "Strict separation of concerns: 100% of financial math runs in a deterministic auditable algorithm linked to official Central Bank series; AI only structures prose around verified numbers.",
        outcome: "Judicial-grade forensic rigor paired with interactive visual graphs so clear that clients, lawyers, and judges grasp the case in seconds.",
      },
      {
        id: "s1", x: 778, y: 108, w: 222, h: 70, tone: "emerald",
        tag: "DELIVERABLE 01", title: "Calculation Challenge", value: "Overcharge + AI Brief",
        pain: "Challenging execution math without stating the exact undisputed amount risks immediate procedural dismissal.",
        how: "Mathematically isolates each breach of res judicata and structures persuasive legal challenge sections grounded in verified numbers.",
        outcome: "Immediate procedural precision to cut unlawful overcharges with cell-by-cell auditable proof.",
      },
      {
        id: "s2", x: 778, y: 204, w: 222, h: 70, tone: "emerald",
        tag: "DELIVERABLE 02", title: "Report & Open Excel", value: "Price, SAC & Gauss",
        pain: "Static PDF calculations without visible formulas invite skepticism and slow down judicial verification.",
        how: "Exports native Excel (.xls) workbooks with open formulas detailing month-by-month amortization, interest, and overpayment.",
        outcome: "Complete forensic transparency alongside ready-to-file technical arguments and 8 expert questions.",
      },
      {
        id: "s3", x: 778, y: 300, w: 222, h: 70, tone: "emerald",
        tag: "DELIVERABLE 03", title: "Batch Scale", value: "Portfolio + Unified Brief",
        pain: "High-volume banking litigation demands speed without sacrificing contract-by-contract accuracy.",
        how: "Consolidates the client's full portfolio into a single dashboard with immediate monthly relief, total fee cascade, and simple/double refund totals.",
        outcome: "Multiplied productivity for law firms specializing in banking and consumer defense.",
      },
      {
        id: "s4", x: 778, y: 396, w: 222, h: 70, tone: "emerald",
        tag: "DELIVERABLE 04", title: "Layperson Graph", value: "Clarity at a Glance",
        pain: "Non-technical clients and busy courtroom hearings rarely digest 84-row amortization tables.",
        how: "Automatically translates forensic findings into sleek interactive SVG graphs with plain-language explanations and 1-click PNG/SVG export.",
        outcome: "Compelling visual clarity to onboard clients, strengthen filings, and persuade at conciliation hearings.",
      },
    ] : [
      {
        id: "p1", x: 142, y: 108, w: 222, h: 70, tone: "crimson",
        tag: "PROBLEMA 01", title: "Cálculo / Laudo Inflado", value: "Excesso de Execução",
        pain: "Em cumprimentos de sentença ou revisões, planilhas contrárias frequentemente aplicam juros compostos não autorizados, taxas maiores ou mantêm tarifas já expurgadas pelo juiz.",
        how: "O VERITAXA confronta os parâmetros da Sentença contra o Cálculo Impugnado usando matemática determinística e redige os tópicos da impugnação (art. 525, § 4º CPC) com apoio de IA.",
        outcome: "Valor incontroverso exato, excesso discriminado rubrica por rubrica, Grafo de Divergências, Excel aberto e minuta de impugnação pronta.",
      },
      {
        id: "p2", x: 142, y: 204, w: 222, h: 70, tone: "amber",
        tag: "PROBLEMA 02", title: "Juros & Seguros Ocultos", value: "Acima da Média BACEN",
        pain: "Bancos embutem seguro prestamista e tarifas no valor financiado. Com juros compostos por 60 a 84 meses, um seguro pequeno multiplica silenciosamente a dívida (efeito cascata).",
        how: "O motor apura a Taxa Efetiva Real (TIR) sobre o dinheiro que de fato caiu na conta e compara automaticamente com a série oficial do Banco Central (SGS) na data exata do contrato.",
        outcome: "Diagnóstico objetivo de abusividade (STJ), comparativo Price × SAC × Gauss, planilha auditável com fórmulas abertas e Petição + 8 Quesitos.",
      },
      {
        id: "p3", x: 142, y: 300, w: 222, h: 70, tone: "amber",
        tag: "PROBLEMA 03", title: "Múltiplos Contratos", value: "Carteira de Escritório",
        pain: "Advogados e consultores perdem horas auditando contrato por contrato manualmente em planilhas desconexas quando um cliente possui 4, 6 ou 10 empréstimos simultâneos.",
        how: "O módulo Lote para Escritórios lê múltiplos PDFs de CCBs ou planilhas CSV localmente no navegador e consulta o Banco Central automaticamente para cada operação.",
        outcome: "Ranking consolidado de abusividade, economia global da carteira, Excel unificado, Petição Inicial Integrada e envio em 1 clique para o Plano 60m.",
      },
      {
        id: "p4", x: 142, y: 396, w: 222, h: 70, tone: "crimson",
        tag: "PROBLEMA 04", title: "Renda Familiar Asfixiada", value: "Superendividamento",
        pain: "Consumidores têm mais de 50% a 80% da renda consumida por parcelas bancárias, sem conseguir provar visualmente ao juiz como pagar os bancos preservando sua sobrevivência.",
        how: "Aplica a Lei nº 14.181/2021 (art. 104-A do CDC): blinda o Mínimo Existencial e distribui proporcionalmente (pari passu) a capacidade real de pagamento em até 60 meses.",
        outcome: "Plano em bloco com carência de até 180 dias, Grafo Didático pronto para audiência de conciliação, Excel aberto e minuta jurídica estruturada.",
      },
      {
        id: "core", x: 460, y: 252, w: 236, h: 142, tone: "gold", isCore: true,
        tag: "NÚCLEO INTELIGENTE", title: "MOTOR VERITAXA", value: "Cálculo + BACEN + IA",
        sub: "100% Local (LGPD) • Zero Alucinação",
        pain: "Planilhas caseiras são opacas, softwares tradicionais custam caro sem explicar nada ao leigo, e IAs genéricas erram contas de juros compostos com facilidade.",
        how: "Separa radicalmente as funções: 100% da matemática financeira roda em algoritmo determinístico auditável ligado à API oficial do Banco Central; a IA atua apenas na redação jurídica sobre cifras verificadas.",
        outcome: "Rigor de perícia judicial aliado a uma apresentação visual em Grafo tão clara que o cliente, o advogado e o magistrado compreendem em segundos.",
      },
      {
        id: "s1", x: 778, y: 108, w: 222, h: 70, tone: "emerald",
        tag: "ENTREGA 01", title: "Impugnação Art. 525", value: "Excesso + Peça IA",
        pain: "Impugnar cálculos sem demonstrar o valor incontroverso leva à rejeição liminar da defesa (art. 525, § 5º do CPC).",
        how: "Isola matematicamente cada divergência contra a coisa julgada e já redige os tópicos fundamentados na jurisprudência do STJ.",
        outcome: "Segurança processual imediata para reduzir execuções indevidas com memória de cálculo conferível célula por célula.",
      },
      {
        id: "s2", x: 778, y: 204, w: 222, h: 70, tone: "emerald",
        tag: "ENTREGA 02", title: "Laudo & Excel Aberto", value: "Price, SAC e Gauss",
        pain: "Cálculos fechados em PDF sem fórmulas geram desconfiança e dificultam a conferência pela parte contrária e pelo juízo.",
        how: "Gera planilhas Excel (.xls) com fórmulas matemáticas nativas abertas, demonstrando a evolução mês a mês do saldo devedor e do indébito.",
        outcome: "Transparência pericial total, acompanhada de Petição Técnica e 8 Quesitos Periciais prontos para o processo.",
      },
      {
        id: "s3", x: 778, y: 300, w: 222, h: 70, tone: "emerald",
        tag: "ENTREGA 03", title: "Revisão em Escala", value: "Lote + Petição Única",
        pain: "Atender demandas bancárias em volume exige velocidade sem abrir mão da precisão individual de cada contrato.",
        how: "Consolida toda a carteira do cliente em um painel único com alívio mensal imediato, efeito cascata somado e restituição simples e em dobro.",
        outcome: "Produtividade multiplicada para escritórios especializados em Direito Bancário e do Consumidor.",
      },
      {
        id: "s4", x: 778, y: 396, w: 222, h: 70, tone: "emerald",
        tag: "ENTREGA 04", title: "Grafo para Leigos", value: "Clareza em 1 Olhar",
        pain: "Clientes leigos e audiências dinâmicas raramente conseguem interpretar tabelas com 84 linhas de amortização financeira.",
        how: "Traduz automaticamente o diagnóstico matemático em Grafos Interativos de alto padrão com explicações em português simples e exportação em PNG/SVG.",
        outcome: "Comunicação irresistível para fechar contratos no escritório, instruir petições e convencer em audiências de conciliação.",
      },
    ];

    const edges = [
      { from: "p1", to: "core", group: "g1", color: "#ef4444", tone: "crimson", dur: "3.0s" },
      { from: "p2", to: "core", group: "g2", color: "#f59e0b", tone: "amber", dur: "3.4s" },
      { from: "p3", to: "core", group: "g3", color: "#f59e0b", tone: "amber", dur: "3.2s" },
      { from: "p4", to: "core", group: "g4", color: "#ef4444", tone: "crimson", dur: "3.6s" },
      { from: "core", to: "s1", group: "g1", color: "#10b981", tone: "emerald", dur: "2.8s" },
      { from: "core", to: "s2", group: "g2", color: "#10b981", tone: "emerald", dur: "3.1s" },
      { from: "core", to: "s3", group: "g3", color: "#10b981", tone: "emerald", dur: "3.3s" },
      { from: "core", to: "s4", group: "g4", color: "#10b981", tone: "emerald", dur: "2.9s" },
    ];

    const groupByNode = { p1: "g1", s1: "g1", p2: "g2", s2: "g2", p3: "g3", s3: "g3", p4: "g4", s4: "g4", core: "all" };
    const nodeMap = {};
    nodes.forEach((n) => { nodeMap[n.id] = n; });

    const edgeSvg = edges.map((e) => {
      const a = nodeMap[e.from];
      const b = nodeMap[e.to];
      const x1 = a.x + a.w / 2;
      const y1 = a.y;
      const x2 = b.x - b.w / 2;
      const y2 = b.y;
      const dx = Math.abs(x2 - x1) * 0.55;
      const d = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
      return `
        <g class="vtx-edu-edge" data-group="${e.group}" style="transition:opacity 0.25s ease;">
          <path d="${d}" fill="none" stroke="${e.color}" stroke-width="2.4" stroke-opacity="0.72" marker-end="url(#earr_${containerId}_${e.tone})"/>
          <circle r="3.4" fill="${e.color}">
            <animateMotion dur="${e.dur}" repeatCount="indefinite" path="${d}"/>
          </circle>
        </g>`;
    }).join("");

    const nodeSvg = nodes.map((n, idx) => {
      const pal = PALETTE[n.tone] || PALETTE.navy;
      const rx = n.x - n.w / 2;
      const ry = n.y - n.h / 2;
      if (n.isCore) {
        return `
          <g class="vtx-edu-node" data-idx="${idx}" data-id="${n.id}" style="cursor:pointer;transition:opacity 0.25s ease;">
            <rect x="${rx - 5}" y="${ry - 5}" width="${n.w + 10}" height="${n.h + 10}" rx="18" fill="none" stroke="#eab308" stroke-opacity="0.28" stroke-width="2"/>
            <rect class="vtx-edu-rect" x="${rx}" y="${ry}" width="${n.w}" height="${n.h}" rx="14" fill="url(#coreGrad_${containerId})" stroke="#eab308" stroke-width="2.4" filter="url(#eglow_${containerId})"/>
            <rect x="${rx + 20}" y="${ry + 14}" width="${n.w - 40}" height="19" rx="9" fill="#854d0e"/>
            <text x="${n.x}" y="${ry + 27}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#fef08a" letter-spacing="0.6">${esc(n.tag)}</text>
            <text x="${n.x}" y="${ry + 62}" text-anchor="middle" font-size="17" font-weight="900" fill="#ffffff" letter-spacing="0.6">${esc(n.title)}</text>
            <text x="${n.x}" y="${ry + 86}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#fde68a">${esc(n.value)}</text>
            <line x1="${rx + 26}" y1="${ry + 102}" x2="${rx + n.w - 26}" y2="${ry + 102}" stroke="#eab308" stroke-opacity="0.3"/>
            <text x="${n.x}" y="${ry + 122}" text-anchor="middle" font-size="10" font-weight="600" fill="#cbd5e1">${esc(n.sub)}</text>
          </g>`;
      }
      return `
        <g class="vtx-edu-node" data-idx="${idx}" data-id="${n.id}" style="cursor:pointer;transition:opacity 0.25s ease;">
          <rect class="vtx-edu-rect" x="${rx}" y="${ry}" width="${n.w}" height="${n.h}" rx="12" fill="${pal.bg}" stroke="${pal.stroke}" stroke-width="1.8" filter="url(#eglow_${containerId})"/>
          <rect x="${rx + 10}" y="${ry + 7}" width="${n.w - 20}" height="16" rx="6" fill="${pal.badgeBg}"/>
          <text x="${n.x}" y="${ry + 18}" text-anchor="middle" font-size="9" font-weight="800" fill="${pal.badgeText}" letter-spacing="0.5">${esc(n.tag)}</text>
          <text x="${n.x}" y="${ry + 39}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${pal.text}">${esc(n.title)}</text>
          <text x="${n.x}" y="${ry + 57}" text-anchor="middle" font-size="12.5" font-weight="900" fill="#ffffff">${esc(n.value)}</text>
        </g>`;
    }).join("");

    const col1 = en ? "1. REAL-WORLD PROBLEMS" : "1. PROBLEMAS REAIS";
    const col2 = en ? "2. VERITAXA INTELLIGENCE" : "2. INTELIGÊNCIA VERITAXA";
    const col3 = en ? "3. AUDIT-READY OUTPUTS" : "3. PROVA &amp; SOLUÇÃO PRONTA";

    const svgMarkup = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${en ? "VERITAXA Ecosystem Conceptual Graph" : "Grafo Conceitual do Ecossistema VERITAXA"}">
        <defs>
          <radialGradient id="ebg_${containerId}" cx="50%" cy="50%" r="72%">
            <stop offset="0%" stop-color="#132c47"/>
            <stop offset="100%" stop-color="#071321"/>
          </radialGradient>
          <linearGradient id="coreGrad_${containerId}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#2c220c"/>
            <stop offset="100%" stop-color="#13283f"/>
          </linearGradient>
          <pattern id="edots_${containerId}" width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" fill="#334155" fill-opacity="0.4"/>
          </pattern>
          <filter id="eglow_${containerId}" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#000000" flood-opacity="0.38"/>
          </filter>
          ${[["crimson", "#ef4444"], ["amber", "#f59e0b"], ["emerald", "#10b981"]].map(([name, c]) =>
            `<marker id="earr_${containerId}_${name}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="${c}"/></marker>`
          ).join("")}
        </defs>
        <rect width="${W}" height="${H}" rx="16" fill="url(#ebg_${containerId})"/>
        <rect width="${W}" height="${H}" rx="16" fill="url(#edots_${containerId})"/>
        <text x="142" y="34" text-anchor="middle" font-size="11" font-weight="800" fill="#fca5a5" letter-spacing="1.1">${col1}</text>
        <text x="460" y="34" text-anchor="middle" font-size="11" font-weight="800" fill="#fde68a" letter-spacing="1.1">${col2}</text>
        <text x="778" y="34" text-anchor="middle" font-size="11" font-weight="800" fill="#6ee7b7" letter-spacing="1.1">${col3}</text>
        <line x1="36" y1="48" x2="884" y2="48" stroke="#334155" stroke-opacity="0.5"/>
        ${edgeSvg}
        ${nodeSvg}
      </svg>`;

    host.innerHTML = `
      <div class="edu-graph-card">
        <div class="edu-graph-bar">
          <span class="edu-graph-bar-title">${en ? "Interactive VERITAXA Ecosystem Map" : "Mapa Interativo do Ecossistema VERITAXA"}</span>
          <span class="edu-graph-bar-hint">${en ? "Hover or click any block to spotlight the exact workflow" : "Passe o mouse ou clique em qualquer bloco para iluminar o fluxo"}</span>
        </div>
        <div class="edu-graph-stage">${svgMarkup}</div>
        <div class="edu-story-panel" id="story_${containerId}"></div>
      </div>`;

    const storyEl = document.getElementById(`story_${containerId}`);
    const svgEl = host.querySelector("svg");

    const renderStory = (n) => {
      if (!storyEl || !n) return;
      storyEl.innerHTML = `
        <div class="edu-story-head">
          <span class="edu-story-badge">${esc(n.tag)}</span>
          <strong>${esc(n.title)} — ${esc(n.value)}</strong>
        </div>
        <div class="edu-story-cols">
          <div class="edu-story-col">
            <div class="edu-story-kicker">${en ? "The Real-World Pain" : "A Dor no Mundo Real"}</div>
            <p>${esc(n.pain)}</p>
          </div>
          <div class="edu-story-col">
            <div class="edu-story-kicker">${en ? "How VERITAXA Solves It" : "Como o VERITAXA Resolve"}</div>
            <p>${esc(n.how)}</p>
          </div>
          <div class="edu-story-col">
            <div class="edu-story-kicker">${en ? "What You Receive" : "O Que Você Recebe"}</div>
            <p>${esc(n.outcome)}</p>
          </div>
        </div>`;
    };

    const spotlight = (nodeId) => {
      const grp = groupByNode[nodeId] || "all";
      if (!svgEl) return;
      svgEl.querySelectorAll(".vtx-edu-edge").forEach((el) => {
        el.style.opacity = grp === "all" || el.dataset.group === grp ? "1" : "0.14";
      });
      svgEl.querySelectorAll(".vtx-edu-node").forEach((el) => {
        const id = el.dataset.id;
        el.style.opacity = grp === "all" || id === "core" || groupByNode[id] === grp ? "1" : "0.38";
      });
    };

    renderStory(nodeMap.core);
    if (svgEl) {
      svgEl.querySelectorAll(".vtx-edu-node").forEach((g) => {
        const activate = () => {
          const idx = parseInt(g.dataset.idx, 10);
          const n = nodes[idx];
          if (!n) return;
          spotlight(n.id);
          renderStory(n);
        };
        g.addEventListener("click", activate);
        g.addEventListener("mouseenter", activate);
      });
    }
  }

  function renderDidacticAnatomyExplorer(containerId) {
    const host = document.getElementById(containerId);
    if (!host) return;
    const en = isEn();

    const scenarios = en ? {
      impugnacao: {
        tabLabel: "1. Excess Execution (Judgment × Claim)",
        title: "CONCEPTUAL ILLUSTRATION — HOW VERITAXA DETECTS EXCESS EXECUTION",
        subtitle: "Didactic walkthrough: see how deviations from the court ruling inflate debt and are isolated line by line.",
        nodes: [
          { id: "a", x: 122, y: 120, w: 192, tag: "COURT RULING", title: "Judgment Mandate", value: "Simple Interest + IPCA-E", tone: "emerald", explain: "The starting point is res judicata: the exact rate, interest regime, and inflation index ordered by the judge." },
          { id: "b", x: 122, y: 266, w: 192, tag: "OPPOSING CLAIM", title: "Challenged Spreadsheet", value: "Higher Rate + Compounding", tone: "crimson", explain: "Many enforcement spreadsheets depart from the ruling by applying compound interest, costlier indexes, or keeping barred fees." },
          { id: "c", x: 410, y: 120, w: 204, tag: "AUTOMATED AUDIT", title: "Deterministic Check", value: "Isolated Divergences", tone: "amber", explain: "VERITAXA breaks down the exact monetary impact of each error: rate gap, compounding, retained fees, and index drift." },
          { id: "d", x: 410, y: 266, w: 204, tag: "HYBRID AI DRAFTING", title: "Challenge Topics", value: "Structured Legal Brief", tone: "navy", explain: "With verified figures locked against hallucination, the engine drafts clear legal challenge sections citing governing rules." },
          { id: "e", x: 696, y: 193, w: 196, tag: "READY PROOF", title: "Undisputed × Excess", value: "Overcharge Quantified", tone: "gold", explain: "Counsel files the exact undisputed amount and the total overcharge — backed by a visual Graph and open-formula Excel." },
        ],
        edges: [
          { from: "a", to: "c", label: "Legal Mandate", color: "#10b981", tone: "emerald", thick: true },
          { from: "b", to: "c", label: "Cross-Check", color: "#ef4444", tone: "crimson", thick: true },
          { from: "c", to: "d", label: "Verified Math", color: "#f59e0b", tone: "amber" },
          { from: "c", to: "e", label: "Exact Gap", color: "#eab308", tone: "gold", thick: true },
          { from: "d", to: "e", label: "Ready Brief", color: "#10b981", tone: "emerald" },
        ],
      },
      cascata: {
        tabLabel: "2. Fee Cascade & Market Rate",
        title: "CONCEPTUAL ILLUSTRATION — HOW BUNDLED FEES & RATES INFLATE A LOAN",
        subtitle: "Didactic walkthrough: why looking only at the monthly installment hides the true cost of credit.",
        nodes: [
          { id: "a", x: 122, y: 120, w: 192, tag: "REAL VALUE", title: "Cash Deposited", value: "Net Principal", tone: "navy", explain: "The actual money that landed in the borrower's account — the true baseline for measuring effective interest." },
          { id: "b", x: 122, y: 266, w: 192, tag: "HIDDEN COST", title: "Financed Insurance & Fees", value: "Bundled Ancillaries", tone: "amber", explain: "When credit insurance and origination fees are rolled into the loan, compound interest runs on top of them for years." },
          { id: "c", x: 410, y: 120, w: 204, tag: "FORENSIC MATH", title: "True Effective Rate (IRR)", value: "Actual Cashflow Rate", tone: "crimson", explain: "The engine solves the exact Internal Rate of Return across all payments, exposing hidden spreads above disclosed rates." },
          { id: "d", x: 410, y: 266, w: 204, tag: "CENTRAL BANK (SGS)", title: "Official Market Average", value: "Judicial Benchmark", tone: "emerald", explain: "Automatically pulls the official Central Bank series for the exact credit product and origination month." },
          { id: "e", x: 696, y: 193, w: 196, tag: "FAIR OUTCOME", title: "Recalculation & Refund", value: "Savings + Restitution", tone: "gold", explain: "Reveals the fair payment, total contract savings, and already-paid overcharge — for single loans or Law Firm Batches." },
        ],
        edges: [
          { from: "a", to: "c", label: "Real Flow", color: "#94a3b8", tone: "slate" },
          { from: "b", to: "c", label: "Cascade Effect", color: "#f59e0b", tone: "amber", dashed: true, thick: true },
          { from: "c", to: "e", label: "Rate Excess", color: "#ef4444", tone: "crimson", thick: true },
          { from: "d", to: "e", label: "Official Avg", color: "#10b981", tone: "emerald", thick: true },
        ],
      },
      super: {
        tabLabel: "3. Over-Indebtedness Plan (60m)",
        title: "CONCEPTUAL ILLUSTRATION — STRUCTURED 60-MONTH DEBT RESTRUCTURING",
        subtitle: "Didactic walkthrough: how the law protects household dignity while organizing all creditors fairly.",
        nodes: [
          { id: "a", x: 122, y: 193, w: 192, tag: "REAL BUDGET", title: "Net Monthly Income", value: "Household Capacity", tone: "navy", explain: "Everything begins with verified monthly household income currently overwhelmed by stacked loans and cards." },
          { id: "b", x: 410, y: 120, w: 204, tag: "PROTECTED RIGHT", title: "Living Minimum", value: "Essentials Shielded", tone: "emerald", explain: "VERITAXA first preserves funds needed for housing, food, healthcare, and basic dignity as mandated by law." },
          { id: "c", x: 410, y: 266, w: 204, tag: "SUSTAINABLE CAP", title: "Unified Plan Payment", value: "Up to 60 Months + Grace", tone: "gold", explain: "Only the sustainable surplus enters the unified 5-year payment plan (with an optional grace period up to 180 days)." },
          { id: "d", x: 696, y: 120, w: 196, tag: "FAIR CONCILIATION", title: "Pari Passu Allocation", value: "Pro-Rata per Lender", tone: "amber", explain: "Each creditor receives its exact proportional share of total consolidated debt, streamlining judicial approval." },
          { id: "e", x: 696, y: 266, w: 196, tag: "IMMEDIATE RELIEF", title: "Monthly Breathing Room", value: "End of Debt Snowball", tone: "emerald", explain: "The visual Graph immediately shows at the hearing why the plan is viable for the family and equitable for every lender." },
        ],
        edges: [
          { from: "a", to: "b", label: "Shields Family", color: "#10b981", tone: "emerald", thick: true },
          { from: "a", to: "c", label: "Legal Cap", color: "#eab308", tone: "gold", thick: true },
          { from: "c", to: "d", label: "60m Pro-Rata", color: "#f59e0b", tone: "amber", thick: true },
          { from: "b", to: "e", label: "Dignity", color: "#10b981", tone: "emerald" },
          { from: "c", to: "e", label: "Cash Relief", color: "#10b981", tone: "emerald" },
        ],
      },
    } : {
      impugnacao: {
        tabLabel: "1. Excesso de Execução (Sentença × Laudo)",
        title: "ILUSTRAÇÃO DIDÁTICA — COMO O VERITAXA DETECTA EXCESSO DE EXECUÇÃO",
        subtitle: "Exemplo conceitual: veja como desvios técnicos frente à sentença inflam a dívida e são isolados um a um.",
        nodes: [
          { id: "a", x: 122, y: 120, w: 192, tag: "DECISÃO DO JUIZ", title: "Comando da Sentença", value: "Juros Simples + IPCA-E", tone: "emerald", explain: "O ponto de partida é a coisa julgada: exatamente a taxa, o regime de juros e o índice de correção determinados na sentença." },
          { id: "b", x: 122, y: 266, w: 192, tag: "CÁLCULO CONTRÁRIO", title: "Planilha Impugnada", value: "Taxa Maior + Anatocismo", tone: "crimson", explain: "Muitas planilhas de execução fogem da sentença aplicando juros compostos (juros sobre juros), índices mais caros ou mantendo tarifas proibidas." },
          { id: "c", x: 410, y: 120, w: 204, tag: "AUDITORIA AUTOMÁTICA", title: "Confronto Determinístico", value: "Divergências Isoladas", tone: "amber", explain: "O VERITAXA decompõe matematicamente o impacto em reais de cada erro: diferença de taxa, capitalização, tarifas mantidas e índice de correção." },
          { id: "d", x: 410, y: 266, w: 204, tag: "REDAÇÃO HÍBRIDA (IA)", title: "Tópicos da Impugnação", value: "Art. 525, §§ 1º e 4º CPC", tone: "navy", explain: "Com os números já validados e travados contra alucinação, o motor redige os tópicos jurídicos da impugnação com citações ao CPC e ao STJ." },
          { id: "e", x: 696, y: 193, w: 196, tag: "PROVA PRONTA", title: "Valor Incontroverso × Excesso", value: "Decote Demonstrado", tone: "gold", explain: "O advogado leva ao processo o valor exato devido (incontroverso) e o excesso cobrado a mais — acompanhado de Grafo visual e Excel com fórmulas abertas." },
        ],
        edges: [
          { from: "a", to: "c", label: "Base Legal", color: "#10b981", tone: "emerald", thick: true },
          { from: "b", to: "c", label: "Confronto", color: "#ef4444", tone: "crimson", thick: true },
          { from: "c", to: "d", label: "Números Reais", color: "#f59e0b", tone: "amber" },
          { from: "c", to: "e", label: "Apuração", color: "#eab308", tone: "gold", thick: true },
          { from: "d", to: "e", label: "Peça Pronta", color: "#10b981", tone: "emerald" },
        ],
      },
      cascata: {
        tabLabel: "2. Efeito Cascata & Taxa BACEN",
        title: "ILUSTRAÇÃO DIDÁTICA — COMO TARIFAS EMBUTIDAS E JUROS INFLAM UM CONTRATO",
        subtitle: "Exemplo conceitual: por que olhar apenas o valor da parcela esconde o custo real do empréstimo.",
        nodes: [
          { id: "a", x: 122, y: 120, w: 192, tag: "VALOR REAL", title: "Dinheiro na Conta", value: "Principal Líquido", tone: "navy", explain: "É o valor que realmente entrou na conta do cliente para usar — a base verdadeira sobre a qual a taxa efetiva deve ser medida." },
          { id: "b", x: 122, y: 266, w: 192, tag: "CUSTO OCULTO", title: "Seguro & Tarifas Financiadas", value: "Venda Casada no Contrato", tone: "amber", explain: "Quando o banco financia seguro prestamista e tarifas dentro do empréstimo, cobra juros compostos sobre essas taxas por todos os anos do contrato." },
          { id: "c", x: 410, y: 120, w: 204, tag: "CÁLCULO PERICIAL", title: "Taxa Efetiva Real (TIR)", value: "Juros Reais do Fluxo", tone: "crimson", explain: "O motor resolve a Taxa Interna de Retorno real das parcelas, revelando quando o juro efetivo supera o declarado ou a média de mercado." },
          { id: "d", x: 410, y: 266, w: 204, tag: "BANCO CENTRAL (SGS)", title: "Taxa Média Oficial", value: "Parâmetro STJ (Tema 27)", tone: "emerald", explain: "Consulta automaticamente a série oficial do Banco Central do Brasil para a modalidade e o mês exato em que o contrato foi assinado." },
          { id: "e", x: 696, y: 193, w: 196, tag: "RESULTADO JUSTO", title: "Recálculo & Restituição", value: "Economia + Indébito CDC", tone: "gold", explain: "Mostra a parcela justa sem abusos, a economia total do contrato e o valor pago a mais (simples e em dobro — art. 42 do CDC), tanto em contrato único quanto em Lote." },
        ],
        edges: [
          { from: "a", to: "c", label: "Fluxo Real", color: "#94a3b8", tone: "slate" },
          { from: "b", to: "c", label: "Efeito Cascata", color: "#f59e0b", tone: "amber", dashed: true, thick: true },
          { from: "c", to: "e", label: "Excesso Juros", color: "#ef4444", tone: "crimson", thick: true },
          { from: "d", to: "e", label: "Referência Oficial", color: "#10b981", tone: "emerald", thick: true },
        ],
      },
      super: {
        tabLabel: "3. Plano de Superendividamento (60m)",
        title: "ILUSTRAÇÃO DIDÁTICA — REORGANIZAÇÃO DE DÍVIDAS PELA LEI Nº 14.181/2021",
        subtitle: "Exemplo conceitual: como a lei protege a subsistência da família e organiza os credores em bloco.",
        nodes: [
          { id: "a", x: 122, y: 193, w: 192, tag: "ORÇAMENTO REAL", title: "Renda Líquida Mensal", value: "Capacidade Familiar", tone: "navy", explain: "Tudo começa pela renda líquida real do consumidor, que hoje está sufocada por parcelas acumuladas de vários bancos e cartões." },
          { id: "b", x: 410, y: 120, w: 204, tag: "DIREITO GARANTIDO", title: "Mínimo Existencial", value: "Subsistência Protegida", tone: "emerald", explain: "O VERITAXA separa primeiro o valor necessário para moradia, alimentação, saúde e contas básicas — blindado pela Lei do Superendividamento." },
          { id: "c", x: 410, y: 266, w: 204, tag: "TETO SUSTENTÁVEL", title: "Parcela Única do Plano", value: "Até 60 Meses + Carência", tone: "gold", explain: "Apenas o que cabe com segurança no orçamento vai para o plano unificado de até 5 anos (com opção de carência inicial de até 180 dias)." },
          { id: "d", x: 696, y: 120, w: 196, tag: "CONCILIAÇÃO JUSTA", title: "Rateio Pari Passu", value: "Proporcional por Banco", tone: "amber", explain: "Cada instituição financeira recebe rigorosamente sua fatia proporcional sobre a dívida consolidada, facilitando a homologação judicial." },
          { id: "e", x: 696, y: 266, w: 196, tag: "ALÍVIO IMEDIATO", title: "Fôlego no Orçamento", value: "Fim da Bola de Neve", tone: "emerald", explain: "O Grafo explica instantaneamente na audiência por que o plano é viável para a família e justo para todos os credores." },
        ],
        edges: [
          { from: "a", to: "b", label: "Blinda Família", color: "#10b981", tone: "emerald", thick: true },
          { from: "a", to: "c", label: "Teto Legal", color: "#eab308", tone: "gold", thick: true },
          { from: "c", to: "d", label: "Rateio 60m", color: "#f59e0b", tone: "amber", thick: true },
          { from: "b", to: "e", label: "Dignidade", color: "#10b981", tone: "emerald" },
          { from: "c", to: "e", label: "Alívio Mensal", color: "#10b981", tone: "emerald" },
        ],
      },
    };

    host.innerHTML = `
      <div class="edu-anatomy-wrap">
        <div class="edu-scenario-tabs" role="tablist">
          ${Object.entries(scenarios).map(([key, sc], i) =>
            `<button type="button" class="edu-scenario-tab ${i === 0 ? "active" : ""}" data-sc="${key}">${esc(sc.tabLabel)}</button>`
          ).join("")}
        </div>
        <div id="${containerId}_canvas"></div>
      </div>`;

    const drawScenario = (key) => {
      const sc = scenarios[key];
      if (!sc) return;
      host.querySelectorAll(".edu-scenario-tab").forEach((b) => b.classList.toggle("active", b.dataset.sc === key));
      renderInteractiveGraph(`${containerId}_canvas`, {
        title: sc.title,
        subtitle: sc.subtitle,
        nodes: sc.nodes,
        edges: sc.edges,
        hideExportButtons: true,
      });
    };

    host.querySelectorAll(".edu-scenario-tab").forEach((btn) => {
      btn.addEventListener("click", () => drawScenario(btn.dataset.sc));
    });
    drawScenario("impugnacao");
  }

  global.VeritaxaGraph = {
    renderContractGraph,
    renderImpugnacaoGraph,
    renderBatchGraph,
    renderSuperGraph,
    renderEcosystemGraph,
    renderDidacticAnatomyExplorer,
  };
})(window);
