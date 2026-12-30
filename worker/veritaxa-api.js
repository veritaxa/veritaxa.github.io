/**
 * VERITAXA Billing & License API — Cloudflare Worker + KV (R$ 0/mês, 100% Self-Service)
 * Integração oficial Mercado Pago API v1 (Pix Transparente + Checkout Pro Cartão)
 * com confirmação automática via Webhook + Polling e emissão de códigos de acesso com TTL.
 */

const ALLOWED_ORIGINS = new Set([
  "https://veritaxa.pages.dev",
  "https://veritaxa.github.io",
  "http://localhost:8000",
  "http://127.0.0.1:8000",
]);

/**
 * Tabela central de preços (fonte única da verdade no servidor).
 * Após os 30 dias da oferta de inauguração, basta ajustar aqui para atualizar todo o site.
 */
const PRICING_CONFIG = {
  promoActive: true,
  promoLabelPt: "Oferta de Inauguração — Preço Fundador (30 dias)",
  promoLabelEn: "Launch Offer — Founder Pricing (30 days)",
  promoEndsAt: "2027-01-29T23:59:59-03:00",
  plans: {
    pass24h: {
      id: "pass24h",
      namePt: "Passe Pericial 24h",
      nameEn: "24h Forensic Pass",
      badgePt: "Avulso • Sem Assinatura",
      badgeEn: "One-Time • No Subscription",
      price: 19.90,
      regularPrice: 39.90,
      currency: "BRL",
      durationSeconds: 86400, // 24 horas
      durationLabelPt: "24 horas de exportações ilimitadas",
      description: "VERITAXA — Passe Pericial 24h (Excel Fórmulas Abertas + PDF + Petição/8 Quesitos + Superendividamento)",
    },
    monthly: {
      id: "monthly",
      namePt: "PRO Mensal Ilimitado",
      nameEn: "PRO Monthly Unlimited",
      badgePt: "Mais Escolhido • 80% abaixo da concorrência",
      badgeEn: "Most Popular",
      price: 39.90,
      regularPrice: 79.90,
      currency: "BRL",
      durationSeconds: 2678400, // 31 dias
      durationLabelPt: "30 dias de acesso PRO ilimitado",
      description: "VERITAXA PRO — 30 dias de acesso ilimitado (Preço Fundador)",
    },
    annual: {
      id: "annual",
      namePt: "PRO Anual Escritório",
      nameEn: "PRO Annual Office",
      badgePt: "Equivale a R$ 24,75/mês",
      badgeEn: "Best Value (12 months)",
      price: 297.00,
      regularPrice: 497.00,
      currency: "BRL",
      durationSeconds: 31622400, // 366 dias
      durationLabelPt: "12 meses de acesso PRO ilimitado",
      description: "VERITAXA PRO Anual — 12 meses de acesso ilimitado (Oferta Fundador)",
    },
  },
};

function corsHeaders(request) {
  const origin = request.headers.get("Origin") || "";
  const allow = ALLOWED_ORIGINS.has(origin) ? origin : "https://veritaxa.pages.dev";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Vary": "Origin",
  };
}

function jsonResponse(request, data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders(request),
    },
  });
}

