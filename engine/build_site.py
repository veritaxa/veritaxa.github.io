"""Gerador estático de SEO programático do VERITAXA v3.0 (10 páginas BR + EN, JSON-LD pago, sitemap.xml, robots.txt e snapshot BACEN)."""
from __future__ import annotations

import json
import logging
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path

from engine.bacen import build_bacen_snapshot

logger = logging.getLogger(__name__)

BASE_URL = "https://veritaxa.pages.dev"
GSC_TOKEN = "qMlfA9Z-RoUoKCqY-fnS0aMi3BN7A_kAeBvF-9k6fK0"


@dataclass(frozen=True)
class PageSpec:
    slug: str
    lang: str
    title: str
    meta_desc: str
    badge: str
    h1: str
    subtitle: str
    default_modality: str
    default_mode: str  # "impugnacao" | "batch" | "contract" | "rmc" | "super" | "benford"
    sample_label: str
    sample_principal: float
    sample_fees: float
    sample_installment: float
    sample_n: int
    sample_paid: int
    sample_date: str
    sample_declared: str
    offer_price: str
    faqs: list[tuple[str, str]]


PAGES: list[PageSpec] = [
    PageSpec(
        slug="",
        lang="pt",
        title="VERITAXA — Suíte de Impugnação de Cálculos com IA, Revisão Bancária em Lote e Grafo Forense",
        meta_desc="Plataforma profissional de perícia bancária, impugnação automática de cálculos (Sentença x Laudo com IA), revisão bancária e superendividamento em lote (BACEN SGS) e visualização interativa em grafo.",
        badge="Suíte Jurídico-Pericial v3.0 • Impugnação com IA • Lote BACEN • Grafo Interativo",
        h1="Impugnação de Cálculos, Revisão Bancária em Lote & Grafo Forense",
        subtitle="Confronte Sentença contra Laudo/Cálculo para apontar Excesso de Execução com IA, audite carteiras inteiras de contratos na Taxa Média do BACEN com Petição Integrada e explique tudo em um Grafo visual elegante.",
        default_modality="consignado_inss",
        default_mode="impugnacao",
        sample_label="Empréstimo Consignado INSS — Exemplo",
        sample_principal=30000.00,
        sample_fees=1800.00,
        sample_installment=895.00,
        sample_n=84,
        sample_paid=24,
        sample_date="2024-06",
        sample_declared="2.10",
        offer_price="29.90",
        faqs=[
            ("Como funciona a Impugnação Automática de Cálculos (Sentença × Laudo)?", "O advogado envia o PDF da sentença e do laudo/planilha contrária (100% local no navegador). O motor determinístico confronta taxa, capitalização, índice de correção, tarifas expurgadas e Súmula 472/STJ, apurando o Excesso de Execução exato (art. 525, § 4º CPC) e redigindo automaticamente os tópicos da impugnação com apoio de IA."),
            ("O VERITAXA gera visualização gráfica em Grafo para leigos e clientes?", "Sim. Todos os módulos principais geram um Grafo Forense Interativo de alto padrão explicando visualmente cada rubrica em linguagem simples ao clicar nos nós, com exportação em PNG/SVG para petições e atendimento ao cliente."),
            ("Os planos têm liberação automática sem atendimento humano?", "Sim. O pagamento via Pix (Mercado Pago) libera automaticamente seu código pessoal VTX-... em cerca de 2 segundos, sem filas e sem reuniões comerciais."),
        ],
    ),
    PageSpec(
        slug="impugnacao-de-calculos",
        lang="pt",
        title="Impugnação Automática de Cálculos e Excesso de Execução com IA (Art. 525 CPC) — VERITAXA",
        meta_desc="Suba a sentença e o laudo do perito ou cálculo da parte contrária: aponte excesso de execução (art. 525 CPC), violações à coisa julgada, anatocismo e gere os tópicos da impugnação + Grafo visual.",
        badge="Produto Carro-Chefe • Sentença × Laudo/Planilha • Excesso Art. 525 CPC • IA Híbrida",
        h1="Impugnação Automática de Cálculos & Detecção de Excesso de Execução",
        subtitle="Suba o PDF da Sentença e o Cálculo da Parte Contrária ou Laudo Pericial: o motor determinístico apura cada centavo de excesso (art. 525, § 4º CPC), desenha o Grafo de Divergências e redige os tópicos da impugnação.",
        default_modality="consignado_inss",
        default_mode="impugnacao",
        sample_label="Cumprimento de Sentença — Impugnação de Excesso",
        sample_principal=45000.00,
        sample_fees=2800.00,
        sample_installment=1380.00,
        sample_n=60,
        sample_paid=24,
        sample_date="2024-06",
        sample_declared="2.45",
        offer_price="97.00",
        faqs=[
            ("Quais divergências a Impugnação Automática detecta?", "Detecta ofensa à coisa julgada na taxa de juros, aplicação de capitalização composta (anatocismo) quando a sentença fixou juros simples/Gauss, manutenção de seguro prestamista e tarifas já expurgadas (efeito cascata), cumulação ilícita (Súmula 472/STJ), divergência de índice de correção monetária e erro aritmético residual."),
            ("A IA pode errar as contas da impugnação?", "Não. Todas as contas (valor incontroverso, valor cobrado e excesso por rubrica) são calculadas por motor matemático determinístico auditável com planilha Excel de fórmulas abertas; a IA atua apenas na redação jurídica estruturada preservando os números verificados."),
        ],
    ),
    PageSpec(
        slug="revisao-em-lote",
        lang="pt",
        title="Revisão Bancária e Superendividamento em Lote com Petição Integrada — VERITAXA",
        meta_desc="Audite múltiplos contratos bancários (consignados, CDC, cartões) de uma só vez contra a Taxa Média Oficial do BACEN, gere a Petição Inicial integrada ao lote, Grafo da Carteira e Plano 60m.",
        badge="Assinatura para Escritórios • Multi-PDF CCB & CSV • Petição Integrada + Plano 60m",
        h1="Revisão Bancária & Superendividamento em Lote para Escritórios",
        subtitle="Suba vários contratos de uma só vez, cruze todos automaticamente com as séries oficiais do Banco Central (SGS), visualize o Grafo Consolidado e gere a Petição Inicial integrada + Excel em lote.",
        default_modality="consignado_inss",
        default_mode="batch",
        sample_label="Carteira Revisional em Lote — 5 Contratos",
        sample_principal=32450.00,
        sample_fees=2650.00,
        sample_installment=968.40,
        sample_n=84,
        sample_paid=24,
        sample_date="2024-06",
        sample_declared="2.14",
        offer_price="59.90",
        faqs=[
            ("Quantos contratos posso auditar no modo Lote?", "Você pode subir múltiplos arquivos PDF de CCBs simultaneamente ou importar linhas via CSV/planilha, consultando a Taxa Média do BACEN individualmente para a data-base e modalidade de cada contrato."),
            ("O lote integra automaticamente com a Lei do Superendividamento?", "Sim. Com 1 clique o botão 'Enviar Lote para Plano 60m' transfere os saldos revisados dos credores diretamente para o Plano de Pagamento da Lei nº 14.181/2021 (art. 104-A CDC)."),
        ],
    ),
    PageSpec(
        slug="consignado",
        lang="pt",
        title="Perícia de Juros Abusivos em Empréstimo Consignado INSS e Servidor — VERITAXA",
        meta_desc="Audite empréstimo consignado INSS, servidor público e CLT contra as séries oficiais 25468, 25467 e 25466 do Banco Central com Grafo Forense, Price/SAC/Gauss, Excel aberto e Petição + 8 Quesitos.",
        badge="Séries Oficiais BACEN 25468 (INSS) • 25467 (Público) • 25466 (Privado)",
        h1="Auditoria Pericial de Empréstimo Consignado (INSS, Público e Privado)",
        subtitle="Verifique se a taxa efetiva do consignado superou a Taxa Média Oficial do BACEN, expurgue seguro prestamista embutido (efeito cascata) e gere Grafo visual + Excel aberto + Petição.",
        default_modality="consignado_inss",
        default_mode="contract",
        sample_label="Consignado INSS — Revisão de Taxa + Seguro Prestamista",
        sample_principal=25000.00,
        sample_fees=1500.00,
        sample_installment=765.00,
        sample_n=84,
        sample_paid=30,
        sample_date="2023-10",
        sample_declared="1.95",
        offer_price="29.90",
        faqs=[
            ("Qual série do BACEN é usada na perícia de consignado INSS?", "Para aposentados e pensionistas do INSS utiliza-se a Série SGS 25468; para servidores públicos a Série 25467 e para setor privado a Série 25466."),
            ("Seguro prestamista embutido altera a taxa efetiva real?", "Sim. O financiamento compulsório do seguro reduz o valor líquido liberado na conta e multiplica o custo final pelo efeito cascata dos juros compostos (Tema 972/STJ)."),
        ],
    ),
    PageSpec(
        slug="rmc-rcc",
        lang="pt",
        title="Perícia de Revisão RMC e RCC (Cartão de Crédito Consignado INSS) — VERITAXA",
        meta_desc="Calcule a conversão de Cartão de Crédito Consignado (RMC / RCC) em Empréstimo Consignado Tradicional com a Série 25468 do BACEN e apure o indébito simples e em dobro (CDC).",
        badge="Revisão RMC & RCC • Conversão em Consignado Tradicional (SGS 25468)",
        h1="Auditoria Pericial de Revisão de RMC e RCC (Cartão Consignado)",
        subtitle="Confronte os descontos contínuos do cartão consignado (RMC/RCC) contra um empréstimo consignado tradicional à Taxa Média do BACEN e apure saldo justo e restituição em dobro.",
        default_modality="consignado_inss",
        default_mode="rmc",
        sample_label="Revisão RMC / RCC — Benefício INSS",
        sample_principal=4500.00,
        sample_fees=0.00,
        sample_installment=180.00,
        sample_n=84,
        sample_paid=48,
        sample_date="2022-05",
        sample_declared="3.06",
        offer_price="29.90",
        faqs=[
            ("Como funciona o cálculo revisional de RMC e RCC?", "Converte-se o saque inicial em um empréstimo consignado comum de prazo fixo à Taxa Média do BACEN (SGS 25468), confrontando o total já descontado no benefício com o devido na modalidade tradicional."),
        ],
    ),
    PageSpec(
        slug="veiculos-cdc",
        lang="pt",
        title="Perícia Revisional de Financiamento de Veículos (CDC — BACEN 25471) — VERITAXA",
        meta_desc="Audite financiamento de veículos (CDC) com a Série Oficial 25471 do Banco Central, expurgue tarifas de avaliação/registro (Tema 958 STJ) e seguro prestamista com Grafo Forense e Excel aberto.",
        badge="Série Oficial BACEN 25471 • Aquisição de Veículos Pessoa Física (CDC)",
        h1="Auditoria Revisional de Financiamento de Veículos (CDC)",
        subtitle="Apure a TIR efetiva do financiamento automotivo, quantifique o efeito cascata de tarifas de avaliação/registro e seguro prestamista e exporte Excel + Grafo + Petição.",
        default_modality="veiculos_pf",
        default_mode="contract",
        sample_label="CDC Veículo — 48 parcelas",
        sample_principal=55000.00,
        sample_fees=3200.00,
        sample_installment=2190.00,
        sample_n=48,
        sample_paid=18,
        sample_date="2024-03",
        sample_declared="2.49",
        offer_price="29.90",
        faqs=[
            ("Qual série do Banco Central vale para financiamento de veículo?", "A série oficial mensal do Banco Central para aquisição de veículos por pessoas físicas é o código SGS 25471."),
        ],
    ),
    PageSpec(
        slug="capital-de-giro",
        lang="pt",
        title="Perícia em Capital de Giro Empresarial (PJ — BACEN 25441 e 25442) — VERITAXA",
        meta_desc="Auditoria econômico-financeira de contratos de Capital de Giro PJ, CCB e empréstimos empresariais com as séries 25441, 25442 e 25444 do Banco Central, Lei de Benford e Grafo Forense.",
        badge="Séries Oficiais BACEN 25441 (<=365d) • 25442 (>365d) • 25444 (Total PJ)",
        h1="Auditoria Pericial de Capital de Giro e Contratos Empresariais (PJ)",
        subtitle="Apure o custo efetivo real de CCBs empresariais contra a média do BACEN, rode testes da Lei de Benford em extratos e apresente os números em Grafo visual executivo.",
        default_modality="capital_giro_acima_365",
        default_mode="contract",
        sample_label="CCB Capital de Giro PJ — 36 meses",
        sample_principal=250000.00,
        sample_fees=12500.00,
        sample_installment=11950.00,
        sample_n=36,
        sample_paid=12,
        sample_date="2024-08",
        sample_declared="2.65",
        offer_price="29.90",
        faqs=[
            ("Qual série BACEN usar para Capital de Giro PJ?", "Para operações até 365 dias utiliza-se a Série SGS 25441; acima de 365 dias a Série SGS 25442 (ou 25444 para o consolidado total PJ)."),
        ],
    ),
    PageSpec(
        slug="imobiliario",
        lang="pt",
        title="Perícia de Financiamento Imobiliário SFH e SFI (SAC, Price e Gauss) — VERITAXA",
        meta_desc="Audite financiamentos imobiliários SFH (Série BACEN 25498) e SFI (Série 25497) comparando Price, SAC e Método de Gauss (MAJS) com Grafo Interativo e Excel com fórmulas abertas.",
        badge="Séries Oficiais BACEN 25498 (SFH Regulado) • 25497 (SFI Mercado)",
        h1="Perícia de Financiamento Imobiliário — SFH e SFI (SAC, Price e Gauss)",
        subtitle="Confronte a taxa do financiamento habitacional com as séries oficiais do BACEN e demonstre visualmente a curva de amortização e a economia em contratos longos.",
        default_modality="imobiliario_sfh",
        default_mode="contract",
        sample_label="Financiamento Imobiliário SFH — 240 meses",
        sample_principal=350000.00,
        sample_fees=4500.00,
        sample_installment=4150.00,
        sample_n=240,
        sample_paid=36,
        sample_date="2023-06",
        sample_declared="0.95",
        offer_price="29.90",
        faqs=[
            ("Qual a diferença entre as séries 25498 e 25497 do BACEN?", "A Série SGS 25498 refere-se a financiamentos imobiliários com taxas reguladas (SFH) e a Série SGS 25497 a financiamentos com taxas de mercado (SFI)."),
        ],
    ),
    PageSpec(
        slug="superendividamento",
        lang="pt",
        title="Plano de Superendividamento (Lei 14.181/2021) + Grafo Didático — VERITAXA",
        meta_desc="Gere o Plano de Pagamento de Superendividamento em 60 meses (art. 104-A CDC) com preservação do Mínimo Existencial, rateio proporcional, Grafo visual para audiência, minuta pronta e Excel.",
        badge="Lei nº 14.181/2021 (Art. 104-A CDC) • Plano em Bloco 60 Meses • Grafo Familiar",
        h1="Plano de Superendividamento (Lei 14.181/2021) & Grafo para Audiência",
        subtitle="Preserve o Mínimo Existencial, distribua a capacidade de pagamento proporcionalmente entre os bancos em até 60 meses e gere Grafo explicativo + Minuta + Excel aberto.",
        default_modality="consignado_inss",
        default_mode="super",
        sample_label="Plano de Superendividamento — Art. 104-A CDC",
        sample_principal=28000.00,
        sample_fees=1500.00,
        sample_installment=1120.00,
        sample_n=60,
        sample_paid=12,
        sample_date="2024-06",
        sample_declared="2.30",
        offer_price="29.90",
        faqs=[
            ("Qual o prazo máximo e a carência do Plano de Superendividamento?", "Nos termos do art. 104-A, § 1º do CDC (Lei nº 14.181/2021), o plano tem prazo máximo de 5 anos (60 meses), preservando o mínimo existencial e admitindo carência de até 180 dias."),
        ],
    ),
    PageSpec(
        slug="en",
        lang="en",
        title="VERITAXA PRO — Forensic Loan Auditor, Judgment Challenge (AI) & Interactive Graph",
        meta_desc="Professional forensic loan auditing suite: AI-assisted calculation challenges (Judgment vs. Claim), multi-contract batch auditing, interactive layperson forensic graphs, and open-formula Excel exports.",
        badge="VERITAXA PRO v3.0 • Deterministic Math + AI Drafting + Interactive Forensic Graph",
        h1="VERITAXA PRO — Forensic Loan, Judgment Challenge & Graph Suite",
        subtitle="Audit banking contracts individually or in batch, detect execution overcharges against court judgments with hybrid AI drafting, and present every finding via an interactive forensic graph.",
        default_modality="consignado_inss",
        default_mode="impugnacao",
        sample_label="Consumer Installment Loan — Forensic APR Audit",
        sample_principal=30000.00,
        sample_fees=1800.00,
        sample_installment=895.00,
        sample_n=84,
        sample_paid=24,
        sample_date="2024-06",
        sample_declared="2.10",
        offer_price="29.90",
        faqs=[
            ("Why combine deterministic math with hybrid AI drafting?", "LLMs hallucinate compound-interest schedules. VERITAXA computes all exact IRR, amortization, and excess-execution figures deterministically and uses AI solely for structured legal drafting anchored to verified numbers."),
        ],
    ),
]


