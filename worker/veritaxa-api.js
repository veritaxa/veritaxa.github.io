/**
 * VERITAXA v3.1 Billing, License, Signed Consent Audit & Hybrid-AI API — Cloudflare Worker + KV (R$ 0/mês)
 * - 100% Paid Suite (9 SKUs: 3 R$ 2,00 symbolic demos + 5 suite tiers + 1 BLACK-exclusive Signed Expert Report add-on)
 * - Mandatory Electronic Signature & Consent Term validation (server-side enforced + SHA-256 5-year audit trail in KV)
 * - 7-day withdrawal policy strictly for VERITAXA BLACK (Mensal/Anual); immediate-consumption digital rules for other SKUs
 * - BLACK subscription enforcement on `laudo_perito_black` (R$ 274 promo / R$ 574 regular)
 * - Direct Expert Hiring metadata exposed at R$ 574/h (VHTE — COFECON, contact-only)
 */

const ALLOWED_ORIGINS = new Set([
  "https://veritaxa.pages.dev",
  "https://veritaxa.github.io",
  "http://localhost:8000",
  "http://127.0.0.1:8000",
]);

const CONSENT_TERM_VERSION = "VTX-TERMO-2026-V1";
const CONSENT_TTL_SECONDS = 157680000; // 5 anos (art. 27 CDC)

const DEMO_MODULES = ["demo_impugnacao", "demo_contrato", "demo_super"];
const ALL_MODULES = ["contract", "rmc", "super", "benford", "batch", "impugnacao", "graph"];
const BLACK_ALL_MODULES = [...ALL_MODULES, ...DEMO_MODULES, "black_perks"];

/**
 * Tabela central de preços v3.1 (Fonte única da verdade no servidor).
 */