function generateAccessCode() {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  let raw = "";
  for (let i = 0; i < 12; i++) {
    raw += alphabet[bytes[i] % alphabet.length];
  }
  return `VTX-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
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

async function issueLicenseForOrder(env, order, mpPaymentId) {
  if (order.status === "approved" && order.accessCode) {
    return order;
  }
  const plan = PRICING_CONFIG.plans[order.planId];
  if (!plan) throw new Error("Invalid plan on order");

  const accessCode = generateAccessCode();
  const expiresAt = Date.now() + plan.durationSeconds * 1000;
  const sig = await signCode(accessCode, expiresAt, env.LICENSE_SIGNING_SECRET);

  const licenseRecord = {
    code: accessCode,
    planId: plan.id,
    planName: plan.namePt,
    orderId: order.orderId,
    mpPaymentId: String(mpPaymentId || order.mpPaymentId || ""),
    email: order.email || "",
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
    expiresAt,
    approvedAt: Date.now(),
  };

  await env.VERITAXA_LICENSES.put(`order:${order.orderId}`, JSON.stringify(updatedOrder), {
    expirationTtl: Math.max(86400 * 7, plan.durationSeconds),
  });

  console.log(JSON.stringify({ event: "license_issued", orderId: order.orderId, planId: plan.id, mpPaymentId }));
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
    return jsonResponse(
      request,
      {
        error: "PAYMENT_GATEWAY_NOT_CONFIGURED",
        message: "Gateway Mercado Pago aguardando configuração do token de produção.",
      },
      503
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse(request, { error: "INVALID_JSON" }, 400);
  }

  const plan = PRICING_CONFIG.plans[body.planId];
  if (!plan) {
    return jsonResponse(request, { error: "INVALID_PLAN" }, 400);
  }

  const method = body.method === "card" ? "card" : "pix";
  const rawEmail = String(body.email || "").trim().toLowerCase();
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail) ? rawEmail : "cliente@veritaxa.pages.dev";
  const orderId = crypto.randomUUID();
  const webhookUrl = `${workerOrigin}/api/webhook/mercadopago`;

  if (method === "pix") {
    const mpPayload = {
      transaction_amount: Number(plan.price.toFixed(2)),
      description: plan.description,
      payment_method_id: "pix",
      external_reference: orderId,
      notification_url: webhookUrl,
      payer: { email },
    };

    const mpResp = await fetch("https://api.mercadopago.com/v1/payments", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.MP_ACCESS_TOKEN}`,
        "Content-Type": "application/json",
        "X-Idempotency-Key": orderId,
      },
      body: JSON.stringify(mpPayload),
    });

    const mpData = await mpResp.json();
    if (!mpResp.ok) {
      console.error(JSON.stringify({ event: "mp_pix_error", status: mpResp.status, message: mpData.message }));
      return jsonResponse(request, { error: "MP_PIX_FAILED", detail: mpData.message || "Falha ao gerar Pix." }, 502);
    }

    const txData = (mpData.point_of_interaction && mpData.point_of_interaction.transaction_data) || {};
    const orderRecord = {
      orderId,
      planId: plan.id,
      amount: plan.price,
      method: "pix",
      email,
      status: "pending",
      mpPaymentId: String(mpData.id),
      createdAt: Date.now(),
    };
    await env.VERITAXA_LICENSES.put(`order:${orderId}`, JSON.stringify(orderRecord), { expirationTtl: 86400 * 7 });

    return jsonResponse(request, {
      orderId,
      paymentId: String(mpData.id),
      method: "pix",
      planId: plan.id,
      planName: plan.namePt,
      amount: plan.price,
      status: mpData.status || "pending",
      qrCode: txData.qr_code || "",
      qrCodeBase64: txData.qr_code_base64 || "",
      ticketUrl: txData.ticket_url || "",
    });
  }

  // Checkout Pro (Cartão de Crédito / Débito / Pix)
  const prefPayload = {
    items: [
      {
        id: plan.id,
        title: plan.namePt,
        description: plan.description,
        quantity: 1,
        currency_id: "BRL",
        unit_price: Number(plan.price.toFixed(2)),
      },
    ],
    payer: { email },
    external_reference: orderId,
    notification_url: webhookUrl,
    back_urls: {
      success: `https://veritaxa.pages.dev/?mp_order=${orderId}`,
      pending: `https://veritaxa.pages.dev/?mp_order=${orderId}`,
      failure: `https://veritaxa.pages.dev/?mp_failed=1`,
    },
    auto_return: "approved",
    statement_descriptor: "VERITAXA",
  };

  const mpResp = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.MP_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(prefPayload),
  });

  const mpData = await mpResp.json();
  if (!mpResp.ok || !mpData.init_point) {
    console.error(JSON.stringify({ event: "mp_pref_error", status: mpResp.status, message: mpData.message }));
    return jsonResponse(request, { error: "MP_CHECKOUT_FAILED", detail: mpData.message || "Falha ao criar checkout." }, 502);
  }

  const orderRecord = {
    orderId,
    planId: plan.id,
    amount: plan.price,
    method: "card",
    email,
    status: "pending",
    mpPreferenceId: String(mpData.id || ""),
    createdAt: Date.now(),
  };
  await env.VERITAXA_LICENSES.put(`order:${orderId}`, JSON.stringify(orderRecord), { expirationTtl: 86400 * 7 });

  return jsonResponse(request, {
    orderId,
    method: "card",
    planId: plan.id,
    planName: plan.namePt,
    amount: plan.price,
    checkoutUrl: mpData.init_point,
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
      orderId: order.orderId,
      status: "approved",
      planId: order.planId,
      accessCode: order.accessCode,
      expiresAt: order.expiresAt,
    });
  }

  if (env.MP_ACCESS_TOKEN) {
    let mpPayment = null;
    if (order.mpPaymentId) {
      mpPayment = await fetchMpPayment(env, order.mpPaymentId);
    } else {
      mpPayment = await searchMpPaymentByOrder(env, orderId);
    }

    if (mpPayment && mpPayment.status === "approved" && Number(mpPayment.transaction_amount || 0) >= order.amount - 0.01) {
      order = await issueLicenseForOrder(env, order, mpPayment.id);
      return jsonResponse(request, {
        orderId: order.orderId,
        status: "approved",
        planId: order.planId,
        accessCode: order.accessCode,
        expiresAt: order.expiresAt,
      });
    }
  }

  return jsonResponse(request, {
    orderId: order.orderId,
    status: order.status || "pending",
    planId: order.planId,
  });
}