NAV_ITEMS = [
    ("", "Início", "Hub", ""),
    ("como-funciona/", "Como Funciona", "How It Works", "edu-nav-pill"),
    ("impugnacao-de-calculos/", "Impugnação (IA)", "Challenge AI", ""),
    ("revisao-em-lote/", "Lote para Escritórios", "Law Firm Batch", ""),
    ("consignado/", "Consignado", "Payroll", ""),
    ("rmc-rcc/", "RMC/RCC", "RMC/RCC", ""),
    ("superendividamento/", "Superendiv.", "Debt Plan", ""),
    ("veiculos-cdc/", "Veículos", "Auto", ""),
    ("capital-de-giro/", "PJ", "Corp", ""),
    ("imobiliario/", "Imob.", "Mortgage", ""),
]


def _build_nav_html(slug: str, is_en: bool, prefix: str) -> str:
    nav_html = []
    for path, lbl_pt, lbl_en, extra_cls in NAV_ITEMS:
        href = f"{prefix}{path}" if path else (f"{prefix}index.html" if prefix else "./")
        active = "active" if (slug + "/" == path or (slug == "" and path == "")) else ""
        cls = " ".join(c for c in (extra_cls, active) if c)
        nav_html.append(f'<a href="{href}" class="{cls}">{lbl_en if is_en else lbl_pt}</a>')
    lang_href = f"{prefix}index.html" if is_en else f"{prefix}en/"
    lang_lbl = "PT-BR" if is_en else "EN"
    nav_html.append(f'<a href="{lang_href}" class="lang-pill">{lang_lbl}</a>')
    return "".join(nav_html)