const PRICING_CONFIG = {
  zeroFreeTier: true,
  promoActive: true,
  consentTermVersion: CONSENT_TERM_VERSION,
  promoLabelPt: "Oferta de Inauguração — Preço Fundador (30 dias)",
  promoLabelEn: "Launch Offer — Founder Pricing (30 days)",
  promoEndsAt: "2027-01-29T23:59:59-03:00",
  directExpertHiring: {
    hourlyRateBrl: 574.00,
    basisPt: "Valor-piso da Hora de Trabalho do Economista (VHTE), corrigido anualmente por Portaria específica do Conselho Federal de Economia (COFECON).",
    basisEn: "Economist Minimum Hourly Fee (VHTE), adjusted annually by official Ordinance of Brazil's Federal Council of Economics (COFECON).",
    contactOnly: true,
    email: "peritojudicialfinanceiro@gmail.com",
    whatsappDigits: "5561983555185",
    whatsappDisplayPt: "(61) 98355-5185",
    whatsappDisplayEn: "+55 (61) 98355-5185",
  },
  plans: {
    demo_impugnacao: {
      id: "demo_impugnacao",
      category: "demo",
      namePt: "Demonstração: Impugnação Art. 525 CPC",
      nameEn: "Demo: Calculation Challenge (Art. 525)",
      badgePt: "Taxa Simbólica Administrativa • 24h",
      badgeEn: "Symbolic Admin Fee • 24h",
      price: 2.00,
      regularPrice: 2.00,
      currency: "BRL",
      durationSeconds: 86400,
      refundable7d: false,
      durationLabelPt: "24h: Amostra real (caso fictício) com Grafo, Matriz e Excel aberto",
      durationLabelEn: "24h: Real sample (fictitious case) with Graph, Matrix & Open Excel",
      entitlements: ["demo_impugnacao"],
      description: "VERITAXA — Taxa Simbólica de Demonstração: Impugnação de Cálculos Art. 525 CPC (24h)",
    },
    demo_contrato: {
      id: "demo_contrato",
      category: "demo",
      namePt: "Demonstração: Auditoria Bancária & BACEN",
      nameEn: "Demo: Loan & Central Bank Audit",
      badgePt: "Taxa Simbólica Administrativa • 24h",
      badgeEn: "Symbolic Admin Fee • 24h",
      price: 2.00,
      regularPrice: 2.00,
      currency: "BRL",
      durationSeconds: 86400,
      refundable7d: false,
      durationLabelPt: "24h: Amostra real Consignado SGS 25468, Efeito Cascata STJ e Excel",
      durationLabelEn: "24h: Real Loan Audit sample, Fee Cascade & 3-Tab Open Excel",
      entitlements: ["demo_contrato"],
      description: "VERITAXA — Taxa Simbólica de Demonstração: Auditoria de Contrato & BACEN (24h)",
    },
    demo_super: {
      id: "demo_super",
      category: "demo",
      namePt: "Demonstração: Superendividamento (60m)",
      nameEn: "Demo: Over-Indebtedness Plan (60m)",
      badgePt: "Taxa Simbólica Administrativa • 24h",
      badgeEn: "Symbolic Admin Fee • 24h",
      price: 2.00,
      regularPrice: 2.00,
      currency: "BRL",
      durationSeconds: 86400,
      refundable7d: false,
      durationLabelPt: "24h: Amostra real Plano 60m, Grafo Familiar e Rateio Pari Passu",
      durationLabelEn: "24h: Real 60m Debt Plan sample, Family Graph & Pro-Rata Excel",
      entitlements: ["demo_super"],
      description: "VERITAXA — Taxa Simbólica de Demonstração: Plano de Superendividamento 60m (24h)",
    },
    pass24h: {
      id: "pass24h",
      category: "suite",
      namePt: "Passe Individual 24h",
      nameEn: "24h Individual Pass",
      badgePt: "Consumo Imediato • Sem Assinatura",
      badgeEn: "Instant Consumption • 24h",
      price: 29.90,
      regularPrice: 49.90,
      currency: "BRL",
      durationSeconds: 86400,
      refundable7d: false,
      durationLabelPt: "24h: Contratos, RMC, Superendiv., Benford + Grafo (sem reembolso pós-liberação)",
      durationLabelEn: "24h: Loans, RMC, Debt Plan, Benford + Graph (instant digital delivery)",
      entitlements: ["contract", "rmc", "super", "benford", "graph"],
      description: "VERITAXA — Passe Individual 24h (Perícia Bancária, Superendividamento, Grafo e Exportações)",
    },
    pro_lote: {
      id: "pro_lote",
      category: "suite",
      namePt: "PRO Lote & Recorrência",
      nameEn: "PRO Law Firm Batch",
      badgePt: "Escritórios • Consumo Imediato 30d",
      badgeEn: "Law Firms • 30-Day Batch",
      price: 59.90,
      regularPrice: 119.90,
      currency: "BRL",
      durationSeconds: 2678400,
      refundable7d: false,
      durationLabelPt: "30 dias: Revisão & Superendiv. em Lote + Petição + Grafo",
      durationLabelEn: "30 days: Law Firm Batch Audit + Integrated Brief + Graph",
      entitlements: ["contract", "rmc", "super", "benford", "batch", "graph"],
      description: "VERITAXA PRO Lote — 30 dias de Revisão Bancária e Superendividamento em Lote + Petição Integrada",
    },
    impugnacao: {
      id: "impugnacao",
      category: "suite",
      namePt: "Impugnação de Cálculos PRO",
      nameEn: "Calculation Challenge PRO (AI)",
      badgePt: "Carro-Chefe • Consumo Imediato 48h",
      badgeEn: "Flagship • 48h AI Audit",
      price: 97.00,
      regularPrice: 197.00,
      currency: "BRL",
      durationSeconds: 172800,
      refundable7d: false,
      durationLabelPt: "48h: Sentença x Laudo (IA) + Excesso Art. 525 + Grafo",
      durationLabelEn: "48h: Judgment vs. Claim (AI) + Excess Audit + Graph",
      entitlements: ["impugnacao", "graph"],
      description: "VERITAXA Impugnação PRO — Auditoria Sentença x Laudo/Cálculo com IA + Excesso de Execução + Grafo (48h)",
    },
    black_mensal: {
      id: "black_mensal",
      category: "suite",
      namePt: "VERITAXA BLACK Mensal",
      nameEn: "VERITAXA BLACK Monthly",
      badgePt: "Garantia 7 Dias • Demos Inclusas + Add-on Laudo",
      badgeEn: "7-Day Refund Guarantee • All Demos + Expert Add-on",
      price: 149.90,
      regularPrice: 279.90,
      currency: "BRL",
      durationSeconds: 2678400,
      refundable7d: true,
      durationLabelPt: "30 dias: Acesso Total + 7 dias desistência + direito ao Laudo Assinado (R$ 274)",
      durationLabelEn: "30 days: Full Suite + 7-day refund right + Signed Expert Report add-on (R$ 274)",
      entitlements: BLACK_ALL_MODULES,
      description: "VERITAXA BLACK Mensal — Acesso Total Ilimitado + Garantia 7 Dias + Demos Inclusas",
    },
    black_anual: {
      id: "black_anual",
      category: "suite",
      namePt: "VERITAXA BLACK Anual",
      nameEn: "VERITAXA BLACK Annual",
      badgePt: "Garantia 7 Dias • R$ 83,08/mês + Add-on Laudo",
      badgeEn: "7-Day Refund • Best Annual + Expert Add-on",
      price: 997.00,
      regularPrice: 1797.00,
      currency: "BRL",
      durationSeconds: 31622400,
      refundable7d: true,
      durationLabelPt: "12 meses: Acesso Total + 7 dias desistência + direito ao Laudo Assinado (R$ 274)",
      durationLabelEn: "12 months: Unlimited Suite + 7-day refund + Signed Expert Report add-on (R$ 274)",
      entitlements: BLACK_ALL_MODULES,
      description: "VERITAXA BLACK Anual — 12 meses de Acesso Total Ilimitado + Garantia 7 Dias + Demos Inclusas",
    },
    laudo_perito_black: {
      id: "laudo_perito_black",
      category: "black_addon",
      requiresBlack: true,
      namePt: "Laudo Técnico Assinado pelo Perito (Exclusivo BLACK)",
      nameEn: "Signed Forensic Expert Report (BLACK Exclusive)",
      badgePt: "Exclusivo BLACK • Assinatura Digital do Perito",
      badgeEn: "BLACK Exclusive • Digitally Signed by Expert",
      price: 274.00,
      regularPrice: 574.00,
      currency: "BRL",
      durationSeconds: 2678400,
      refundable7d: false,
      durationLabelPt: "1 Laudo Técnico do caso concreto com assinatura digital (CORECON-DF 6642 / CNPEF 1133)",
      durationLabelEn: "1 Concrete-Case Technical Report digitally signed by licensed Forensic Economist",
      entitlements: ["laudo_perito_black"],
      description: "VERITAXA BLACK Add-on — Laudo Técnico de Caso Concreto com Assinatura Digital do Perito",
    },
  },
};