async function handleWebhook(request, env) {
  if (!env.MP_ACCESS_TOKEN) return new Response("OK", { status: 200 });

  const url = new URL(request.url);
  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const paymentId =
    (body.data && body.data.id) ||
    url.searchParams.get("data.id") ||
    url.searchParams.get("id") ||
    null;

  if (!paymentId) return new Response("OK", { status: 200 });

  const mpPayment = await fetchMpPayment(env, paymentId);
  if (!mpPayment || mpPayment.status !== "approved" || !mpPayment.external_reference) {
    return new Response("OK", { status: 200 });
  }

  const raw = await env.VERITAXA_LICENSES.get(`order:${mpPayment.external_reference}`);
  if (!raw) return new Response("OK", { status: 200 });

  const order = JSON.parse(raw);
  if (Number(mpPayment.transaction_amount || 0) >= order.amount - 0.01) {
    await issueLicenseForOrder(env, order, mpPayment.id);
  }
  return new Response("OK", { status: 200 });
}

async function handleVerifyCode(request, env, url) {
  const code = (url.searchParams.get("code") || "").trim().toUpperCase();
  if (!/^VTX-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) {
    return jsonResponse(request, { valid: false, reason: "INVALID_FORMAT" }, 200);
  }

  const raw = await env.VERITAXA_LICENSES.get(`code:${code}`);
  if (!raw) {
    return jsonResponse(request, { valid: false, reason: "NOT_FOUND_OR_EXPIRED" }, 200);
  }

  const rec = JSON.parse(raw);
  if (!rec.expiresAt || Date.now() > rec.expiresAt) {
    return jsonResponse(request, { valid: false, reason: "EXPIRED" }, 200);
  }

  const expectedSig = await signCode(rec.code, rec.expiresAt, env.LICENSE_SIGNING_SECRET);
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(String(rec.sig || ""))),
    crypto.subtle.digest("SHA-256", enc.encode(expectedSig)),
  ]);
  const sigOk = crypto.subtle.timingSafeEqual(a, b);
  if (!sigOk) {
    return jsonResponse(request, { valid: false, reason: "SIGNATURE_MISMATCH" }, 200);
  }

  return jsonResponse(request, {
    valid: true,
    code: rec.code,
    planId: rec.planId,
    planName: rec.planName,
    expiresAt: rec.expiresAt,
  });
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    const url = new URL(request.url);
    const workerOrigin = `${url.protocol}//${url.host}`;

    try {
      if (request.method === "GET" && (url.pathname === "/api/health" || url.pathname === "/api/pricing")) {
        return jsonResponse(request, {
          ok: true,
          service: "veritaxa-api",
          mpConfigured: Boolean(env.MP_ACCESS_TOKEN),
          pricing: PRICING_CONFIG,
        });
      }

      if (request.method === "POST" && url.pathname === "/api/checkout") {
        return await handleCheckout(request, env, workerOrigin);
      }

      if (request.method === "GET" && url.pathname === "/api/order-status") {
        return await handleOrderStatus(request, env, url);
      }

      if (request.method === "POST" && url.pathname === "/api/webhook/mercadopago") {
        return await handleWebhook(request, env);
      }

      if (request.method === "GET" && url.pathname === "/api/verify-code") {
        return await handleVerifyCode(request, env, url);
      }

      return jsonResponse(request, { error: "NOT_FOUND" }, 404);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      console.error(JSON.stringify({ event: "unhandled_error", path: url.pathname, error: message }));
      return jsonResponse(request, { error: "INTERNAL_ERROR" }, 500);
    }
  },
};