def _render_page(spec: PageSpec) -> str:
    is_en = spec.lang == "en"
    prefix = "" if spec.slug == "" else "../"
    asset_base = f"{prefix}assets/"
    canonical = f"{BASE_URL}/" if spec.slug == "" else f"{BASE_URL}/{spec.slug}/"
    nav_links_html = _build_nav_html(spec.slug, is_en, prefix)

    faq_ld = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in spec.faqs],
    }
    app_ld = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "VERITAXA PRO",
        "applicationCategory": "FinanceApplication",
        "operatingSystem": "Web",
        "url": canonical,
        "description": spec.meta_desc,
        "offers": {"@type": "Offer", "price": spec.offer_price, "priceCurrency": "BRL"},
    }

    faqs_html = "\n".join(
        f'<div class="faq-item"><div class="faq-q">{q}</div><p class="faq-a">{a}</p></div>'
        for q, a in spec.faqs
    )

    page_cfg_json = json.dumps(
        {"lang": spec.lang, "defaultModality": spec.default_modality, "defaultMode": spec.default_mode, "assetBase": asset_base}
    )

    return f"""<!DOCTYPE html>
<html lang="{ 'en' if is_en else 'pt-BR' }">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="google-site-verification" content="{GSC_TOKEN}">
  <title>{spec.title}</title>
  <meta name="description" content="{spec.meta_desc}">
  <link rel="canonical" href="{canonical}">
  <meta property="og:title" content="{spec.title}">
  <meta property="og:description" content="{spec.meta_desc}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="{canonical}">
  <link rel="stylesheet" href="{asset_base}style.css">
  <script type="application/ld+json">{json.dumps(app_ld, ensure_ascii=False)}</script>
  <script type="application/ld+json">{json.dumps(faq_ld, ensure_ascii=False)}</script>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand" href="{prefix}index.html">
        <div class="brand-mark">V</div>
        <div>
          <span class="brand-name">VERITAXA</span>
          <span class="brand-sub">{'Forensic Legal-Financial Suite' if is_en else 'Suíte Jurídico-Pericial Bancária'}</span>
        </div>
      </a>
      <nav class="nav-links" aria-label="Navegação principal">
        {nav_links_html}
        <button id="vtxTopLicenseBtn" type="button" class="license-topbar-pill">&#128274; Acesso / Código VTX</button>
      </nav>
    </div>
  </header>

  <section class="hero">
    <div class="hero-inner">
      <div class="hero-badge">{spec.badge}</div>
      <h1>{spec.h1}</h1>
      <p>{spec.subtitle}</p>
    </div>
  </section>

  <main class="container">
    <div class="print-only-header" id="printMeta"></div>

    <div class="mode-tabs" role="tablist">
      <button class="mode-tab" data-mode="impugnacao" type="button">1. Impugnação de Cálculos (IA)<span class="tab-badge-gold">PREMIUM</span></button>
      <button class="mode-tab" data-mode="batch" type="button">2. Revisão &amp; Superendiv. em Lote</button>
      <button class="mode-tab" data-mode="contract" type="button">3. Auditoria de Contrato &amp; BACEN</button>
      <button class="mode-tab" data-mode="rmc" type="button">4. Conversão RMC / RCC</button>
      <button class="mode-tab" data-mode="super" type="button">5. Superendividamento (60m)</button>
      <button class="mode-tab" data-mode="benford" type="button">6. Lei de Benford</button>
    </div>

    <!-- ==================== PAINEL 1: IMPUGNAÇÃO AUTOMÁTICA DE CÁLCULOS (CARRO-CHEFE) ==================== -->
    <section id="panelImpugnacao">
      <div class="grid-main">
        <div class="card input-panel">
          <h2 class="card-title">Sentença × Laudo / Cálculo Impugnado</h2>

          <div class="ccb-box no-print">
            <div class="ccb-box-head">
              <strong style="font-size:12.5px;color:#0b1d2e;">Upload Local de PDFs (Sentença + Cálculo)</strong>
              <span class="ccb-badge">100% LGPD</span>
            </div>
            <div class="form-group" style="margin-bottom:8px;">
              <label for="impSentPdf">1. PDF da Sentença / Acórdão (opcional)</label>
              <input id="impSentPdf" type="file" accept=".pdf,application/pdf" style="padding:5px;font-size:12px;">
              <div id="impSentStatus" class="ccb-status"></div>
            </div>
            <div class="form-group" style="margin-bottom:8px;">
              <label for="impCalcPdf">2. PDF do Laudo Pericial / Cálculo Contrário (opcional)</label>
              <input id="impCalcPdf" type="file" accept=".pdf,application/pdf" style="padding:5px;font-size:12px;">
              <div id="impCalcStatus" class="ccb-status"></div>
            </div>
            <button id="btnImpSample" class="btn btn-sm btn-outline" type="button" style="width:100%;">Carregar Caso Exemplo (Sentença × Cálculo do Banco)</button>
          </div>

          <div class="form-group">
            <label for="impProcessRef">Nº do Processo / Referência</label>
            <input id="impProcessRef" type="text" value="Cumprimento de Sentença — Processo Exemplo">
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="impPrincipal">Principal Base (R$)</label>
              <input id="impPrincipal" type="number" step="100" value="45000.00">
            </div>
            <div class="form-group">
              <label for="impMonths">Prazo / Meses</label>
              <input id="impMonths" type="number" step="1" value="60">
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="impSentRate">Taxa da Sentença (% a.m.)</label>
              <input id="impSentRate" type="number" step="0.01" value="1.63">
            </div>
            <div class="form-group">
              <label for="impClaimRate">Taxa Aplicada no Cálculo (% a.m.)</label>
              <input id="impClaimRate" type="number" step="0.01" value="2.45">
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="impSentCap">Capitalização (Sentença)</label>
              <select id="impSentCap"><option value="simples" selected>Juros Simples (Gauss)</option><option value="composta">Juros Compostos (Price)</option></select>
            </div>
            <div class="form-group">
              <label for="impClaimCap">Capitalização (Impugnado)</label>
              <select id="impClaimCap"><option value="composta" selected>Juros Compostos (Anatocismo)</option><option value="simples">Juros Simples</option></select>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="impSentIdx">Índice (Sentença)</label>
              <select id="impSentIdx"><option>IPCA-E</option><option>INPC</option><option>SELIC</option><option>TR</option><option>IGP-M</option></select>
            </div>
            <div class="form-group">
              <label for="impClaimIdx">Índice (Impugnado)</label>
              <select id="impClaimIdx"><option selected>IGP-M</option><option>IPCA-E</option><option>INPC</option><option>SELIC</option><option>TR</option></select>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="impSentMora">Início Mora (Sentença)</label>
              <select id="impSentMora"><option value="citacao" selected>Citação</option><option value="contrato">Contrato / Evento</option></select>
            </div>
            <div class="form-group">
              <label for="impClaimMora">Início Mora (Impugnado)</label>
              <select id="impClaimMora"><option value="contrato" selected>Contrato / Evento</option><option value="citacao">Citação</option></select>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="impUndueFees">Tarifas Expurgadas Mantidas (R$)</label>
              <input id="impUndueFees" type="number" step="50" value="2800.00">
            </div>
            <div class="form-group">
              <label for="impCumulation">Cumulação Súm. 472/STJ (R$)</label>
              <input id="impCumulation" type="number" step="50" value="3450.00">
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="impIdxDivPct">Excesso Índice Correção (%)</label>
              <input id="impIdxDivPct" type="number" step="0.1" value="6.2">
            </div>
            <div class="form-group">
              <label for="impClaimedTotal">Total Cobrado Exequente (R$)</label>
              <input id="impClaimedTotal" type="number" step="100" value="104850.00">
            </div>
          </div>

          <details class="stj-accordion">
            <summary><span>Colar Trechos da Sentença e do Laudo (opcional para IA)</span><span>&#9662;</span></summary>
            <div style="margin-top:8px;">
              <div class="form-group"><label for="impSentText">Trecho da Sentença</label><textarea id="impSentText" rows="3" placeholder="Cole o dispositivo da sentença..."></textarea></div>
              <div class="form-group" style="margin-bottom:0;"><label for="impCalcText">Trecho do Laudo / Cálculo Impugnado</label><textarea id="impCalcText" rows="3" placeholder="Cole o resumo do cálculo contrário..."></textarea></div>
            </div>
          </details>

          <button id="btnImpRun" class="btn btn-primary" type="button">Auditar Excesso de Execução &amp; Redigir Impugnação</button>
        </div>

        <div>
          <div id="impVault"></div>
          <div id="impResultsContent" class="hidden">
            <div class="card">
              <div id="impVerdictBanner" class="verdict-banner INDICIO_FORTE">
                <div>
                  <div id="impVerdictTitle" class="verdict-title">—</div>
                  <div id="impVerdictSub" class="verdict-sub">—</div>
                </div>
                <div id="impVerdictRatio" class="verdict-ratio">+0%</div>
              </div>

              <div class="kpi-grid">
                <div class="kpi bad"><div class="kpi-label">Cobrado / Impugnado</div><div id="impKpiClaimed" class="kpi-val">—</div></div>
                <div class="kpi good"><div class="kpi-label">Incontroverso (Sentença)</div><div id="impKpiFair" class="kpi-val">—</div></div>
                <div class="kpi bad accent"><div class="kpi-label">Excesso de Execução</div><div id="impKpiExcess" class="kpi-val">—</div></div>
                <div class="kpi"><div class="kpi-label">Divergências</div><div id="impKpiCount" class="kpi-val">0</div></div>
              </div>

              <div id="impGraphBox"></div>

              <h3 class="card-title" style="margin-top:18px;">Matriz de Divergências (Coisa Julgada × Cálculo Impugnado)</h3>
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr><th>Divergência / Base Legal</th><th>Comando da Sentença</th><th>Prática no Cálculo</th><th>Gravidade</th><th>Excesso (R$)</th></tr>
                  </thead>
                  <tbody id="impDivergencesBody"></tbody>
                </table>
              </div>

              <div class="btn-row no-print" style="margin-top:16px;">
                <button id="btnImpExcel" class="btn btn-gold" type="button">Baixar Planilha Excel de Excesso (.xls)</button>
                <button id="btnImpCopy" class="btn btn-outline" type="button">Copiar Peça de Impugnação</button>
                <button id="btnImpTxt" class="btn btn-outline" type="button">Baixar .txt</button>
              </div>
            </div>

            <div class="card no-print">
              <div class="card-title">
                <span>Peça de Impugnação ao Cumprimento de Sentença / Laudo (Art. 525 CPC)</span>
                <span id="impAiStatus" class="ccb-badge">Motor Híbrido</span>
              </div>
              <textarea id="impDraftOutput" class="petition-textarea" readonly></textarea>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ==================== PAINEL 2: REVISÃO BANCÁRIA & SUPERENDIVIDAMENTO EM LOTE ==================== -->
    <section id="panelBatch" class="hidden">
      <div class="grid-main">
        <div class="card input-panel">
          <h2 class="card-title">Carteira de Contratos em Lote (Multi-PDF / CSV)</h2>
          <div class="ccb-box no-print">
            <div class="ccb-box-head">
              <strong style="font-size:12.5px;color:#0b1d2e;">Upload Múltiplo de PDFs de CCBs</strong>
              <span class="ccb-badge">100% Local • LGPD</span>
            </div>
            <input id="batchPdfMulti" type="file" multiple accept=".pdf,application/pdf" style="padding:5px;font-size:12px;">
            <div id="batchStatus" class="ccb-status"></div>
          </div>

          <details class="stj-accordion">
            <summary><span>Importar Carteira via CSV / Planilha (colar linhas)</span><span>&#9662;</span></summary>
            <div style="margin-top:8px;">
              <textarea id="batchCsvInput" rows="4" placeholder="Banco A;consignado_inss;2024-06;32450;2650;968.40;84;24"></textarea>
              <button id="btnBatchCsvLoad" type="button" class="btn btn-sm btn-outline" style="margin-top:6px;">Carregar Linhas CSV</button>
            </div>
          </details>

          <div class="card-title" style="margin-bottom:8px;">
            <span style="font-size:14px;">Contratos no Lote</span>
            <button id="btnBatchAdd" class="btn btn-sm btn-outline" type="button">+ Adicionar Contrato</button>
          </div>
          <div id="batchListInputs"></div>
          <button id="btnBatchRun" class="btn btn-primary" type="button" style="margin-top:10px;">Auditar Lote no BACEN &amp; Gerar Petição Integrada</button>
        </div>

        <div>
          <div id="batchVault"></div>
          <div id="batchResultsContent" class="hidden">
            <div class="card">
              <div class="kpi-grid">
                <div class="kpi bad"><div class="kpi-label">Abusivos / Total</div><div id="batchKpiCount" class="kpi-val">—</div></div>
                <div class="kpi good accent"><div class="kpi-label">Economia Global (Price)</div><div id="batchKpiSavings" class="kpi-val">—</div></div>
                <div class="kpi good"><div class="kpi-label">Alívio Mensal Imediato</div><div id="batchKpiRelief" class="kpi-val">—</div></div>
                <div class="kpi good"><div class="kpi-label">Restituição Dobro CDC</div><div id="batchKpiDouble" class="kpi-val">—</div></div>
              </div>

              <div id="batchGraphBox"></div>

              <h3 class="card-title" style="margin-top:18px;">Ranking de Abusividade por Contrato (API Oficial BACEN)</h3>
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr><th>Contrato / Série BACEN</th><th>TIR Real</th><th>BACEN</th><th>Razão</th><th>Cascata STJ</th><th>Economia Price</th><th>Indébito 2x</th></tr>
                  </thead>
                  <tbody id="batchTableBody"></tbody>
                </table>
              </div>

              <div class="btn-row no-print" style="margin-top:16px;">
                <button id="btnBatchExcel" class="btn btn-gold" type="button">Baixar Excel Consolidado do Lote (.xls)</button>
                <button id="btnBatchSendSuper" class="btn btn-outline" type="button">Enviar Lote para Plano Superendividamento (60m)</button>
                <button id="btnBatchCopyPet" class="btn btn-outline" type="button">Copiar Petição Inicial Integrada</button>
              </div>
            </div>

            <div class="card no-print">
              <h3 class="card-title">Petição Inicial Completa Integrada ao Lote</h3>
              <textarea id="batchPetitionOutput" class="petition-textarea" readonly></textarea>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ==================== PAINEL 3: AUDITORIA INDIVIDUAL DE CONTRATO ==================== -->
    <section id="panelContract" class="hidden">
      <div class="grid-main">
        <div class="card input-panel">
          <h2 class="card-title">Dados do Contrato Bancário</h2>

          <div class="ccb-box no-print">
            <div class="ccb-box-head">
              <strong style="font-size:12.5px;color:#0b1d2e;">Leitor Automático de PDF da CCB / Contrato</strong>
              <span class="ccb-badge">100% Local • LGPD</span>
            </div>
            <div class="hint" style="margin:0 0 8px;">Selecione o PDF da CCB para extrair valores, taxa e seguros localmente.</div>
            <div class="btn-row" style="align-items:center;">
              <input id="ccbPdfInput" type="file" accept=".pdf,application/pdf" style="padding:5px;font-size:12px;flex:1;">
              <button id="btnCcbSample" class="btn btn-sm btn-outline" type="button">Testar CCB</button>
            </div>
            <div id="ccbStatus" class="ccb-status"></div>
          </div>

          <div class="form-group"><label for="contractLabel">Identificação do Contrato</label><input id="contractLabel" type="text" value="{spec.sample_label}"></div>
          <div class="form-group"><label for="modality">Modalidade de Crédito (Série Oficial BACEN)</label><select id="modality"></select></div>

          <div class="form-row">
            <div class="form-group"><label for="contractDate">Mês/Ano Contratação</label><input id="contractDate" type="month" value="{spec.sample_date}"></div>
            <div class="form-group"><label for="bacenRate">Taxa Média BACEN (% a.m.)</label><input id="bacenRate" type="number" step="0.01" min="0.01" value="1.80"></div>
          </div>
          <div id="bacenStatus" class="bacen-pill loading">Carregando série oficial do BACEN...</div>

          <div class="form-row">
            <div class="form-group"><label for="principal">Valor Financiado (R$)</label><input id="principal" type="number" step="100" min="1" value="{spec.sample_principal:.2f}"></div>
            <div class="form-group"><label for="embeddedFees">Total Tarifas/Seguros (R$)</label><input id="embeddedFees" type="number" step="50" min="0" value="{spec.sample_fees:.2f}"></div>
          </div>

          <details id="stjAccordion" class="stj-accordion">
            <summary><span>Detalhar Tarifas Indevidas (Temas STJ 972, 958 e 618)</span><span>&#9662;</span></summary>
            <div style="margin-top:10px;">
              <div class="form-row">
                <div class="form-group"><label for="feeSeguro">Seguro Prestamista (T. 972)</label><input id="feeSeguro" type="number" step="50" min="0" value="{spec.sample_fees:.2f}"></div>
                <div class="form-group"><label for="feeAvaliacao">Tarifa Avaliação (T. 958)</label><input id="feeAvaliacao" type="number" step="50" min="0" value="0.00"></div>
              </div>
              <div class="form-row">
                <div class="form-group"><label for="feeRegistro">Registro Contrato (T. 958)</label><input id="feeRegistro" type="number" step="50" min="0" value="0.00"></div>
                <div class="form-group"><label for="feeTerceiros">Serv. Terceiros (T. 958)</label><input id="feeTerceiros" type="number" step="50" min="0" value="0.00"></div>
              </div>
              <div class="form-group" style="margin-bottom:0;"><label for="feeTac">TAC / TEC / Cadastro (T. 618)</label><input id="feeTac" type="number" step="50" min="0" value="0.00"></div>
            </div>
          </details>

          <div class="form-row">
            <div class="form-group"><label for="installment">Valor da Parcela (R$)</label><input id="installment" type="number" step="10" min="1" value="{spec.sample_installment:.2f}"></div>
            <div class="form-group"><label for="declaredRate">Taxa Informada (% a.m.)</label><input id="declaredRate" type="number" step="0.01" min="0" value="{spec.sample_declared}"></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label for="totalInstallments">Prazo Total (parcelas)</label><input id="totalInstallments" type="number" step="1" min="1" max="600" value="{spec.sample_n}"></div>
            <div class="form-group"><label for="paidInstallments">Parcelas Já Pagas</label><input id="paidInstallments" type="number" step="1" min="0" max="600" value="{spec.sample_paid}"></div>
          </div>

          <button id="btnCalculate" class="btn btn-primary" type="button">Auditar Contrato &amp; Gerar Grafo + Laudo</button>
        </div>

        <div>
          <div id="contractVault"></div>
          <div id="contractResultsContent" class="hidden">
            <div class="card">
              <div id="verdictBanner" class="verdict-banner CONFORME">
                <div><div id="verdictTitle" class="verdict-title">—</div><div id="verdictSub" class="verdict-sub">—</div></div>
                <div id="verdictRatio" class="verdict-ratio">1,00x</div>
              </div>
              <div id="cascadeAlert" class="cascade-banner hidden"></div>
              <div class="kpi-grid">
                <div class="kpi bad"><div class="kpi-label">Taxa Efetiva Real</div><div id="kpiRealRate" class="kpi-val">—</div><div id="kpiRealRateSub" class="kpi-sub">—</div></div>
                <div class="kpi"><div class="kpi-label">Taxa Média BACEN</div><div id="kpiBacenRate" class="kpi-val">—</div><div id="kpiBacenRateSub" class="kpi-sub">—</div></div>
                <div class="kpi good accent"><div class="kpi-label">Economia Total (Price)</div><div id="kpiSavings" class="kpi-val">—</div><div id="kpiSavingsSub" class="kpi-sub">—</div></div>
                <div class="kpi good"><div class="kpi-label">Indébito Pago Simples</div><div id="kpiRefund" class="kpi-val">—</div><div id="kpiRefundSub" class="kpi-sub">—</div></div>
              </div>

              <div id="contractGraphBox"></div>

              <h3 class="card-title" style="margin-top:18px;">Comparativo Pericial dos 3 Cenários de Recálculo</h3>
              <div class="table-wrap">
                <table>
                  <thead><tr><th>Cenário Metodológico</th><th>1ª Parcela</th><th>Total Banco</th><th>Total Recalc.</th><th>Economia Total</th><th>Indébito (1x)</th><th>Dobro CDC (2x)</th></tr></thead>
                  <tbody id="scenariosBody"></tbody>
                </table>
              </div>

              <div class="chart-box">
                <div class="chart-legend">
                  <span><i class="dot" style="background:#b91c1c"></i>Saldo Banco (Original)</span>
                  <span><i class="dot" style="background:#0f766e"></i>Recálculo BACEN (Price)</span>
                  <span><i class="dot" style="background:#c89b3c"></i>Método de Gauss (Simples)</span>
                </div>
                <div id="balanceChart"></div>
              </div>

              <div class="btn-row no-print" style="margin-top:16px;">
                <button id="btnDownloadExcel" class="btn btn-gold" type="button">Baixar Planilha Excel com Fórmulas (.xls)</button>
                <button id="btnPrintPdf" class="btn btn-outline" type="button">Imprimir / Salvar Memória em PDF</button>
              </div>
            </div>

            <div class="card no-print">
              <div class="card-title">
                <span>Bloco Técnico para Petição Inicial + 8 Quesitos Periciais</span>
                <div class="btn-row">
                  <button id="btnCopyPetition" class="btn btn-sm btn-gold" type="button">Copiar Minuta e Quesitos</button>
                  <button id="btnDownloadPetition" class="btn btn-sm btn-outline" type="button">Baixar .txt</button>
                </div>
              </div>
              <textarea id="petitionOutput" class="petition-textarea" readonly></textarea>
            </div>

            <div class="card">
              <div class="card-title">
                <span>Evolução Parcela a Parcela (Banco vs. Taxa Média BACEN)</span>
                <label class="no-print" style="display:inline-flex;align-items:center;gap:6px;margin:0;font-weight:600;cursor:pointer;"><input id="showAllRows" type="checkbox" style="width:auto;"><span>Mostrar todas</span></label>
              </div>
              <div id="scheduleLimitNote" class="hint" style="margin-bottom:8px;"></div>
              <div class="table-wrap">
                <table>
                  <thead><tr><th>Nº</th><th>Parc. Banco</th><th>Juros Banco</th><th>Saldo Banco</th><th>Parc. BACEN</th><th>Juros BACEN</th><th>Saldo BACEN</th><th>Dif. Mês</th><th>Dif. Acum.</th></tr></thead>
                  <tbody id="scheduleBody"></tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ==================== PAINEL 4: CONVERSÃO RMC / RCC ==================== -->
    <section id="panelRmc" class="hidden">
      <div class="grid-main">
        <div class="card input-panel">
          <h2 class="card-title">Conversão RMC / RCC em Consignado</h2>
          <div class="form-group"><label for="rmcWithdrawn">Valor do Saque Inicial Liberado (R$)</label><input id="rmcWithdrawn" type="number" step="100" value="4500.00"></div>
          <div class="form-row">
            <div class="form-group"><label for="rmcDeduction">Desconto Mensal RMC/RCC (R$)</label><input id="rmcDeduction" type="number" step="10" value="180.00"></div>
            <div class="form-group"><label for="rmcMonths">Meses Já Descontados</label><input id="rmcMonths" type="number" step="1" value="48"></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label for="rmcBacenRate">Taxa Média Consignado BACEN (% a.m.)</label><input id="rmcBacenRate" type="number" step="0.01" value="1.80"></div>
            <div class="form-group"><label for="rmcTerm">Prazo Padrão Consignado (meses)</label><input id="rmcTerm" type="number" step="1" value="84"></div>
          </div>
          <button id="btnRmcRun" class="btn btn-primary" type="button">Calcular Conversão RMC / RCC</button>
        </div>
        <div>
          <div id="rmcVault"></div>
          <div id="rmcResultsContent" class="hidden">
            <div class="card">
              <h2 class="card-title">Diagnóstico Pericial — Conversão RMC / RCC</h2>
              <div class="kpi-grid">
                <div class="kpi bad"><div class="kpi-label">Total Já Descontado</div><div id="rmcTotalDeducted" class="kpi-val">—</div></div>
                <div class="kpi"><div class="kpi-label">Parcela Justa Consignado</div><div id="rmcFairPmt" class="kpi-val">—</div><div class="kpi-sub">Total justo: <span id="rmcFairTotal">—</span></div></div>
                <div class="kpi good accent"><div class="kpi-label">Indébito Pago Simples</div><div id="rmcExcessSimple" class="kpi-val">—</div><div class="kpi-sub">Dobro (CDC): <span id="rmcExcessDouble">—</span></div></div>
                <div class="kpi good"><div class="kpi-label">Excedente Pós-Quitação</div><div id="rmcFullPayoff" class="kpi-val">—</div><div class="kpi-sub">Saldo justo: <span id="rmcRemBal">—</span></div></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ==================== PAINEL 5: SUPERENDIVIDAMENTO (LEI 14.181/2021) ==================== -->
    <section id="panelSuper" class="hidden">
      <div class="grid-main">
        <div class="card input-panel">
          <h2 class="card-title">Orçamento Familiar &amp; Regras (Art. 104-A CDC)</h2>
          <div class="form-row">
            <div class="form-group"><label for="superIncome">Renda Líquida Mensal (R$)</label><input id="superIncome" type="number" step="100" value="4800.00"></div>
            <div class="form-group"><label for="superEssentials">Mínimo Existencial / Essenciais (R$)</label><input id="superEssentials" type="number" step="100" value="3200.00"></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label for="superMonths">Prazo do Plano (máx. 60m)</label><input id="superMonths" type="number" min="1" max="60" value="60"></div>
            <div class="form-group"><label for="superGrace">Carência Inicial (0 a 6m)</label><input id="superGrace" type="number" min="0" max="6" value="3"></div>
          </div>
          <div class="form-group"><label for="superMaxPct">Teto Máximo da Renda (%)</label><input id="superMaxPct" type="number" min="10" max="60" value="30"></div>
          <div class="card-title" style="margin-top:14px;margin-bottom:8px;">
            <span style="font-size:14px;">Credores no Plano</span>
            <button id="btnAddDebt" class="btn btn-sm btn-outline" type="button">+ Adicionar Banco</button>
          </div>
          <div id="superDebtsList"></div>
          <button id="btnSuperRun" class="btn btn-primary" type="button" style="margin-top:10px;">Gerar Plano 60m + Grafo Familiar</button>
        </div>

        <div>
          <div id="superVault"></div>
          <div id="superResultsContent" class="hidden">
            <div class="card">
              <div id="superBanner" class="verdict-banner INDICIO_FORTE">
                <div><div id="superBannerTitle" class="verdict-title">—</div><div id="superBannerSub" class="verdict-sub">—</div></div>
                <div id="superBannerRatio" class="verdict-ratio">0%</div>
              </div>
              <div class="kpi-grid">
                <div class="kpi bad"><div class="kpi-label">Passivo Consolidado</div><div id="superTotalDebt" class="kpi-val">—</div><div id="superHaircutSub" class="kpi-sub">—</div></div>
                <div class="kpi good accent"><div class="kpi-label">Nova Parcela do Plano</div><div id="superProposedPmt" class="kpi-val">—</div><div id="superProposedSub" class="kpi-sub">—</div></div>
                <div class="kpi good"><div class="kpi-label">Alívio Mensal Imediato</div><div id="superRelief" class="kpi-val">—</div></div>
                <div class="kpi"><div class="kpi-label">Renda Preservada</div><div id="superPreserved" class="kpi-val">—</div></div>
              </div>

              <div id="superGraphBox"></div>

              <h3 class="card-title" style="margin-top:18px;">Rateio Proporcional por Credor (Pari Passu — 60 Meses)</h3>
              <div class="table-wrap">
                <table>
                  <thead><tr><th>Credor</th><th>Saldo</th><th>Parcela Atual</th><th>Rateio %</th><th>Nova Parcela</th><th>Total Plano</th><th>Alívio/Mês</th></tr></thead>
                  <tbody id="superAllocBody"></tbody>
                </table>
              </div>
              <div class="btn-row no-print" style="margin-top:16px;">
                <button id="btnDownloadSuperExcel" class="btn btn-gold" type="button">Baixar Planilha Excel do Plano (.xls)</button>
                <button id="btnCopySuperMinute" class="btn btn-outline" type="button">Copiar Minuta Art. 104-A CDC</button>
              </div>
            </div>
            <div class="card no-print">
              <h3 class="card-title">Minuta do Plano de Pagamento em Bloco (Art. 104-A CDC)</h3>
              <textarea id="superMinute" class="petition-textarea" readonly></textarea>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ==================== PAINEL 6: LEI DE BENFORD ==================== -->
    <section id="panelBenford" class="hidden">
      <div class="grid-main">
        <div class="card input-panel">
          <h2 class="card-title">Auditoria Forense — Lei de Benford</h2>
          <div class="form-group"><label for="benfordInput">Cole os valores de lançamentos/extratos</label><textarea id="benfordInput" rows="10" placeholder="1250.40&#10;3490.00&#10;890.50"></textarea></div>
          <div class="btn-row">
            <button id="btnBenfordRun" class="btn btn-primary" style="flex:1" type="button">Executar Teste de Benford</button>
            <button id="btnBenfordSample" class="btn btn-outline" type="button">Carregar Exemplo</button>
          </div>
        </div>
        <div>
          <div id="benfordVault"></div>
          <div id="benfordResultsContent" class="hidden">
            <div class="card">
              <h2 class="card-title">Conformidade Estatística (Critério de Nigrini — MAD e Qui-Quadrado)</h2>
              <div class="kpi-grid">
                <div class="kpi"><div class="kpi-label">Amostra (N)</div><div id="benfordN" class="kpi-val">0</div></div>
                <div class="kpi"><div class="kpi-label">MAD</div><div id="benfordMad" class="kpi-val">0.00000</div></div>
                <div class="kpi"><div class="kpi-label">Chi-Square</div><div id="benfordChi" class="kpi-val">0.00</div></div>
                <div class="kpi accent"><div class="kpi-label">Classificação</div><div id="benfordStatus" class="kpi-val" style="font-size:14px">—</div></div>
              </div>
              <div class="table-wrap">
                <table>
                  <thead><tr><th>1º Dígito</th><th>Freq.</th><th>Observado %</th><th>Esperado Benford %</th><th>Desvio (p.p.)</th></tr></thead>
                  <tbody id="benfordBody"></tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </main>

  <section class="seo-section">
    <div class="card">
      <h2 class="card-title">{'Methodology & Frequently Asked Questions' if is_en else 'Base Técnica, Metodologia Pericial & Perguntas Frequentes'}</h2>
      {faqs_html}
    </div>
  </section>

  <footer class="footer">
    <div class="footer-inner">
      <div style="max-width:740px;">
        <strong>VERITAXA PRO — {'Deterministic Legal-Financial Software Suite' if is_en else 'Suíte Automatizada de Cálculos Bancários, Impugnação e Grafos Forenses'}</strong><br>
        {'VERITAXA is an automated mathematical software suite powered by official public Central Bank series (BCB/SGS). It does not constitute legal advice or individual judicial technical-assistant representation.' if is_en else 'O VERITAXA é uma suíte tecnológica automatizada de cálculos financeiro-matemáticos alimentada pelas séries públicas oficiais do Banco Central do Brasil (API SGS). Os relatórios, grafos e minutas destinam-se a subsídio técnico conferível, não configurando prestação de serviços advocatícios nem atuação pessoal de assistência técnica judicial.'}
      </div>
      <div>
        <strong>Fonte Oficial de Dados:</strong><br>
        Banco Central do Brasil (API Pública SGS)<br>
        &copy; {datetime.now(timezone.utc).year} VERITAXA PRO
      </div>
    </div>
  </footer>

  <script>window.VERITAXA_PAGE = {page_cfg_json};</script>
  <script src="{asset_base}math_engine.js"></script>
  <script src="{asset_base}bacen_client.js"></script>
  <script src="{asset_base}ccb_parser.js"></script>
  <script src="{asset_base}impugnacao_engine.js"></script>
  <script src="{asset_base}batch_engine.js"></script>
  <script src="{asset_base}graph_engine.js"></script>
  <script src="{asset_base}app.js"></script>
</body>
</html>
"""