function corsHeaders(request) {
  const origin = request.headers.get("Origin") || "";
  const allow = ALLOWED_ORIGINS.has(origin) ? origin : "https://veritaxa.pages.dev";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Veritaxa-Code",
    "Vary": "Origin",
  };
}

function jsonResponse(request, data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(request) },
  });
}

function generateAccessCode(prefix = "VTX") {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  let raw = "";
  for (let i = 0; i < 12; i++) raw += alphabet[bytes[i] % alphabet.length];
  return `${prefix}-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

async function sha256Hex(str) {
  const enc = new TextEncoder();
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(str));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function isValidCpfCnpj(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length !== 11 && digits.length !== 14) return false;
  if (/^(\d)\1+$/.test(digits)) return false;
  if (digits.length === 11) {
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += Number(digits[i]) * (10 - i);
    let d1 = (sum * 10) % 11;
    if (d1 === 10) d1 = 0;
    if (d1 !== Number(digits[9])) return false;
    sum = 0;
    for (let i = 0; i < 10; i++) sum += Number(digits[i]) * (11 - i);
    let d2 = (sum * 10) % 11;
    if (d2 === 10) d2 = 0;
    return d2 === Number(digits[10]);
  }
  const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const w2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  let s1 = 0;
  for (let i = 0; i < 12; i++) s1 += Number(digits[i]) * w1[i];
  const r1 = s1 % 11 < 2 ? 0 : 11 - (s1 % 11);
  if (r1 !== Number(digits[12])) return false;
  let s2 = 0;
  for (let i = 0; i < 13; i++) s2 += Number(digits[i]) * w2[i];
  const r2 = s2 % 11 < 2 ? 0 : 11 - (s2 % 11);
  return r2 === Number(digits[13]);
}

async function signCode(code, expiresAt, secret) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret || "veritaxa-fallback"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(`${code}:${expiresAt}`));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 24);
}

function resolvePlanEntitlements(planId, storedEntitlements) {
  if (Array.isArray(storedEntitlements) && storedEntitlements.length > 0) return storedEntitlements;
  const pl = PRICING_CONFIG.plans[planId];
  if (pl && Array.isArray(pl.entitlements)) return pl.entitlements;
  return ["contract", "rmc", "super", "benford", "graph"];
}

async function validateLicenseCode(env, rawCode) {
  const code = String(rawCode || "").trim().toUpperCase();
  if (!/^VTX-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) {
    return { valid: false, reason: "INVALID_FORMAT" };
  }
  const raw = await env.VERITAXA_LICENSES.get(`code:${code}`);
  if (!raw) return { valid: false, reason: "NOT_FOUND_OR_EXPIRED" };
  const rec = JSON.parse(raw);
  if (!rec.expiresAt || Date.now() > rec.expiresAt) return { valid: false, reason: "EXPIRED" };
  const expectedSig = await signCode(rec.code, rec.expiresAt, env.LICENSE_SIGNING_SECRET);
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(String(rec.sig || ""))),
    crypto.subtle.digest("SHA-256", enc.encode(expectedSig)),
  ]);
  if (!crypto.subtle.timingSafeEqual(a, b)) return { valid: false, reason: "SIGNATURE_MISMATCH" };
  const ents = resolvePlanEntitlements(rec.planId, rec.entitlements);
  const isBlack = rec.planId === "black_mensal" || rec.planId === "black_anual";
  return {
    valid: true,
    code: rec.code,
    planId: rec.planId,
    planName: rec.planName,
    isBlack,
    expiresAt: rec.expiresAt,
    entitlements: isBlack ? [...new Set([...ents, ...DEMO_MODULES, "black_perks"])] : ents,
  };
}

async function issueLicenseForOrder(env, order, mpPaymentId) {
  if (order.status === "approved" && order.accessCode) return order;
  const plan = PRICING_CONFIG.plans[order.planId];
  if (!plan) throw new Error("Invalid plan on order");

  const accessCode = generateAccessCode("VTX");
  const expiresAt = Date.now() + plan.durationSeconds * 1000;
  const sig = await signCode(accessCode, expiresAt, env.LICENSE_SIGNING_SECRET);

  const licenseRecord = {
    code: accessCode,
    planId: plan.id,
    planName: plan.namePt,
    entitlements: plan.entitlements,
    orderId: order.orderId,
    mpPaymentId: String(mpPaymentId || order.mpPaymentId || ""),
    email: order.email || "",
    consentHash: order.consentHash || "",
    issuedAt: Date.now(),
    expiresAt,
    sig,
  };

  await env.VERITAXA_LICENSES.put(`code:${accessCode}`, JSON.stringify(licenseRecord), {
    expirationTtl: plan.durationSeconds + 3600,
  });

  const updatedOrder = {
    ...order,
    status: "approved",
    mpPaymentId: String(mpPaymentId || order.mpPaymentId || ""),
    accessCode,
    entitlements: plan.entitlements,
    expiresAt,
    approvedAt: Date.now(),
  };

  await env.VERITAXA_LICENSES.put(`order:${order.orderId}`, JSON.stringify(updatedOrder), {
    expirationTtl: Math.max(86400 * 7, plan.durationSeconds),
  });

  console.log(JSON.stringify({ event: "license_issued", orderId: order.orderId, planId: plan.id, mpPaymentId, consentHash: order.consentHash || "" }));
  return updatedOrder;
}

async function fetchMpPayment(env, paymentId) {
  const resp = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Bearer ${env.MP_ACCESS_TOKEN}` },
  });
  if (!resp.ok) return null;
  return resp.json();
}

