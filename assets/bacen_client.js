/**
 * VERITAXA — Cliente Oficial da API Pública SGS do Banco Central do Brasil (CORS *)
 * Com cache local de 24h e fallback automático para o snapshot auditado bacen_snapshot.json.
 */
(function (global) {
  "use strict";

  const SERIES_CATALOG = {
    consignado_inss: { code: 25468, namePt: "Consignado INSS (Aposentados/Pensionistas)", nameEn: "Payroll Loan — INSS (BCB 25468)", defaultRate: 1.80 },
    consignado_publico: { code: 25467, namePt: "Consignado Setor Público", nameEn: "Payroll Loan — Public Sector (BCB 25467)", defaultRate: 1.78 },
    consignado_privado: { code: 25466, namePt: "Consignado Setor Privado", nameEn: "Payroll Loan — Private Sector (BCB 25466)", defaultRate: 3.71 },
    consignado_total: { code: 25469, namePt: "Consignado Total", nameEn: "Payroll Loan — Total (BCB 25469)", defaultRate: 2.13 },
    pessoal_nao_consignado: { code: 25464, namePt: "Crédito Pessoal Não Consignado", nameEn: "Unsecured Personal Loan (BCB 25464)", defaultRate: 6.79 },
    veiculos_pf: { code: 25471, namePt: "Aquisição de Veículos PF (CDC)", nameEn: "Auto Financing PF (BCB 25471)", defaultRate: 2.03 },
    cheque_especial_pf: { code: 25463, namePt: "Cheque Especial PF", nameEn: "Overdraft PF (BCB 25463)", defaultRate: 7.52 },
    cartao_rotativo_pf: { code: 25477, namePt: "Cartão de Crédito Rotativo PF", nameEn: "Revolving Credit Card (BCB 25477)", defaultRate: 15.31 },
    cartao_parcelado_pf: { code: 25478, namePt: "Cartão de Crédito Parcelado PF", nameEn: "Installment Credit Card (BCB 25478)", defaultRate: 9.28 },
    cartao_total_pf: { code: 25479, namePt: "Cartão de Crédito Total PF", nameEn: "Total Credit Card (BCB 25479)", defaultRate: 5.97 },
    capital_giro_ate_365: { code: 25441, namePt: "Capital de Giro PJ (até 365 dias)", nameEn: "Corporate Working Capital <= 365d (BCB 25441)", defaultRate: 1.89 },
    capital_giro_acima_365: { code: 25442, namePt: "Capital de Giro PJ (acima de 365 dias)", nameEn: "Corporate Working Capital > 365d (BCB 25442)", defaultRate: 1.76 },
    capital_giro_total: { code: 25444, namePt: "Capital de Giro PJ (Total)", nameEn: "Corporate Working Capital Total (BCB 25444)", defaultRate: 1.82 },
    imobiliario_sfh: { code: 25498, namePt: "Financiamento Imobiliário PF — SFH (Taxas Reguladas)", nameEn: "Residential Mortgage — Regulated SFH (BCB 25498)", defaultRate: 0.83 },
    imobiliario_sfi: { code: 25497, namePt: "Financiamento Imobiliário PF — SFI (Taxas de Mercado)", nameEn: "Residential Mortgage — Market SFI (BCB 25497)", defaultRate: 1.13 },
  };

  let snapshotPromise = null;

  function loadSnapshot(assetBase) {
    if (!snapshotPromise) {
      snapshotPromise = fetch(`${assetBase}bacen_snapshot.json`)
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);
    }
    return snapshotPromise;
  }

  function findClosestInMap(ymMap, targetYm) {
    const keys = Object.keys(ymMap || {}).sort();
    if (!keys.length) return null;
    if (ymMap[targetYm] != null) return { rate: ymMap[targetYm], refMonth: targetYm };
    let chosen = keys[0];
    for (const k of keys) {
      if (k <= targetYm) chosen = k;
      else break;
    }
    return { rate: ymMap[chosen], refMonth: chosen };
  }

  async function fetchLiveBacenRate(modalityKey, yearMonth, assetBase) {
    const spec = SERIES_CATALOG[modalityKey] || SERIES_CATALOG.consignado_inss;
    const cacheKey = `veritaxa_sgs_${spec.code}_${yearMonth}`;

    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const obj = JSON.parse(cached);
        if (Date.now() - obj.ts < 24 * 3600 * 1000) {
          return { ...obj.data, source: "live_cache" };
        }
      }
    } catch (_) {}

    // 1. Tenta API Oficial do Banco Central em tempo real (janela de 4 meses até a data alvo)
    try {
      const [yy, mm] = yearMonth.split("-").map((x) => parseInt(x, 10));
      const endDate = new Date(Date.UTC(yy, mm, 0)); // último dia do mês alvo
      const startDate = new Date(Date.UTC(yy, mm - 4, 1));
      const fmt = (d) =>
        `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`;

      const url = `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${spec.code}/dados?formato=json&dataInicial=${fmt(startDate)}&dataFinal=${fmt(endDate)}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5500);
      const resp = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);

      if (resp.ok) {
        const rows = await resp.json();
        if (Array.isArray(rows) && rows.length > 0) {
          const ymMap = {};
          for (const row of rows) {
            const p = String(row.data || "").split("/");
            if (p.length === 3) {
              const ym = `${p[2]}-${p[1].padStart(2, "0")}`;
              const v = parseFloat(String(row.valor).replace(",", "."));
              if (!isNaN(v)) ymMap[ym] = v;
            }
          }
          const found = findClosestInMap(ymMap, yearMonth);
          if (found) {
            const result = {
              code: spec.code,
              modalityKey,
              rate: found.rate,
              refMonth: found.refMonth,
              source: "live_api",
            };
            try {
              localStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), data: result }));
            } catch (_) {}
            return result;
          }
        }
      }
    } catch (_) {
      // Fallback silencioso para snapshot local auditado
    }

    // 2. Fallback automático para snapshot local oficial (10 anos reais pré-carregados)
    const snap = await loadSnapshot(assetBase);
    const seriesObj = snap && snap.series && snap.series[modalityKey];
    if (seriesObj && seriesObj.values) {
      const found = findClosestInMap(seriesObj.values, yearMonth);
      if (found) {
        return {
          code: spec.code,
          modalityKey,
          rate: found.rate,
          refMonth: found.refMonth,
          source: "snapshot",
        };
      }
    }

    return {
      code: spec.code,
      modalityKey,
      rate: spec.defaultRate,
      refMonth: "2026-11",
      source: "default",
    };
  }

  global.VeritaxaBacen = {
    SERIES_CATALOG,
    fetchLiveBacenRate,
  };
})(window);