def _render_educational_page() -> str:
    prefix = "../"
    asset_base = "../assets/"
    canonical = f"{BASE_URL}/como-funciona/"
    nav_links_html = _build_nav_html("como-funciona", False, prefix)
    page_cfg_json = json.dumps({"lang": "pt", "isEducational": True, "assetBase": asset_base})
    year = datetime.now(timezone.utc).year
    ld = {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "name": "Como Funciona o VERITAXA — Guia Visual e Educacional",
        "url": canonical,
        "description": "Entenda de forma visual, simples e intuitiva o que é o VERITAXA, por que ele existe e quais problemas bancários e periciais resolve com Grafos Interativos.",
    }
    return f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="google-site-verification" content="{GSC_TOKEN}">
  <title>Como Funciona o VERITAXA — Guia Visual e Educacional em Grafo</title>
  <meta name="description" content="Entenda de forma simples, elegante e intuitiva o que é o VERITAXA, por que ele existe e como seus Grafos Interativos revelam excessos de execução, juros abusivos e soluções de superendividamento.">
  <link rel="canonical" href="{canonical}">
  <meta property="og:title" content="Como Funciona o VERITAXA — Guia Visual e Educacional em Grafo">
  <meta property="og:description" content="Guia visual sem poluição: entenda em minutos como o VERITAXA transforma cálculos bancários complexos em clareza absoluta.">
  <meta property="og:type" content="website">
  <meta property="og:url" content="{canonical}">
  <link rel="stylesheet" href="{asset_base}style.css">
  <script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand" href="../index.html">
        <div class="brand-mark">V</div>
        <div>
          <span class="brand-name">VERITAXA</span>
          <span class="brand-sub">Suíte Jurídico-Pericial Bancária</span>
        </div>
      </a>
      <nav class="nav-links" aria-label="Navegação principal">
        {nav_links_html}
        <button id="vtxTopLicenseBtn" type="button" class="license-topbar-pill">&#128274; Acesso / Código VTX</button>
      </nav>
    </div>
  </header>

  <section class="edu-hero">
    <div class="edu-hero-inner">
      <div class="hero-badge">Guia Educacional &amp; Arquitetura Visual • Sem Juridiquês</div>
      <h1>O que é o VERITAXA e Por Que Ele Existe</h1>
      <p>
        Contratos bancários, laudos contábeis e execuções judiciais costumam ser apresentados como caixas-pretas indecifráveis.
        O VERITAXA nasceu para transformar matemática financeira de alta complexidade em <strong>prova auditável e clareza visual imediata</strong> — para advogados, peritos, magistrados e cidadãos.
      </p>
    </div>
  </section>

  <main class="edu-container">
    <section class="edu-section">
      <div class="edu-section-header">
        <span class="edu-kicker">Razão de Existir</span>
        <h2>Três Dores Reais que o VERITAXA Resolve</h2>
        <p>Mais do que uma calculadora, o VERITAXA foi concebido para eliminar o abismo entre o rigor da perícia matemática e a compreensão humana do problema.</p>
      </div>
      <div class="edu-pillars-3">
        <article class="edu-pillar-card">
          <div class="edu-pillar-num">01 / TRANSPARÊNCIA</div>
          <h3>O Fim da Caixa-Preta Bancária</h3>
          <p>Seguros embutidos, tarifas financiadas e taxas acima da média oficial do Banco Central multiplicam dívidas silenciosamente. O VERITAXA expõe cada centavo de forma verificável.</p>
        </article>
        <article class="edu-pillar-card">
          <div class="edu-pillar-num">02 / RIGOR PERICIAL</div>
          <h3>Matemática Determinística, Não Achismo</h3>
          <p>Diferente de chats genéricos de IA que erram contas de juros compostos, toda a matemática roda em motor determinístico com planilhas Excel de fórmulas abertas — zero alucinação.</p>
        </article>
        <article class="edu-pillar-card">
          <div class="edu-pillar-num">03 / CLAREZA VISUAL</div>
          <h3>Grafos que Qualquer Pessoa Entende</h3>
          <p>Em vez de depender apenas de tabelas áridas com 84 linhas, o VERITAXA desenha Grafos Interativos que mostram, em um olhar, de onde veio o prejuízo e qual é o valor justo.</p>
        </article>
      </div>
    </section>

    <section class="edu-section">
      <div class="edu-section-header">
        <span class="edu-kicker">Visão Panorâmica em Grafo</span>
        <h2>Como o VERITAXA Conecta Problemas Reais a Soluções Prontas</h2>
        <p>Explore o mapa interativo abaixo: ao passar o mouse ou clicar em qualquer bloco, o grafo ilumina exatamente o caminho da dor até a entrega pronta.</p>
      </div>
      <div id="eduEcosystemGraph"></div>
    </section>

    <section class="edu-section">
      <div class="edu-section-header">
        <span class="edu-kicker">Anatomia Didática Interativa</span>
        <h2>Entenda em 30 Segundos o Que o VERITAXA Faz em Cada Cenário</h2>
        <p>Alterne entre os três grandes problemas atendidos pela plataforma e clique nos nós do grafo para ler a explicação em linguagem simples.</p>
      </div>
      <div id="eduAnatomyExplorer"></div>
    </section>

    <section class="edu-section">
      <div class="edu-section-header">
        <span class="edu-kicker">Ecossistema Completo</span>
        <h2>Os 6 Módulos da Suíte Explicados de Forma Simples</h2>
        <p>Cada módulo resolve uma necessidade prática específica — todos integrados à mesma base oficial do Banco Central e visualizações em Grafo.</p>
      </div>
      <div class="edu-modules-grid">
        <article class="edu-module-card">
          <div>
            <span class="edu-module-tag gold">Carro-Chefe • IA Híbrida</span>
            <h3>1. Impugnação de Cálculos</h3>
            <p>Confronta a Sentença contra o laudo ou cálculo da parte contrária, apura o Excesso de Execução (art. 525 CPC) e redige os tópicos da impugnação com rigor matemático.</p>
          </div>
          <a class="edu-module-link" href="../impugnacao-de-calculos/">Conhecer Impugnação &rarr;</a>
        </article>
        <article class="edu-module-card">
          <div>
            <span class="edu-module-tag">Escala para Escritórios</span>
            <h3>2. Lote para Escritórios</h3>
            <p>Audita vários contratos bancários simultaneamente (multi-PDF ou CSV) contra o BACEN, gera a Petição Inicial Integrada e transfere o lote em 1 clique para o Plano 60m.</p>
          </div>
          <a class="edu-module-link" href="../revisao-em-lote/">Conhecer Lote para Escritórios &rarr;</a>
        </article>
        <article class="edu-module-card">
          <div>
            <span class="edu-module-tag">Revisão Individual</span>
            <h3>3. Auditoria de Contrato &amp; BACEN</h3>
            <p>Descobre a taxa real embutida no empréstimo (Consignado, CDC, Capital de Giro, Imobiliário), expurga tarifas em cascata e entrega Price, SAC, Gauss, Excel aberto e 8 Quesitos.</p>
          </div>
          <a class="edu-module-link" href="../consignado/">Conhecer Auditoria &rarr;</a>
        </article>
        <article class="edu-module-card">
          <div>
            <span class="edu-module-tag">INSS &amp; Servidores</span>
            <h3>4. Conversão RMC / RCC</h3>
            <p>Converte descontos perpétuos de cartão de crédito consignado em empréstimo consignado tradicional à Taxa Média do BACEN, apurando o indébito simples e em dobro.</p>
          </div>
          <a class="edu-module-link" href="../rmc-rcc/">Conhecer RMC / RCC &rarr;</a>
        </article>
        <article class="edu-module-card">
          <div>
            <span class="edu-module-tag">Lei nº 14.181/2021</span>
            <h3>5. Superendividamento (60m)</h3>
            <p>Protege o Mínimo Existencial da família, organiza todos os credores em um plano proporcional de até 60 meses e gera Grafo didático ideal para audiências de conciliação.</p>
          </div>
          <a class="edu-module-link" href="../superendividamento/">Conhecer Superendividamento &rarr;</a>
        </article>
        <article class="edu-module-card">
          <div>
            <span class="edu-module-tag">Auditoria Forense</span>
            <h3>6. Lei de Benford</h3>
            <p>Aplica análise estatística forense (critérios de Nigrini — MAD e Qui-Quadrado) sobre extratos e lançamentos contábeis para rastrear anomalias numéricas em massa.</p>
          </div>
          <a class="edu-module-link" href="../capital-de-giro/">Conhecer Auditoria PJ &rarr;</a>
        </article>
      </div>
    </section>

    <section class="edu-section">
      <div class="edu-section-header">
        <span class="edu-kicker">Arquitetura &amp; Segurança</span>
        <h2>Por Que Profissionais Exigentes Escolhem o VERITAXA</h2>
      </div>
      <div class="edu-trust-strip">
        <div class="edu-trust-item">
          <strong>Zero Alucinação Matemática</strong>
          <span>Todas as cifras vêm de fórmulas determinísticas conferíveis no Excel; a IA apenas estrutura o texto sobre números auditados.</span>
        </div>
        <div class="edu-trust-item">
          <strong>API Oficial do Banco Central</strong>
          <span>Consulta direta às séries públicas SGS do BACEN para a modalidade e o mês exatos de contratação.</span>
        </div>
        <div class="edu-trust-item">
          <strong>Privacidade Total (LGPD)</strong>
          <span>A leitura dos PDFs de sentenças, laudos e CCBs acontece 100% dentro do seu navegador, sem expor dados sigilosos dos clientes.</span>
        </div>
        <div class="edu-trust-item">
          <strong>Liberação em 2 Segundos</strong>
          <span>Plataforma 100% self-service via Pix ou Cartão (Mercado Pago): acesso liberado automaticamente, sem filas e sem reuniões.</span>
        </div>
      </div>
    </section>

    <section class="edu-cta-banner">
      <h2>Pronto para Auditar um Caso Real com Clareza Absoluta?</h2>
      <p>Escolha o acesso ideal para a sua necessidade — desde passes avulsos para uma impugnação urgente até assinaturas completas para escritórios.</p>
      <div class="btn-row" style="justify-content:center;">
        <button id="btnEduOpenPlans" type="button" class="btn btn-gold">Ver Planos &amp; Liberar Acesso</button>
        <a href="../index.html" class="btn btn-outline" style="background:rgba(255,255,255,0.08);color:#fff;border-color:rgba(255,255,255,0.28);text-decoration:none;">Ir para a Suíte de Ferramentas</a>
      </div>
    </section>
  </main>

  <footer class="footer">
    <div class="footer-inner">
      <div style="max-width:740px;">
        <strong>VERITAXA PRO — Suíte Automatizada de Cálculos Bancários, Impugnação e Grafos Forenses</strong><br>
        O VERITAXA é uma suíte tecnológica automatizada de cálculos financeiro-matemáticos alimentada pelas séries públicas oficiais do Banco Central do Brasil (API SGS). Os relatórios, grafos e minutas destinam-se a subsídio técnico conferível, não configurando prestação de serviços advocatícios nem atuação pessoal de assistência técnica judicial.
      </div>
      <div>
        <strong>Fonte Oficial de Dados:</strong><br>
        Banco Central do Brasil (API Pública SGS)<br>
        &copy; {year} VERITAXA PRO
      </div>
    </div>
  </footer>

  <script>window.VERITAXA_PAGE = {page_cfg_json};</script>
  <script src="{asset_base}graph_engine.js"></script>
  <script src="{asset_base}app.js"></script>