async function searchMpPaymentByOrder(env, orderId) {
  const url = `https://api.mercadopago.com/v1/payments/search?external_reference=${encodeURIComponent(orderId)}&sort=date_created&criteria=desc&limit=5`;
  const resp = await fetch(url, {
    headers: { Authorization: `Bearer ${env.MP_ACCESS_TOKEN}` },
  });
  if (!resp.ok) return null;
  const data = await resp.json();
  const list = Array.isArray(data.results) ? data.results : [];
  return list.find((p) => p.status === "approved") || list[0] || null;
}

async function handleCheckout(request, env, workerOrigin) {
  if (!env.MP_ACCESS_TOKEN) {
    return jsonResponse(request, { error: "PAYMENT_GATEWAY_NOT_CONFIGURED", message: "Gateway Mercado Pago aguardando token de produção." }, 503);
  }
  let body;
  try { body = await request.json(); } catch { return jsonResponse(request, { error: "INVALID_JSON" }, 400); }

  const plan = PRICING_CONFIG.plans[body.planId];
  if (!plan) return jsonResponse(request, { error: "INVALID_PLAN", message: "Plano inválido." }, 400);

  // 1) Validação obrigatória de assinatura eletrônica no Termo de Consentimento (servidor)
  const consent = body.consent || {};
  const signerName = String(consent.signerName || "").trim();
  const signerDocDigits = String(consent.signerDoc || "").replace(/\D/g, "");
  const termVersion = String(consent.termVersion || "").trim();
  if (!consent.accepted || signerName.length < 5 || !signerName.includes(" ") || !isValidCpfCnpj(signerDocDigits) || termVersion !== CONSENT_TERM_VERSION) {
    return jsonResponse(
      request,
      {
        error: "CONSENT_REQUIRED",
        message: "Assinatura eletrônica obrigatória no Termo de Consentimento (informe Nome Completo, CPF/CNPJ válido e marque o aceite antes de prosseguir).",
      },
      400
    );
  }

  // 2) Se for Add-on Exclusivo BLACK (Laudo Técnico Assinado pelo Perito), exigir assinatura BLACK ativa
  let validatedBlackCode = "";
  if (plan.requiresBlack) {
    const blackCodeInput = String(body.blackCode || request.headers.get("X-Veritaxa-Code") || "").trim().toUpperCase();
    const blackLic = await validateLicenseCode(env, blackCodeInput);
    if (!blackLic.valid || !blackLic.isBlack) {
      return jsonResponse(
        request,
        {
          error: "BLACK_SUBSCRIPTION_REQUIRED",
          message: "O Laudo Técnico Assinado pelo Perito (R$ 274 na promoção / R$ 574 normal) é exclusivo para assinantes ativos do Plano VERITAXA BLACK (Mensal ou Anual). Informe seu código VTX do Plano BLACK ou assine o BLACK primeiro.",
        },
        403
      );
    }
    validatedBlackCode = blackLic.code;
  }

  const method = body.method === "card" ? "card" : "pix";
  const rawEmail = String(body.email || "").trim().toLowerCase();
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail) ? rawEmail : "cliente@veritaxa.pages.dev";
  const orderId = crypto.randomUUID();
  const signedAtIso = new Date().toISOString();
  const clientIp = request.headers.get("CF-Connecting-IP") || "unknown";
  const userAgent = (request.headers.get("User-Agent") || "").slice(0, 220);

  const consentHash = (await sha256Hex(`${orderId}|${termVersion}|${plan.id}|${signerName}|${signerDocDigits}|${email}|${signedAtIso}|${clientIp}`)).slice(0, 32);
  const consentRecord = {
    orderId,
    planId: plan.id,
    amount: plan.price,
    refundable7d: Boolean(plan.refundable7d),
    termVersion,
    signerName,
    signerDocMasked: signerDocDigits.length === 11
      ? `***.${signerDocDigits.slice(3, 6)}.${signerDocDigits.slice(6, 9)}-**`
      : `${signerDocDigits.slice(0, 2)}.***.***/${signerDocDigits.slice(8, 12)}-**`,
    signerDocHash: (await sha256Hex(signerDocDigits)).slice(0, 32),
    email,
    validatedBlackCode,
    signedAtIso,
    clientIp,
    userAgent,
    consentHash,
  };
  await env.VERITAXA_LICENSES.put(`consent_log:${orderId}`, JSON.stringify(consentRecord), {
    expirationTtl: CONSENT_TTL_SECONDS,
  });

  const webhookUrl = `${workerOrigin}/api/webhook/mercadopago`;
  const returnBase = plan.category === "demo" ? "https://veritaxa.pages.dev/demonstracao/" : "https://veritaxa.pages.dev/";

  if (method === "pix") {
    const mpResp = await fetch("https://api.mercadopago.com/v1/payments", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.MP_ACCESS_TOKEN}`,
        "Content-Type": "application/json",
        "X-Idempotency-Key": orderId,
      },
      body: JSON.stringify({
        transaction_amount: Number(plan.price.toFixed(2)),
        description: plan.description,
        payment_method_id: "pix",
        external_reference: orderId,
        notification_url: webhookUrl,
        payer: {
          email,
          first_name: signerName.split(" ")[0],
          last_name: signerName.split(" ").slice(1).join(" "),
          identification: { type: signerDocDigits.length === 11 ? "CPF" : "CNPJ", number: signerDocDigits },
        },
      }),
    });
    const mpData = await mpResp.json();
    if (!mpResp.ok) {
      console.error(JSON.stringify({ event: "mp_pix_error", status: mpResp.status, message: mpData.message }));
      return jsonResponse(request, { error: "MP_PIX_FAILED", detail: mpData.message || "Falha ao gerar Pix." }, 502);
    }
    const txData = (mpData.point_of_interaction && mpData.point_of_interaction.transaction_data) || {};
    const orderRecord = {
      orderId, planId: plan.id, amount: plan.price, method: "pix", email,
      consentHash, signerName, validatedBlackCode,
      status: "pending", mpPaymentId: String(mpData.id), createdAt: Date.now(),
    };
    await env.VERITAXA_LICENSES.put(`order:${orderId}`, JSON.stringify(orderRecord), { expirationTtl: 86400 * 7 });
    return jsonResponse(request, {
      orderId, paymentId: String(mpData.id), method: "pix", planId: plan.id,
      planName: plan.namePt, amount: plan.price, status: mpData.status || "pending",
      consentHash, consentSignedAt: signedAtIso,
      qrCode: txData.qr_code || "", qrCodeBase64: txData.qr_code_base64 || "", ticketUrl: txData.ticket_url || "",
    });
  }

  const mpResp = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.MP_ACCESS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      items: [{ id: plan.id, title: plan.namePt, description: plan.description, quantity: 1, currency_id: "BRL", unit_price: Number(plan.price.toFixed(2)) }],
      payer: { email, name: signerName },
      external_reference: orderId,
      notification_url: webhookUrl,
      back_urls: {
        success: `${returnBase}?mp_order=${orderId}`,
        pending: `${returnBase}?mp_order=${orderId}`,
        failure: `${returnBase}?mp_failed=1`,
      },
      auto_return: "approved",
      statement_descriptor: "VERITAXA",
    }),
  });
  const mpData = await mpResp.json();
  if (!mpResp.ok || !mpData.init_point) {
    console.error(JSON.stringify({ event: "mp_pref_error", status: mpResp.status, message: mpData.message }));
    return jsonResponse(request, { error: "MP_CHECKOUT_FAILED", detail: mpData.message || "Falha ao criar checkout." }, 502);
  }
  const orderRecord = {
    orderId, planId: plan.id, amount: plan.price, method: "card", email,
    consentHash, signerName, validatedBlackCode,
    status: "pending", mpPreferenceId: String(mpData.id || ""), createdAt: Date.now(),
  };
  await env.VERITAXA_LICENSES.put(`order:${orderId}`, JSON.stringify(orderRecord), { expirationTtl: 86400 * 7 });
  return jsonResponse(request, {
    orderId, method: "card", planId: plan.id, planName: plan.namePt, amount: plan.price,
    consentHash, consentSignedAt: signedAtIso, checkoutUrl: mpData.init_point,
  });
}

async function handleOrderStatus(request, env, url) {
  const orderId = (url.searchParams.get("orderId") || "").trim();
  if (!orderId) return jsonResponse(request, { error: "MISSING_ORDER_ID" }, 400);
  const raw = await env.VERITAXA_LICENSES.get(`order:${orderId}`);
  if (!raw) return jsonResponse(request, { error: "ORDER_NOT_FOUND" }, 404);
  let order = JSON.parse(raw);
  if (order.status === "approved" && order.accessCode) {
    return jsonResponse(request, {
      orderId: order.orderId, status: "approved", planId: order.planId,
      accessCode: order.accessCode, consentHash: order.consentHash || "",
      entitlements: resolvePlanEntitlements(order.planId, order.entitlements), expiresAt: order.expiresAt,
    });
  }
  if (env.MP_ACCESS_TOKEN) {
    const mpPayment = order.mpPaymentId ? await fetchMpPayment(env, order.mpPaymentId) : await searchMpPaymentByOrder(env, orderId);
    if (mpPayment && mpPayment.status === "approved" && Number(mpPayment.transaction_amount || 0) >= order.amount - 0.01) {
      order = await issueLicenseForOrder(env, order, mpPayment.id);
      return jsonResponse(request, {
        orderId: order.orderId, status: "approved", planId: order.planId,
        accessCode: order.accessCode, consentHash: order.consentHash || "",
        entitlements: resolvePlanEntitlements(order.planId, order.entitlements), expiresAt: order.expiresAt,
      });
    }
  }
  return jsonResponse(request, { orderId: order.orderId, status: order.status || "pending", planId: order.planId });
}

async function handleWebhook(request, env) {
  if (!env.MP_ACCESS_TOKEN) return new Response("OK", { status: 200 });
  const url = new URL(request.url);
  let body = {};
  try { body = await request.json(); } catch { body = {}; }
  const paymentId = (body.data && body.data.id) || url.searchParams.get("data.id") || url.searchParams.get("id") || null;
  if (!paymentId) return new Response("OK", { status: 200 });
  const mpPayment = await fetchMpPayment(env, paymentId);
  if (!mpPayment || mpPayment.status !== "approved" || !mpPayment.external_reference) return new Response("OK", { status: 200 });
  const raw = await env.VERITAXA_LICENSES.get(`order:${mpPayment.external_reference}`);
  if (!raw) return new Response("OK", { status: 200 });
  const order = JSON.parse(raw);
  if (Number(mpPayment.transaction_amount || 0) >= order.amount - 0.01) {
    await issueLicenseForOrder(env, order, mpPayment.id);
  }
  return new Response("OK", { status: 200 });
}

async function handleAiImpugnacao(request, env) {
  let body;
  try { body = await request.json(); } catch { return jsonResponse(request, { error: "INVALID_JSON" }, 400); }

  const rawCode = request.headers.get("X-Veritaxa-Code") || body.code || "";
  const lic = await validateLicenseCode(env, rawCode);
  if (!lic.valid) return jsonResponse(request, { error: "UNAUTHORIZED", reason: lic.reason }, 401);
  if (!lic.entitlements.includes("impugnacao")) {
    return jsonResponse(request, { error: "PLAN_UPGRADE_REQUIRED", requiredModule: "impugnacao" }, 403);
  }

  if (!env.GEMINI_API_KEY) {
    return jsonResponse(request, { ok: true, mode: "deterministic_fallback", reason: "GEMINI_NOT_CONFIGURED" }, 200);
  }

  const today = new Date().toISOString().slice(0, 10);
  const rlKey = `rl:imp:${lic.code}:${today}`;
  const used = parseInt((await env.VERITAXA_LICENSES.get(rlKey)) || "0", 10);
  if (used >= 30) {
    return jsonResponse(request, { ok: true, mode: "deterministic_fallback", reason: "DAILY_AI_QUOTA_REACHED" }, 200);
  }

  const audit = body.audit || {};
  const isEnReq = body.lang === "en";
  const sentenceExcerpt = String(body.sentenceExcerpt || "").slice(0, 3500);
  const calcExcerpt = String(body.calcExcerpt || "").slice(0, 3500);

  const prompt = isEnReq
    ? `You are a legal-financial technical drafter specializing in Court Judgment Calculation Challenges and Forensic Report Rebuttals.

STRICT RULES (ZERO HALLUCINATION):
1. USE THE EXACT VERIFIED NUMERICAL FIGURES BELOW — NEVER invent, alter, or re-round any numbers.
2. Structure the brief in crisp, formal legal English ready for counsel review:
   - I. SUMMARY OF JUDICIAL MANDATE AND EXCESS EXECUTION (claimed total, undisputed judgment value, exact overcharge amount and %);
   - II. TECHNICAL-MATHEMATICAL DIVERGENCES DETECTED (numbered subsection for each audited divergence with technical rationale);
   - III. CONSOLIDATED SUMMARY TABLE (Claimed vs. Due vs. Excess);
   - IV. FORMAL REQUESTS AND SUPPLEMENTAL EXPERT QUESTIONS.
3. End with a brief notice stating this draft was automatically generated by VERITAXA software for review and filing exclusively by licensed counsel.

AUDITED DATA (DETERMINISTIC MATHEMATICAL TRUTH):
${JSON.stringify(audit, null, 2)}

COURT JUDGMENT EXCERPT:
${sentenceExcerpt || "(Parameters entered manually by counsel)"}

OPPOSING CALCULATION / REPORT EXCERPT:
${calcExcerpt || "(Parameters entered manually by counsel)"}`
    : `Você é um redator técnico-jurídico brasileiro especializado em Impugnação ao Cumprimento de Sentença (art. 525, § 1º, V e § 4º do CPC) e Manifestação sobre Laudo Pericial Contábil/Bancário (art. 477, § 1º do CPC).

REGRAS ESTRITAS (ZERO ALUCINAÇÃO):
1. USE EXATAMENTE OS VALORES NUMÉRICOS VERIFICADOS ABAIXO — JAMAIS invente, altere ou arredonde cifras diferentes das auditadas.
2. Estruture a peça em português forense elegante e objetivo, pronta para revisão e protocolo pelo advogado:
   - I. SÍNTESE DO COMANDO JUDICIAL E DO EXCESSO DE EXECUÇÃO (art. 525, § 4º, CPC — valor impugnado, valor incontroverso e excesso apurado em R$ e %);
   - II. DAS DIVERGÊNCIAS TÉCNICO-MATEMÁTICAS DETECTADAS (um subtópico numerado para cada divergência real listada, com fundamentação técnica e jurisprudência aplicável do STJ — ex.: Tema 27, Súmula 472, Temas 958/972/618, ofensa à coisa julgada art. 502 CPC);
   - III. QUADRO DEMONSTRATIVO CONSOLIDADO (Valor Cobrado x Valor Devido x Excesso);
   - IV. REQUERIMENTOS FINAIS E QUESITOS SUPLEMENTARES AO PERITO.
3. Ao final, inclua uma nota curta informando tratar-se de minuta automatizada gerada pelo software VERITAXA para revisão e subscrição exclusiva pelo(a) advogado(a).

DADOS AUDITADOS (VERDADE MATEMÁTICA DETERMINÍSTICA):
${JSON.stringify(audit, null, 2)}

TRECHO DA SENTENÇA / TÍTULO JUDICIAL:
${sentenceExcerpt || "(Parâmetros informados manualmente pelo advogado)"}

TRECHO DO LAUDO / CÁLCULO IMPUGNADO:
${calcExcerpt || "(Parâmetros informados manualmente pelo advogado)"}`;

  const models = ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash"];
  for (const model of models) {
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": env.GEMINI_API_KEY,
          },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.2, maxOutputTokens: 2800 },
          }),
        }
      );
      if (!resp.ok) continue;
      const data = await resp.json();
      const text =
        data &&
        data.candidates &&
        data.candidates[0] &&
        data.candidates[0].content &&
        data.candidates[0].content.parts &&
        data.candidates[0].content.parts.map((p) => p.text || "").join("\n").trim();
      if (text && text.length > 150) {
        await env.VERITAXA_LICENSES.put(rlKey, String(used + 1), { expirationTtl: 86400 });
        return jsonResponse(request, { ok: true, mode: "gemini_hybrid", model, text, remainingDailyAi: 29 - used }, 200);
      }
    } catch (_) {}
  }

  return jsonResponse(request, { ok: true, mode: "deterministic_fallback", reason: "AI_UNAVAILABLE" }, 200);
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(request) });
    const url = new URL(request.url);
    const workerOrigin = `${url.protocol}//${url.host}`;
    try {
      if (request.method === "GET" && (url.pathname === "/api/health" || url.pathname === "/api/pricing")) {
        return jsonResponse(request, {
          ok: true,
          service: "veritaxa-api",
          version: "3.1.0",
          mpConfigured: Boolean(env.MP_ACCESS_TOKEN),
          aiConfigured: Boolean(env.GEMINI_API_KEY),
          pricing: PRICING_CONFIG,
        });
      }
      if (request.method === "POST" && url.pathname === "/api/checkout") return await handleCheckout(request, env, workerOrigin);
      if (request.method === "GET" && url.pathname === "/api/order-status") return await handleOrderStatus(request, env, url);
      if (request.method === "POST" && url.pathname === "/api/webhook/mercadopago") return await handleWebhook(request, env);
      if (request.method === "GET" && url.pathname === "/api/verify-code") {
        const res = await validateLicenseCode(env, url.searchParams.get("code"));
        return jsonResponse(request, res, 200);
      }
      if (request.method === "POST" && url.pathname === "/api/ai/impugnacao") return await handleAiImpugnacao(request, env);
      return jsonResponse(request, { error: "NOT_FOUND" }, 404);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      console.error(JSON.stringify({ event: "unhandled_error", path: url.pathname, error: message }));
      return jsonResponse(request, { error: "INTERNAL_ERROR" }, 500);
    }
  },
};
