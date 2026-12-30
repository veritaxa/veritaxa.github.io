/**
 * VERITAXA — Leitor Inteligente de CCB / Contrato Bancário (100% Client-Side LGPD)
 * Extrai automaticamente valor financiado, parcela, prazo, data, taxa declarada e tarifas/seguros embutidos
 * de arquivos PDF (carregando pdf.js sob demanda no navegador) ou texto colado.
 * Nenhum dado ou arquivo jamais sai do dispositivo do usuário.
 */
(function (global) {
  "use strict";

  const PDFJS_CDN = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
  const PDFJS_WORKER = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  let pdfJsPromise = null;

  function loadPdfJs() {
    if (global.pdfjsLib) return Promise.resolve(global.pdfjsLib);
    if (!pdfJsPromise) {
      pdfJsPromise = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = PDFJS_CDN;
        s.async = true;
        s.onload = () => {
          if (global.pdfjsLib) {
            global.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
            resolve(global.pdfjsLib);
          } else {
            reject(new Error("pdf.js não inicializou."));
          }
        };
        s.onerror = () => reject(new Error("Falha ao carregar leitor de PDF."));
        document.head.appendChild(s);
      });
    }
    return pdfJsPromise;
  }

  async function extractTextFromPdfFile(file) {
    const pdfjsLib = await loadPdfJs();
    const buf = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
    const maxPages = Math.min(pdf.numPages, 25);
    const chunks = [];
    for (let p = 1; p <= maxPages; p++) {
      const page = await pdf.getPage(p);
      const tc = await page.getTextContent();
      const line = tc.items.map((it) => it.str).join(" ");
      chunks.push(line);
    }
    return chunks.join("\n");
  }

  function parseBrMoney(raw) {
    if (!raw) return null;
    let s = String(raw).replace(/[R\$€£\s]/g, "");
    // Formato brasileiro 30.000,00 -> 30000.00
    if (/,\d{2}$/.test(s)) {
      s = s.replace(/\./g, "").replace(",", ".");
    } else if (/,\d{1,4}$/.test(s) && !s.includes(".")) {
      s = s.replace(",", ".");
    } else {
      s = s.replace(/,/g, "");
    }
    const v = parseFloat(s);
    return isFinite(v) && v > 0 ? v : null;
  }

  function matchFirstMoney(text, patterns) {
    for (const pat of patterns) {
      const m = text.match(pat);
      if (m && m[1]) {
        const val = parseBrMoney(m[1]);
        if (val != null) return val;
      }
    }
    return null;
  }

  function matchFirstNumber(text, patterns, minVal, maxVal) {
    for (const pat of patterns) {
      const m = text.match(pat);
      if (m && m[1]) {
        const v = parseFloat(String(m[1]).replace(",", "."));
        if (isFinite(v) && v >= minVal && v <= maxVal) return v;
      }
    }
    return null;
  }

  function parseCcbText(rawText) {
    const text = String(rawText || "").replace(/\s+/g, " ");
    const out = {
      principal: null,
      netReleased: null,
      installment: null,
      totalInstallments: null,
      declaredRateMonthly: null,
      contractDate: null,
      modalityHint: null,
      fees: {
        seguroPrestamista: 0,
        tarifaAvaliacao: 0,
        registroContrato: 0,
        servicosTerceiros: 0,
        tacTecOutras: 0,
      },
      matchedFields: [],
    };

    const moneyRe = "(?:R\\$|US\\$|\\$)?\\s*([\\d\\.]+,[\\d]{2}|[\\d,]+\\.[\\d]{2}|[\\d]{3,}(?:[.,]\\d{2})?)";

    out.principal = matchFirstMoney(text, [
      new RegExp(`valor\\s+(?:total\\s+)?financiado[^\\d]{0,35}${moneyRe}`, "i"),
      new RegExp(`valor\\s+(?:total\\s+)?do\\s+(?:cr[ée]dito|empr[ée]stimo|contrato)[^\\d]{0,35}${moneyRe}`, "i"),
      new RegExp(`principal\\s+(?:amount|financed)[^\\d]{0,25}${moneyRe}`, "i"),
      new RegExp(`valor\\s+bruto[^\\d]{0,30}${moneyRe}`, "i"),
    ]);
    if (out.principal) out.matchedFields.push(`Valor Financiado: ${out.principal.toFixed(2)}`);

    out.netReleased = matchFirstMoney(text, [
      new RegExp(`valor\\s+l[íi]quido\\s*(?:liberado|creditado|entregue)?[^\\d]{0,35}${moneyRe}`, "i"),
      new RegExp(`valor\\s+liberado[^\\d]{0,35}${moneyRe}`, "i"),
      new RegExp(`net\\s+(?:proceeds|amount\\s+financed)[^\\d]{0,25}${moneyRe}`, "i"),
    ]);

    out.installment = matchFirstMoney(text, [
      new RegExp(`valor\\s+da(?:s)?\\s+(?:parcela|presta[çc][ãa]o)(?:s)?[^\\d]{0,35}${moneyRe}`, "i"),
      new RegExp(`(?:parcela|presta[çc][ãa]o)\\s+mensal[^\\d]{0,35}${moneyRe}`, "i"),
      new RegExp(`\\b\\d{1,3}\\s*(?:parcelas|presta[çc][õo]es|x)\\s+(?:fixas\\s+)?de\\s+${moneyRe}`, "i"),
      new RegExp(`monthly\\s+payment[^\\d]{0,25}${moneyRe}`, "i"),
    ]);
    if (out.installment) out.matchedFields.push(`Parcela: ${out.installment.toFixed(2)}`);

    out.totalInstallments = matchFirstNumber(
      text,
      [
        /(?:prazo|n[úu]mero\s+de\s+(?:parcelas|presta[çc][õo]es)|quantidade\s+de\s+parcelas)[^\d]{0,30}(\d{1,3})\b/i,
        /\bem\s+(\d{1,3})\s*(?:parcelas|presta[çc][õo]es|meses)\b/i,
        /\b(\d{1,3})\s*x\s*(?:de\s*)?R\$/i,
        /term[^\d]{0,20}(\d{1,3})\s*months/i,
      ],
      2,
      480
    );
    if (out.totalInstallments) out.matchedFields.push(`Prazo: ${out.totalInstallments} meses`);

    out.declaredRateMonthly = matchFirstNumber(
      text,
      [
        /taxa\s+de\s+juros\s+(?:efetiva\s+|nominal\s+)?mensal[^\d]{0,30}(\d{1,2}[.,]\d{1,4})\s*%/i,
        /juros\s+(?:ao\s+m[êe]s|mensais)[^\d]{0,25}(\d{1,2}[.,]\d{1,4})\s*%/i,
        /(\d{1,2}[.,]\d{1,4})\s*%\s*a\.?\s*m\.?/i,
      ],
      0.1,
      30.0
    );
    if (out.declaredRateMonthly) out.matchedFields.push(`Taxa Declarada: ${out.declaredRateMonthly}% a.m.`);

    // Data da contratação (DD/MM/YYYY ou YYYY-MM-DD)
    const dateBr = text.match(/(?:data\s+(?:da\s+contrata[çc][ãa]o|de\s+emiss[ãa]o|do\s+contrato|de\s+assinatura|da\s+opera[çc][ãa]o)[^\d]{0,25})?(\d{2})\/(\d{2})\/(20[12]\d)/i);
    if (dateBr) {
      const mm = parseInt(dateBr[2], 10);
      if (mm >= 1 && mm <= 12) {
        out.contractDate = `${dateBr[3]}-${dateBr[2]}`;
        out.matchedFields.push(`Data-Base: ${out.contractDate}`);
      }
    }

    // Tarifas e Seguros Embutidos (Temas STJ 972, 958, 618)
    const seg = matchFirstMoney(text, [
      new RegExp(`seguro\\s+(?:prestamista|prote[çc][ãa]o\\s+financeira|vida|cr[ée]dito)[^\\d]{0,35}${moneyRe}`, "i"),
      new RegExp(`credit\\s+insurance[^\\d]{0,25}${moneyRe}`, "i"),
    ]);
    if (seg) { out.fees.seguroPrestamista = seg; out.matchedFields.push(`Seguro Prestamista: ${seg.toFixed(2)}`); }

    const aval = matchFirstMoney(text, [
      new RegExp(`tarifa\\s+de\\s+avalia[çc][ãa]o[^\\d]{0,35}${moneyRe}`, "i"),
      new RegExp(`avalia[çc][ãa]o\\s+do\\s+bem[^\\d]{0,35}${moneyRe}`, "i"),
    ]);
    if (aval) { out.fees.tarifaAvaliacao = aval; out.matchedFields.push(`Tarifa Avaliação: ${aval.toFixed(2)}`); }

    const reg = matchFirstMoney(text, [
      new RegExp(`(?:tarifa\\s+de\\s+)?registro\\s+de\\s+contrato[^\\d]{0,35}${moneyRe}`, "i"),
    ]);
    if (reg) { out.fees.registroContrato = reg; out.matchedFields.push(`Registro Contrato: ${reg.toFixed(2)}`); }

    const terc = matchFirstMoney(text, [
      new RegExp(`servi[çc]os\\s+de\\s+terceiros[^\\d]{0,35}${moneyRe}`, "i"),
      new RegExp(`ressarcimento\\s+de\\s+servi[çc]os[^\\d]{0,35}${moneyRe}`, "i"),
    ]);
    if (terc) { out.fees.servicosTerceiros = terc; out.matchedFields.push(`Serviços Terceiros: ${terc.toFixed(2)}`); }

    const tac = matchFirstMoney(text, [
      new RegExp(`(?:tarifa\\s+de\\s+cadastro|TAC|TEC|origination\\s+fee)[^\\d]{0,30}${moneyRe}`, "i"),
    ]);
    if (tac) { out.fees.tacTecOutras = tac; out.matchedFields.push(`TAC/Cadastro: ${tac.toFixed(2)}`); }

    // Se encontrou valor financiado e valor líquido mas nenhuma tarifa isolada, estima diferença como outras tarifas (respeitando IOF)
    const sumFees =
      out.fees.seguroPrestamista +
      out.fees.tarifaAvaliacao +
      out.fees.registroContrato +
      out.fees.servicosTerceiros +
      out.fees.tacTecOutras;

    if (sumFees === 0 && out.principal && out.netReleased && out.principal > out.netReleased) {
      const diff = Math.round((out.principal - out.netReleased) * 100) / 100;
      if (diff > 10 && diff < out.principal * 0.4) {
        out.fees.tacTecOutras = diff;
        out.matchedFields.push(`Diferença Financiado vs. Líquido: ${diff.toFixed(2)}`);
      }
    }

    // Detecção de modalidade
    const low = text.toLowerCase();
    if (/inss|aposentad|pensionista|benef[íi]cio/.test(low)) out.modalityHint = "consignado_inss";
    else if (/servidor\s+p[úu]blico|siape/.test(low)) out.modalityHint = "consignado_publico";
    else if (/ve[íi]culo|autom[óo]vel|chassi|renavam|aliena[çc][ãa]o\s+fiduci[áa]ria/.test(low)) out.modalityHint = "veiculos_pf";
    else if (/capital\s+de\s+giro|pessoa\s+jur[íi]dica|cnpj/.test(low)) out.modalityHint = "capital_giro_acima_365";
    else if (/imobili[áa]rio|sfh|habitacional|im[óo]vel/.test(low)) out.modalityHint = "imobiliario_sfh";

    return out;
  }

  const SAMPLE_CCB_TEXT = `CÉDULA DE CRÉDITO BANCÁRIO (CCB) — EMPRÉSTIMO CONSIGNADO INSS
Data de Emissão: 14/06/2024
Valor Total Financiado: R$ 32.450,00
Valor Líquido Liberado em Conta: R$ 29.800,00
Seguro Prestamista Proteção Financeira: R$ 1.850,00
Tarifa de Cadastro (TAC): R$ 800,00
Prazo: 84 parcelas fixas de R$ 968,40
Taxa de Juros Mensal Informada: 2,14% a.m.
Modalidade: Crédito Pessoal Consignado Aposentado INSS.`;

  global.VeritaxaCcbParser = {
    extractTextFromPdfFile,
    parseCcbText,
    SAMPLE_CCB_TEXT,
  };
})(window);