</body>
</html>
"""


def build_all(root_dir: Path, refresh_bacen: bool = True) -> None:
    web_dir = root_dir / "web"
    assets_dir = web_dir / "assets"
    assets_dir.mkdir(parents=True, exist_ok=True)

    snapshot_path = assets_dir / "bacen_snapshot.json"
    if refresh_bacen or not snapshot_path.exists():
        build_bacen_snapshot(snapshot_path, start_ddmmyyyy="01/01/2017")

    urls: list[str] = []
    for spec in PAGES:
        out_dir = web_dir if spec.slug == "" else (web_dir / spec.slug)
        out_dir.mkdir(parents=True, exist_ok=True)
        out_file = out_dir / "index.html"
        out_file.write_text(_render_page(spec), encoding="utf-8")
        urls.append(f"{BASE_URL}/" if spec.slug == "" else f"{BASE_URL}/{spec.slug}/")
        logger.info("Generated SEO page: %s", out_file)

    edu_dir = web_dir / "como-funciona"
    edu_dir.mkdir(parents=True, exist_ok=True)
    edu_file = edu_dir / "index.html"
    edu_file.write_text(_render_educational_page(), encoding="utf-8")
    urls.append(f"{BASE_URL}/como-funciona/")
    logger.info("Generated Educational page: %s", edu_file)

    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    url_entries = "\n".join(
        f"  <url><loc>{u}</loc><lastmod>{today}</lastmod><changefreq>weekly</changefreq><priority>{'1.0' if u == BASE_URL + '/' else '0.95' if 'como-funciona' in u else '0.90' if ('impugnacao' in u or 'lote' in u) else '0.85'}</priority></url>"
        for u in urls
    )
    sitemap = f"""<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
{url_entries}
</urlset>
"""
    (web_dir / "sitemap.xml").write_text(sitemap, encoding="utf-8")

    robots = f"""User-agent: *
Allow: /

Sitemap: {BASE_URL}/sitemap.xml
"""
    (web_dir / "robots.txt").write_text(robots, encoding="utf-8")


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s | %(levelname)s | %(message)s")
    build_all(Path(__file__).resolve().parent.parent, refresh_bacen=True)
