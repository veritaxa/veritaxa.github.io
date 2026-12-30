"""Gerador estático de SEO programático do VERITAXA (7 páginas BR + EN, JSON-LD, sitemap.xml, robots.txt e snapshot BACEN)."""
from __future__ import annotations

import json
import logging
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path

from engine.bacen import build_bacen_snapshot

logger = logging.getLogger(__name__)

BASE_URL = "https://veritaxa.pages.dev"  # Atualize facilmente quando apontar domínio próprio


@dataclass(frozen=True)
class PageSpec:
    slug: str  # "" para raiz, "consignado", "rmc-rcc", "veiculos-cdc", "capital-de-giro", "imobiliario", "en"
    lang: str  # "pt" | "en"
    title: str
    meta_desc: str
    badge: str
    h1: str
    subtitle: str
    default_modality: str
    default_mode: str  # "contract" | "rmc" | "benford"
    sample_label: str
    sample_principal: float
    sample_fees: float
    sample_installment: float
    sample_n: int
    sample_paid: int
    sample_date: str
    sample_declared: str
    faqs: list[tuple[str, str]]


PAGES: list[PageSpec] = [
    PageSpec(
        slug="",
        lang="pt",
        title="VERITAXA — Calculadora de Perícia Bancária e Juros Abusivos (Taxa Média Oficial BACEN)",
        meta_desc="Audite contratos bancários em segundos com a Taxa Média Oficial do Banco Central (API SGS ao vivo). Calcule TIR real, Price, SAC, Método de Gauss (MAJS), revisão de consignado, RMC/RCC, veículos e capital de giro.",
        badge="API Oficial Banco Central (SGS) • Motor Pericial Auditável • 100% Online",
        h1="Perícia Bancária & Auditoria de Juros com Taxa Média Oficial do BACEN",
        subtitle="Descubra a taxa efetiva real (TIR) cobrada pelo banco, compare automaticamente com a série oficial do Banco Central na data do contrato e gere memória de cálculo em Price, SAC e Método de Gauss (MAJS).",
        default_modality="consignado_inss",
        default_mode="contract",
        sample_label="Empréstimo Consignado INSS — Exemplo",
        sample_principal=30000.00,
        sample_fees=1800.00,
        sample_installment=895.00,
        sample_n=84,
        sample_paid=24,
        sample_date="2024-06",
        sample_declared="2.10",
        faqs=[
            ("Como o VERITAXA verifica se há indício de juros abusivos?", "O motor calcula a Taxa Interna de Retorno (TIR) real do fluxo de parcelas sobre o valor efetivamente liberado (expurgando seguros e tarifas embutidas) e compara diretamente com a Taxa Média de Mercado oficial divulgada pelo Banco Central do Brasil (API SGS) para a mesma modalidade e mês da contratação, seguindo o parâmetro de referência do STJ (REsp 1.061.530/RS)."),
            ("Quais metodologias de recálculo o sistema apresenta?", "Apresentamos três cenários auditáveis lado a lado: (1) Recálculo pela Taxa Média Oficial do BACEN na Tabela Price; (2) Recálculo pela Taxa Média BACEN no Sistema SAC; e (3) Recálculo pelo Método de Gauss / MAJS (juros simples lineares, sem capitalização composta)."),
            ("A Planilha Excel exportada tem fórmulas abertas?", "Sim. A planilha exportada inclui 3 abas completas (Resumo Pericial, Evolução Price BACEN e Evolução Gauss/MAJS) com fórmulas nativas abertas conferíveis no Microsoft Excel e no LibreOffice Calc."),
        ],
    ),
    PageSpec(
        slug="consignado",
        lang="pt",
        title="Calculadora de Juros Abusivos em Empréstimo Consignado INSS e Servidor — VERITAXA",
        meta_desc="Calcule juros abusivos em empréstimo consignado INSS, servidor público e CLT comparando com as séries oficiais 25468, 25467 e 25466 do Banco Central. Recálculo Price, SAC e Gauss com planilha aberta.",
        badge="Séries Oficiais BACEN 25468 (INSS) • 25467 (Público) • 25466 (Privado)",
        h1="Calculadora Pericial de Empréstimo Consignado (INSS, Público e Privado)",
        subtitle="Verifique se a taxa efetiva do consignado superou a Taxa Média Oficial do BACEN na data da contratação, expurgue seguro prestamista embutido e simule a restituição simples e em dobro (CDC).",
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
        faqs=[
            ("Qual série do BACEN é usada na perícia de consignado INSS?", "Para aposentados e pensionistas do INSS utiliza-se a Série SGS 25468 (Taxa média mensal de juros — Crédito pessoal consignado para aposentados e pensionistas do INSS). Para servidores públicos utiliza-se a Série 25467 e para setor privado a Série 25466."),
            ("Seguro prestamista embutido altera a taxa efetiva real?", "Sim. Quando o banco financia seguro prestamista ou tarifas sem escolha livre do consumidor (venda casada), o valor efetivamente liberado na conta é menor que o valor financiado no contrato — elevando a taxa real (TIR) cobrada sobre o dinheiro recebido."),
        ],
    ),
    PageSpec(
        slug="rmc-rcc",
        lang="pt",
        title="Simulador de Revisão RMC e RCC (Cartão de Crédito Consignado INSS) — VERITAXA",
        meta_desc="Calcule a conversão de Cartão de Crédito Consignado (RMC / RCC) em Empréstimo Consignado Tradicional com a Série 25468 do BACEN. Veja quanto já foi descontado a maior e o indébito simples e em dobro.",
        badge="Revisão RMC & RCC • Conversão em Consignado Tradicional (SGS 25468)",
        h1="Simulador Pericial de Revisão de RMC e RCC (Cartão Consignado)",
        subtitle="Compare os descontos perpétuos do cartão consignado (RMC/RCC) no benefício com um empréstimo consignado tradicional à Taxa Média do BACEN e apure o saldo justo ou a restituição devida.",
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
        faqs=[
            ("Como funciona o cálculo revisional de RMC e RCC?", "Na revisão judicial de Reserva de Margem Consignável (RMC) ou Cartão Consignado de Benefício (RCC), converte-se o saque inicial realizado pelo beneficiário em um empréstimo consignado comum de prazo determinado (ex.: 84 meses) à taxa média do BACEN (SGS 25468), confrontando o total já descontado no contracheque com o valor devido na modalidade tradicional."),
            ("O desconto de RMC nunca acaba?", "Quando o desconto mensal cobre apenas o pagamento mínimo da fatura rotativa do cartão consignado, o saldo devedor principal praticamente não reduz, gerando cobrança por anos sem amortização efetiva."),
        ],
    ),
    PageSpec(
        slug="veiculos-cdc",
        lang="pt",
        title="Calculadora Revisional de Financiamento de Veículos (CDC — BACEN 25471) — VERITAXA",
        meta_desc="Audite financiamento de veículos (CDC) com a Série Oficial 25471 do Banco Central. Apure taxa efetiva real, tarifas de avaliação/registro, seguro embutido e economia total em Price, SAC e Gauss.",
        badge="Série Oficial BACEN 25471 • Aquisição de Veículos Pessoa Física (CDC)",
        h1="Calculadora Revisional de Financiamento de Veículos (CDC)",
        subtitle="Confira se os juros do financiamento automotivo superaram a média do BACEN na data da assinatura e quantifique o impacto de tarifas de avaliação, registro de contrato e seguro prestamista.",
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
        faqs=[
            ("Qual série do Banco Central vale para financiamento de carro?", "A série oficial mensal do Banco Central para aquisição de veículos por pessoas físicas é o código SGS 25471."),
            ("Como detectar tarifas embutidas no financiamento de veículos?", "Verifique na Cédula de Crédito Bancário (CCB) a diferença entre o valor entregue à concessionária/vendedor e o Valor Total Financiado: itens como Seguro Prestamista, Tarifa de Avaliação de Bem (sem comprovação de serviço) e serviços de terceiros entram no campo 'Tarifas/Seguros Embutidos' para recalcular a TIR real."),
        ],
    ),
    PageSpec(
        slug="capital-de-giro",
        lang="pt",
        title="Perícia em Capital de Giro Empresarial (PJ — BACEN 25441 e 25442) — VERITAXA",
        meta_desc="Auditoria econômico-financeira de contratos de Capital de Giro PJ, CCB e empréstimos empresariais com as séries 25441, 25442 e 25444 do Banco Central. Planilha auditável com fórmulas abertas.",
        badge="Séries Oficiais BACEN 25441 (<=365d) • 25442 (>365d) • 25444 (Total PJ)",
        h1="Auditoria Pericial de Capital de Giro e Contratos Empresariais (PJ)",
        subtitle="Apure o Custo Efetivo real de CCBs e linhas de Capital de Giro para empresas, compare com a média oficial de mercado do BACEN e gere memória de cálculo completa para renegociação ou revisão.",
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
        faqs=[
            ("Qual série BACEN usar para Capital de Giro PJ?", "Para operações com prazo até 365 dias utiliza-se a Série SGS 25441; para prazos superiores a 365 dias utiliza-se a Série SGS 25442 (ou 25444 para o consolidado total de Capital de Giro PJ)."),
            ("O VERITAXA inclui auditoria forense de extratos empresariais?", "Sim. Na aba 'Auditoria Forense (Lei de Benford)' você pode colar séries de débitos, tarifas ou lançamentos financeiros para rodar o teste estatístico de primeiro dígito (critério de Nigrini — MAD e Qui-Quadrado)."),
        ],
    ),
    PageSpec(
        slug="imobiliario",
        lang="pt",
        title="Perícia de Financiamento Imobiliário SFH e SFI (SAC, Price e Gauss) — VERITAXA",
        meta_desc="Simule e audite financiamentos imobiliários SFH (Série BACEN 25498) e SFI (Série 25497). Compare amortização Price, SAC e Método de Gauss (MAJS) com planilha Excel de fórmulas abertas.",
        badge="Séries Oficiais BACEN 25498 (SFH Regulado) • 25497 (SFI Mercado)",
        h1="Perícia de Financiamento Imobiliário — SFH e SFI (SAC vs. Price vs. Gauss)",
        subtitle="Compare a taxa efetiva do contrato habitacional com as séries oficiais do Banco Central para taxas reguladas (SFH) e de mercado (SFI) e visualize a curva de evolução do saldo devedor.",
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
        faqs=[
            ("Qual a diferença entre as séries 25498 e 25497 do BACEN?", "A Série SGS 25498 registra a taxa média mensal de financiamentos imobiliários com taxas reguladas (Sistema Financeiro da Habitação — SFH), enquanto a Série SGS 25497 registra financiamentos imobiliários com taxas de mercado (SFI)."),
            ("Por que comparar Price, SAC e Método de Gauss em contratos longos?", "Em prazos de 180 a 360 meses, pequenas diferenças na taxa efetiva ou no critério de amortização produzem variações de dezenas ou centenas de milhares de reais no total pago e no saldo devedor intermediário."),
        ],
    ),
    PageSpec(
        slug="superendividamento",
        lang="pt",
        title="Calculadora de Superendividamento (Lei 14.181/2021) — Plano de 5 Anos e Mínimo Existencial | VERITAXA",
        meta_desc="Gere o Plano de Pagamento de Superendividamento em até 60 meses (art. 104-A do CDC) preservando o Mínimo Existencial com rateio proporcional entre bancos, minuta pronta e Excel aberto.",
        badge="Lei nº 14.181/2021 (Art. 104-A CDC) • Plano em Bloco 60 Meses • Mínimo Existencial",
        h1="Calculadora de Superendividamento — Plano de Pagamento em 5 Anos (Lei 14.181/2021)",
        subtitle="Calcule o comprometimento atual da renda, preserve o Mínimo Existencial, faça o rateio proporcional entre múltiplos bancos em até 60 meses (com carência de até 180 dias) e exporte a minuta e a planilha para audiência em bloco.",
        default_modality="consignado_inss",
        default_mode="super",
        sample_label="Revisão Complementar de Contrato — Superendividamento",
        sample_principal=28000.00,
        sample_fees=1500.00,
        sample_installment=1120.00,
        sample_n=60,
        sample_paid=12,
        sample_date="2024-06",
        sample_declared="2.30",
        faqs=[
            ("Qual o prazo máximo e a carência do Plano de Superendividamento na Lei 14.181/2021?", "Nos termos do art. 104-A, § 1º, do Código de Defesa do Consumidor (incluído pela Lei nº 14.181/2021), o plano judicial de pagamento tem prazo máximo de 5 anos (60 meses), preservando o mínimo existencial e admitindo carência inicial de até 180 dias para o pagamento da primeira parcela."),
            ("Como é feito o rateio entre múltiplos bancos no plano de repactuação?", "O VERITAXA distribui a capacidade mensal disponível (renda líquida menos despesas essenciais, respeitado o teto percentual de comprometimento) de forma proporcional (pari passu) ao saldo devedor de cada credor, gerando tabela aberta em Excel e minuta pronta para audiência de conciliação em bloco."),
            ("Quais dívidas podem entrar no plano de superendividamento?", "Em geral, entram dívidas de consumo vencidas e vincendas (empréstimos pessoais, cartões, cheque especial, crediários e consignados sob avaliação judicial), excluídas dívidas com garantia real, financiamentos imobiliários, crédito rural e obrigações alimentares (art. 104-A, § 1º, CDC)."),
        ],
    ),
    PageSpec(
        slug="en",
        lang="en",
        title="VERITAXA — Global Forensic Loan, APR & Interest-Rate Auditor",
        meta_desc="Deterministic forensic loan auditing engine: compute true effective APR/IRR on net cash released, detect hidden fees, compare Fixed/SAC/Simple-Interest amortization, run Benford's Law tests, and export auditable Excel spreadsheets.",
        badge="Deterministic Math Engine • Zero-Hallucination Loan & APR Forensics",
        h1="VERITAXA — Forensic Loan, APR & Interest-Rate Auditor",
        subtitle="Verify true effective interest rates (IRR/APR) on net proceeds, expose hidden embedded fees, compare amortization schedules (Price, Constant Principal SAC, Linear Simple-Interest Gauss), and run Benford's Law forensic tests on statements.",
        default_modality="consignado_inss",
        default_mode="contract",
        sample_label="Consumer Installment Loan — Forensic APR Audit",
        sample_principal=30000.00,
        sample_fees=1800.00,
        sample_installment=895.00,
        sample_n=84,
        sample_paid=24,
        sample_date="2024-06",
        sample_declared="2.10",
        faqs=[
            ("Why use a deterministic forensic engine instead of asking an LLM to check loan math?", "Large Language Models routinely hallucinate compound-interest IRR and amortization tables. VERITAXA performs exact numerical root-finding (IRR/APR) and generates full row-by-row schedules with open Excel formulas that any auditor or court expert can independently verify."),
            ("What does the embedded fee audit reveal?", "When origination fees, credit insurance, or bundled add-ons are financed into the loan principal rather than disbursed to the borrower, the true effective APR on net cash received can be substantially higher than the headline stated rate."),
        ],
    ),
]


def _render_page(spec: PageSpec) -> str:
    is_en = spec.lang == "en"
    prefix = "" if spec.slug == "" else "../"
    asset_base = f"{prefix}assets/"
    canonical = f"{BASE_URL}/" if spec.slug == "" else f"{BASE_URL}/{spec.slug}/"

    nav_items = [
        ("", "Início", "Hub"),
        ("consignado/", "Consignado", "Payroll"),
        ("rmc-rcc/", "RMC / RCC", "RMC/RCC"),
        ("superendividamento/", "Superendividamento", "Debt Plan"),
        ("veiculos-cdc/", "Veículos CDC", "Auto CDC"),
        ("capital-de-giro/", "Capital de Giro PJ", "Corporate"),
        ("imobiliario/", "Imobiliário", "Mortgage"),
    ]
    nav_html = []
    for path, lbl_pt, lbl_en in nav_items:
        href = f"{prefix}{path}" if path else (f"{prefix}index.html" if prefix else "./")
        active = "active" if (spec.slug + "/" == path or (spec.slug == "" and path == "")) else ""
        nav_html.append(f'<a href="{href}" class="{active}">{lbl_en if is_en else lbl_pt}</a>')

    lang_href = f"{prefix}index.html" if is_en else f"{prefix}en/"
    lang_lbl = "PT-BR" if is_en else "EN (Global)"
    nav_html.append(f'<a href="{lang_href}" class="lang-pill">{lang_lbl}</a>')

    faq_ld = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
            {
                "@type": "Question",
                "name": q,
                "acceptedAnswer": {"@type": "Answer", "text": a},
            }
            for q, a in spec.faqs
        ],
    }
    app_ld = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "VERITAXA",
        "applicationCategory": "FinanceApplication",
        "operatingSystem": "Web",
        "url": canonical,
        "description": spec.meta_desc,
        "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD" if is_en else "BRL"},
    }

    faqs_html = "\n".join(
        f'<div class="faq-item"><div class="faq-q">{q}</div><p class="faq-a">{a}</p></div>'
        for q, a in spec.faqs
    )

    page_cfg_json = json.dumps(
        {
            "lang": spec.lang,
            "defaultModality": spec.default_modality,
            "defaultMode": spec.default_mode,
            "assetBase": asset_base,
        }
    )

    currency_unit = "USD" if is_en else "R$"
    return f"""<!DOCTYPE html>
<html lang="{ 'en' if is_en else 'pt-BR' }">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="google-site-verification" content="qMlfA9Z-RoUoKCqY-fnS0aMi3BN7A_kAeBvF-9k6fK0">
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
          <span class="brand-sub">{'Forensic Loan & APR Auditor' if is_en else 'Perícia Bancária & Auditoria de Juros'}</span>
        </div>
      </a>
      <nav class="nav-links" aria-label="Navegação principal">
        {''.join(nav_html)}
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
      <button class="mode-tab active" data-mode="contract" type="button">
        {'1. Loan & APR Forensic Audit' if is_en else '1. Auditoria de Contrato & BACEN'}
      </button>
      <button class="mode-tab" data-mode="rmc" type="button">
        {'2. RMC/RCC Conversion' if is_en else '2. Conversão RMC / RCC'}
      </button>
      <button class="mode-tab" data-mode="super" type="button">
        {'3. 60-Mo Debt Plan (Law 14.181)' if is_en else '3. Superendividamento (Lei 14.181)'}
      </button>
      <button class="mode-tab" data-mode="benford" type="button">
        {'4. Benford Law Forensics' if is_en else '4. Auditoria Forense (Benford)'}
      </button>
    </div>

    <!-- ==================== PAINEL 1: AUDITORIA DE CONTRATO ==================== -->
    <section id="panelContract">
      <div class="grid-main">
        <div class="card input-panel">
          <h2 class="card-title">{'Contract Parameters' if is_en else 'Dados do Contrato Bancário'}</h2>

          <div class="ccb-box no-print">
            <div class="ccb-box-head">
              <strong style="font-size:12.5px;color:#0b1d2e;">{'Smart Loan PDF Reader' if is_en else 'Leitor Automático de PDF da CCB / Contrato'}</strong>
              <span class="ccb-badge">{'100% Local • Privacy' if is_en else '100% Local • LGPD'}</span>
            </div>
            <div class="hint" style="margin:0 0 8px;">{'Drop a loan PDF to auto-fill values & hidden fees. Your file never leaves your browser.' if is_en else 'Selecione o PDF da CCB para extrair valores, taxa e seguros automaticamente. O arquivo não sai do seu computador.'}</div>
            <div class="btn-row" style="align-items:center;">
              <input id="ccbPdfInput" type="file" accept=".pdf,application/pdf" style="padding:5px;font-size:12px;flex:1;">
              <button id="btnCcbSample" class="btn btn-sm btn-outline" type="button">{'Demo PDF' if is_en else 'Testar CCB'}</button>
            </div>
            <div id="ccbStatus" class="ccb-status"></div>
          </div>

          <div class="form-group">
            <label for="contractLabel">{'Contract Reference' if is_en else 'Identificação do Contrato (opcional)'}</label>
            <input id="contractLabel" type="text" value="{spec.sample_label}">
          </div>

          <div class="form-group">
            <label for="modality">{'Credit Modality (Official BCB Series)' if is_en else 'Modalidade de Crédito (Série Oficial BACEN)'}</label>
            <select id="modality"></select>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="contractDate">{'Origination Month' if is_en else 'Mês/Ano Contratação'}</label>
              <input id="contractDate" type="month" value="{spec.sample_date}">
            </div>
            <div class="form-group">
              <label for="bacenRate">{'Benchmark Rate (% mo)' if is_en else 'Taxa Média BACEN (% a.m.)'}</label>
              <input id="bacenRate" type="number" step="0.01" min="0.01" value="1.80">
            </div>
          </div>

          <div id="bacenStatus" class="bacen-pill loading">
            {'Loading official Central Bank rate...' if is_en else 'Carregando taxa média oficial do BACEN...'}
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="principal">{f'Contracted Principal ({currency_unit})' if is_en else 'Valor Financiado (R$)'}</label>
              <input id="principal" type="number" step="100" min="1" value="{spec.sample_principal:.2f}">
            </div>
            <div class="form-group">
              <label for="embeddedFees">{f'Hidden Fees/Insurance ({currency_unit})' if is_en else 'Total Tarifas/Seguros (R$)'}</label>
              <input id="embeddedFees" type="number" step="50" min="0" value="{spec.sample_fees:.2f}">
            </div>
          </div>

          <details id="stjAccordion" class="stj-accordion">
            <summary>
              <span>{'Itemize Undue Fees / Insurance (Cascade Audit)' if is_en else 'Detalhar Tarifas Indevidas (Temas STJ 972, 958 e 618)'}</span>
              <span>&#9662;</span>
            </summary>
            <div style="margin-top:10px;">
              <div class="form-row">
                <div class="form-group">
                  <label for="feeSeguro">{'Credit Insurance' if is_en else 'Seguro Prestamista (T. 972)'}</label>
                  <input id="feeSeguro" type="number" step="50" min="0" value="{spec.sample_fees:.2f}">
                </div>
                <div class="form-group">
                  <label for="feeAvaliacao">{'Appraisal Fee' if is_en else 'Tarifa Avaliação (T. 958)'}</label>
                  <input id="feeAvaliacao" type="number" step="50" min="0" value="0.00">
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label for="feeRegistro">{'Registration Fee' if is_en else 'Registro Contrato (T. 958)'}</label>
                  <input id="feeRegistro" type="number" step="50" min="0" value="0.00">
                </div>
                <div class="form-group">
                  <label for="feeTerceiros">{'3rd-Party Services' if is_en else 'Serv. Terceiros (T. 958)'}</label>
                  <input id="feeTerceiros" type="number" step="50" min="0" value="0.00">
                </div>
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label for="feeTac">{'Origination / Other Fees' if is_en else 'TAC / TEC / Cadastro / Outras (T. 618)'}</label>
                <input id="feeTac" type="number" step="50" min="0" value="0.00">
              </div>
            </div>
          </details>

          <div class="form-row">
            <div class="form-group">
              <label for="installment">{f'Monthly Payment ({currency_unit})' if is_en else 'Valor da Parcela (R$)'}</label>
              <input id="installment" type="number" step="10" min="1" value="{spec.sample_installment:.2f}">
            </div>
            <div class="form-group">
              <label for="declaredRate">{'Stated Rate (% mo, opt.)' if is_en else 'Taxa Informada no Contrato (% a.m.)'}</label>
              <input id="declaredRate" type="number" step="0.01" min="0" value="{spec.sample_declared}">
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="totalInstallments">{'Total Term (months)' if is_en else 'Prazo Total (parcelas)'}</label>
              <input id="totalInstallments" type="number" step="1" min="1" max="600" value="{spec.sample_n}">
            </div>
            <div class="form-group">
              <label for="paidInstallments">{'Installments Paid' if is_en else 'Parcelas Já Pagas'}</label>
              <input id="paidInstallments" type="number" step="1" min="0" max="600" value="{spec.sample_paid}">
            </div>
          </div>

          <button id="btnCalculate" class="btn btn-primary" type="button">
            {'Run Forensic Recalculation' if is_en else 'Auditar Contrato e Recalcular Agora'}
          </button>
        </div>

        <div>
          <div class="card">
            <div id="verdictBanner" class="verdict-banner CONFORME">
              <div>
                <div id="verdictTitle" class="verdict-title">...</div>
                <div id="verdictSub" class="verdict-sub">...</div>
              </div>
              <div id="verdictRatio" class="verdict-ratio">1,00x</div>
            </div>

            <div id="cascadeAlert" class="cascade-banner hidden"></div>

            <div class="kpi-grid">
              <div class="kpi bad">
                <div class="kpi-label">{'True Effective IRR' if is_en else 'Taxa Efetiva Real'}</div>
                <div id="kpiRealRate" class="kpi-val">—</div>
                <div id="kpiRealRateSub" class="kpi-sub">—</div>
              </div>
              <div class="kpi">
                <div class="kpi-label">{'Benchmark Rate' if is_en else 'Taxa Média BACEN'}</div>
                <div id="kpiBacenRate" class="kpi-val">—</div>
                <div id="kpiBacenRateSub" class="kpi-sub">—</div>
              </div>
              <div class="kpi good accent">
                <div class="kpi-label">{'Total Contract Savings' if is_en else 'Economia Total (Price BACEN)'}</div>
                <div id="kpiSavings" class="kpi-val">—</div>
                <div id="kpiSavingsSub" class="kpi-sub">—</div>
              </div>
              <div class="kpi good">
                <div class="kpi-label">{'Paid Overcharge (1x)' if is_en else 'Indébito Pago Simples'}</div>
                <div id="kpiRefund" class="kpi-val">—</div>
                <div id="kpiRefundSub" class="kpi-sub">—</div>
              </div>
            </div>

            <h3 class="card-title">{'Recalculation Scenarios Comparison' if is_en else 'Comparativo Pericial dos 3 Cenários de Recálculo'}</h3>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{'Scenario' if is_en else 'Cenário Metodológico'}</th>
                    <th>{'1st Payment' if is_en else '1ª Parcela'}</th>
                    <th>{'Bank Total' if is_en else 'Total Banco'}</th>
                    <th>{'Fair Total' if is_en else 'Total Recalc.'}</th>
                    <th>{'Total Savings' if is_en else 'Economia Total'}</th>
                    <th>{'Paid Overcharge (1x)' if is_en else 'Indébito Pago (1x)'}</th>
                    <th>{'Double (2x)' if is_en else 'Dobro CDC (2x)'}</th>
                  </tr>
                </thead>
                <tbody id="scenariosBody"></tbody>
              </table>
            </div>

            <div class="chart-box">
              <div class="chart-legend">
                <span><i class="dot" style="background:#b91c1c"></i>{'Bank Original Balance' if is_en else 'Saldo Devedor Banco (Original)'}</span>
                <span><i class="dot" style="background:#0f766e"></i>{'Benchmark Rate (Price)' if is_en else 'Recálculo Taxa Média BACEN (Price)'}</span>
                <span><i class="dot" style="background:#c89b3c"></i>{'Simple Interest (Gauss/MAJS)' if is_en else 'Método de Gauss / MAJS (Juros Simples)'}</span>
              </div>
              <div id="balanceChart"></div>
            </div>

            <div class="pro-box no-print">
              <h3>{'Auditable Forensic Package (Open Formulas Excel + PDF Memo)' if is_en else 'Pacote Pericial Auditável (Planilha Excel com Fórmulas Abertas + Laudo PDF)'}</h3>
              <p>{'Instant self-service export — no meetings or manual turnaround. Every formula is unlocked for independent audit.' if is_en else 'Exportação instantânea 100% self-service. Planilha completa com 3 abas de fórmulas abertas conferíveis no Excel + Memória de Cálculo formatada em PDF.'}</p>
              <div class="pro-features">
                <div>&#10003; {'3-Tab Excel Workbook with live formulas' if is_en else 'Planilha Excel 3 abas com fórmulas abertas'}</div>
                <div>&#10003; {'Price + SAC + Gauss/MAJS side-by-side' if is_en else 'Evolução parcela a parcela (Price e Gauss)'}</div>
                <div>&#10003; {'Printable Executive PDF Technical Memo' if is_en else 'Memória de Cálculo Técnica em PDF'}</div>
              </div>
              <div class="btn-row">
                <button id="btnDownloadExcel" class="btn btn-gold" type="button">
                  {'Download Open-Formula Excel (.xls)' if is_en else 'Baixar Planilha Excel com Fórmulas (.xls)'}
                </button>
                <button id="btnPrintPdf" class="btn btn-outline" type="button">
                  {'Export / Print Technical PDF' if is_en else 'Imprimir / Salvar Memória em PDF'}
                </button>
              </div>
            </div>
          </div>

          <div class="card no-print">
            <div class="card-title">
              <span>{'Ready-to-Use Legal Technical Memo & Expert Questions' if is_en else 'Bloco Técnico Pronto para Petição Inicial + 8 Quesitos Periciais'}</span>
              <div class="btn-row">
                <button id="btnCopyPetition" class="btn btn-sm btn-gold" type="button">{'Copy Text' if is_en else 'Copiar Minuta e Quesitos'}</button>
                <button id="btnDownloadPetition" class="btn btn-sm btn-outline" type="button">{'Download .txt' if is_en else 'Baixar .txt'}</button>
              </div>
            </div>
            <p class="hint" style="margin:0 0 8px;">{'Auto-filled with this contract’s exact IRR, official BCB series, fee cascade, and tailored technical questions.' if is_en else 'Preenchido automaticamente com a TIR exata, a série oficial do BACEN, o efeito cascata de tarifas e quesitos adaptados às irregularidades deste contrato.'}</p>
            <textarea id="petitionOutput" class="petition-textarea" readonly></textarea>
          </div>

          <div class="card">
            <div class="card-title">
              <span>{'Installment-by-Installment Audit Table (Benchmark Price)' if is_en else 'Evolução Parcela a Parcela (Banco vs. Taxa Média BACEN)'}</span>
              <label class="no-print" style="display:inline-flex;align-items:center;gap:6px;margin:0;font-weight:600;cursor:pointer;">
                <input id="showAllRows" type="checkbox" style="width:auto;">
                <span>{'Show all rows' if is_en else 'Mostrar todas'}</span>
              </label>
            </div>
            <div id="scheduleLimitNote" class="hint" style="margin-bottom:8px;"></div>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Nº</th>
                    <th>{'Bank Pmt' if is_en else 'Parc. Banco'}</th>
                    <th>{'Bank Int.' if is_en else 'Juros Banco'}</th>
                    <th>{'Bank Bal.' if is_en else 'Saldo Banco'}</th>
                    <th>{'Fair Pmt' if is_en else 'Parc. BACEN'}</th>
                    <th>{'Fair Int.' if is_en else 'Juros BACEN'}</th>
                    <th>{'Fair Bal.' if is_en else 'Saldo BACEN'}</th>
                    <th>{'Diff/Mo' if is_en else 'Dif. Mês'}</th>
                    <th>{'Cumul. Diff' if is_en else 'Dif. Acum.'}</th>
                  </tr>
                </thead>
                <tbody id="scheduleBody"></tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ==================== PAINEL 2: CONVERSÃO RMC / RCC ==================== -->
    <section id="panelRmc" class="hidden">
      <div class="grid-main">
        <div class="card input-panel">
          <h2 class="card-title">{'RMC / RCC to Standard Payroll Loan Conversion' if is_en else 'Simulador de Conversão RMC / RCC em Consignado'}</h2>
          <div class="form-group">
            <label for="rmcWithdrawn">{'Initial Cash Withdrawn' if is_en else 'Valor do Saque Inicial Liberado (R$)'}</label>
            <input id="rmcWithdrawn" type="number" step="100" value="4500.00">
          </div>
          <div class="form-row">
            <div class="form-group">
              <label for="rmcDeduction">{'Monthly Deduction' if is_en else 'Desconto Mensal RMC/RCC (R$)'}</label>
              <input id="rmcDeduction" type="number" step="10" value="180.00">
            </div>
            <div class="form-group">
              <label for="rmcMonths">{'Months Already Deducted' if is_en else 'Meses Já Descontados'}</label>
              <input id="rmcMonths" type="number" step="1" value="48">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label for="rmcBacenRate">{'Payroll Benchmark Rate (% mo)' if is_en else 'Taxa Média Consignado BACEN (% a.m.)'}</label>
              <input id="rmcBacenRate" type="number" step="0.01" value="1.80">
            </div>
            <div class="form-group">
              <label for="rmcTerm">{'Target Standard Term (mo)' if is_en else 'Prazo Padrão Consignado (meses)'}</label>
              <input id="rmcTerm" type="number" step="1" value="84">
            </div>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">{'RMC / RCC Forensic Diagnosis' if is_en else 'Diagnóstico Pericial — Conversão RMC / RCC'}</h2>
          <div class="kpi-grid">
            <div class="kpi bad">
              <div class="kpi-label">{'Total Deducted So Far' if is_en else 'Total Já Descontado'}</div>
              <div id="rmcTotalDeducted" class="kpi-val">—</div>
            </div>
            <div class="kpi">
              <div class="kpi-label">{'Fair Payroll Payment' if is_en else 'Parcela Justa Consignado'}</div>
              <div id="rmcFairPmt" class="kpi-val">—</div>
              <div class="kpi-sub">{'Total justo contrato: '}<span id="rmcFairTotal">—</span></div>
            </div>
            <div class="kpi good accent">
              <div class="kpi-label">{'Overpayment Paid (1x)' if is_en else 'Indébito Pago Simples'}</div>
              <div id="rmcExcessSimple" class="kpi-val">—</div>
              <div class="kpi-sub">{'Em dobro (CDC): '}<span id="rmcExcessDouble">—</span></div>
            </div>
            <div class="kpi good">
              <div class="kpi-label">{'Surplus After Full Payoff' if is_en else 'Excedente Pós-Quitação'}</div>
              <div id="rmcFullPayoff" class="kpi-val">—</div>
              <div class="kpi-sub">{'Saldo justo remanescente: '}<span id="rmcRemBal">—</span></div>
            </div>
          </div>
          <p class="hint">
            {'Compares perpetual minimum-payment revolving deductions against a standard fixed-term payroll loan at the official Central Bank average rate (SGS 25468).' if is_en else 'Metodologia: compara os descontos contínuos da reserva de margem (RMC/RCC) contra um empréstimo consignado tradicional de prazo fixo na Taxa Média Oficial do BACEN (SGS 25468).'}
          </p>
        </div>
      </div>
    </section>

    <!-- ==================== PAINEL 3: SUPERENDIVIDAMENTO (LEI 14.181/2021) ==================== -->
    <section id="panelSuper" class="hidden">
      <div class="grid-main">
        <div class="card input-panel">
          <h2 class="card-title">{'Household Budget & Plan Rules (Law 14.181/2021)' if is_en else 'Orçamento Familiar & Regras do Plano (Art. 104-A CDC)'}</h2>
          <div class="form-row">
            <div class="form-group">
              <label for="superIncome">{'Net Monthly Income' if is_en else 'Renda Líquida Mensal (R$)'}</label>
              <input id="superIncome" type="number" step="100" value="4800.00">
            </div>
            <div class="form-group">
              <label for="superEssentials">{'Essential Living Costs' if is_en else 'Despesas Essenciais / Mínimo Existencial (R$)'}</label>
              <input id="superEssentials" type="number" step="100" value="3200.00">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label for="superMonths">{'Plan Term (max 60 mo)' if is_en else 'Prazo do Plano (máx. 60m)'}</label>
              <input id="superMonths" type="number" min="1" max="60" value="60">
            </div>
            <div class="form-group">
              <label for="superGrace">{'Initial Grace (0-6 mo)' if is_en else 'Carência Inicial (0 a 6m)'}</label>
              <input id="superGrace" type="number" min="0" max="6" value="3">
            </div>
          </div>
          <div class="form-group">
            <label for="superMaxPct">{'Max Income Commitment (%)' if is_en else 'Teto Máximo de Comprometimento da Renda (%)'}</label>
            <input id="superMaxPct" type="number" min="10" max="60" value="30">
          </div>

          <div class="card-title" style="margin-top:16px;margin-bottom:8px;">
            <span style="font-size:14px;">{'Creditors / Debts Included' if is_en else 'Credores e Dívidas no Plano'}</span>
            <button id="btnAddDebt" class="btn btn-sm btn-outline" type="button">+ {'Add Creditor' if is_en else 'Adicionar Banco'}</button>
          </div>
          <div id="superDebtsList"></div>
        </div>

        <div>
          <div class="card">
            <div id="superBanner" class="verdict-banner INDICIO_FORTE">
              <div>
                <div id="superBannerTitle" class="verdict-title">...</div>
                <div id="superBannerSub" class="verdict-sub">...</div>
              </div>
              <div id="superBannerRatio" class="verdict-ratio">0%</div>
            </div>

            <div class="kpi-grid">
              <div class="kpi bad">
                <div class="kpi-label">{'Total Consolidated Debt' if is_en else 'Passivo Consolidado'}</div>
                <div id="superTotalDebt" class="kpi-val">—</div>
                <div id="superHaircutSub" class="kpi-sub">—</div>
              </div>
              <div class="kpi good accent">
                <div class="kpi-label">{'New Consolidated Payment' if is_en else 'Nova Parcela Total do Plano'}</div>
                <div id="superProposedPmt" class="kpi-val">—</div>
                <div id="superProposedSub" class="kpi-sub">—</div>
              </div>
              <div class="kpi good">
                <div class="kpi-label">{'Immediate Monthly Relief' if is_en else 'Alívio Mensal Imediato'}</div>
                <div id="superRelief" class="kpi-val">—</div>
              </div>
              <div class="kpi">
                <div class="kpi-label">{'Protected Living Income' if is_en else 'Renda Preservada (Sobrevivência)'}</div>
                <div id="superPreserved" class="kpi-val">—</div>
              </div>
            </div>

            <h3 class="card-title">{'Proportional Creditor Allocation (Pari Passu — 60 Months)' if is_en else 'Rateio Proporcional por Credor (Pari Passu — Plano de 5 Anos)'}</h3>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{'Creditor' if is_en else 'Credor / Modalidade'}</th>
                    <th>{'Balance' if is_en else 'Saldo Dívida'}</th>
                    <th>{'Current Pmt' if is_en else 'Parcela Atual'}</th>
                    <th>{'Share %' if is_en else 'Rateio %'}</th>
                    <th>{'New Plan Pmt' if is_en else 'Nova Parcela'}</th>
                    <th>{'Total in Plan' if is_en else 'Total no Plano'}</th>
                    <th>{'Monthly Relief' if is_en else 'Alívio/Mês'}</th>
                  </tr>
                </thead>
                <tbody id="superAllocBody"></tbody>
              </table>
            </div>

            <div class="btn-row no-print" style="margin-top:16px;">
              <button id="btnDownloadSuperExcel" class="btn btn-gold" type="button">{'Download Debt Plan Excel (.xls)' if is_en else 'Baixar Planilha Excel do Plano (Fórmulas Abertas)'}</button>
              <button id="btnCopySuperMinute" class="btn btn-outline" type="button">{'Copy Block-Conciliation Proposal' if is_en else 'Copiar Minuta do Plano (Art. 104-A CDC)'}</button>
            </div>
          </div>

          <div class="card no-print">
            <h3 class="card-title">{'Ready-to-File Block Repayment Proposal' if is_en else 'Minuta da Proposta de Plano de Pagamento em Bloco (Art. 104-A CDC)'}</h3>
            <textarea id="superMinute" class="petition-textarea" readonly></textarea>
          </div>
        </div>
      </div>
    </section>

    <!-- ==================== PAINEL 4: LEI DE BENFORD ==================== -->
    <section id="panelBenford" class="hidden">
      <div class="grid-main">
        <div class="card input-panel">
          <h2 class="card-title">{'Benford Law First-Digit Forensic Audit' if is_en else 'Auditoria Forense de Extratos — Lei de Benford'}</h2>
          <div class="form-group">
            <label for="benfordInput">{'Paste transaction amounts (one per line or separated by spaces/semicolons)' if is_en else 'Cole os valores de lançamentos/faturas/tarifas (um por linha ou separados por espaço)'}</label>
            <textarea id="benfordInput" rows="10" placeholder="1250.40&#10;3490.00&#10;890.50"></textarea>
          </div>
          <div class="btn-row">
            <button id="btnBenfordRun" class="btn btn-primary" style="flex:1" type="button">{'Run Benford Audit' if is_en else 'Executar Teste de Benford'}</button>
            <button id="btnBenfordSample" class="btn btn-outline" type="button">{'Load Sample' if is_en else 'Carregar Exemplo'}</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">{'Statistical Conformity (Nigrini MAD & Chi-Square)' if is_en else 'Conformidade Estatística (Critério de Nigrini — MAD e Qui-Quadrado)'}</h2>
          <div class="kpi-grid">
            <div class="kpi"><div class="kpi-label">{'Sample Size (N)' if is_en else 'Amostra (N)'}</div><div id="benfordN" class="kpi-val">0</div></div>
            <div class="kpi"><div class="kpi-label">MAD</div><div id="benfordMad" class="kpi-val">0.00000</div></div>
            <div class="kpi"><div class="kpi-label">Chi-Square</div><div id="benfordChi" class="kpi-val">0.00</div></div>
            <div class="kpi accent"><div class="kpi-label">{'Forensic Verdict' if is_en else 'Classificação'}</div><div id="benfordStatus" class="kpi-val" style="font-size:14px">—</div></div>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{'Digit' if is_en else '1º Dígito'}</th>
                  <th>{'Count' if is_en else 'Freq.'}</th>
                  <th>{'Observed %' if is_en else 'Observado %'}</th>
                  <th>{'Benford Expected %' if is_en else 'Esperado Benford %'}</th>
                  <th>{'Deviation (p.p.)' if is_en else 'Desvio (p.p.)'}</th>
                </tr>
              </thead>
              <tbody id="benfordBody"></tbody>
            </table>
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
        <strong>VERITAXA — {'Deterministic Financial-Forensic Software' if is_en else 'Plataforma Automatizada de Cálculos Bancários e Periciais'}</strong><br>
        {'VERITAXA is an automated mathematical software tool based on public Central Bank series (BCB/SGS). It provides independent preliminary calculations and auditable spreadsheets; it does not constitute legal advice or individual judicial technical-assistant representation.' if is_en else 'O VERITAXA é uma ferramenta tecnológica automatizada de cálculos financeiro-matemáticos alimentada pelas séries públicas oficiais do Banco Central do Brasil (API SGS). Os relatórios destinam-se a triagem técnica e memória de cálculo conferível, não configurando prestação de serviços advocatícios nem atuação pessoal de assistência técnica judicial.'}
      </div>
      <div>
        <strong>{'Official Data Source' if is_en else 'Fonte Oficial de Dados'}:</strong><br>
        Banco Central do Brasil (API Pública SGS)<br>
        &copy; {datetime.now(timezone.utc).year} VERITAXA
      </div>
    </div>
  </footer>

  <script>window.VERITAXA_PAGE = {page_cfg_json};</script>
  <script src="{asset_base}math_engine.js"></script>
  <script src="{asset_base}bacen_client.js"></script>
  <script src="{asset_base}ccb_parser.js"></script>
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

    # Sitemap.xml
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    url_entries = "\n".join(
        f"  <url><loc>{u}</loc><lastmod>{today}</lastmod><changefreq>weekly</changefreq><priority>{'1.0' if u == BASE_URL + '/' else '0.85'}</priority></url>"
        for u in urls
    )
    sitemap = f"""<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
{url_entries}
</urlset>
"""
    (web_dir / "sitemap.xml").write_text(sitemap, encoding="utf-8")

    # robots.txt
    robots = f"""User-agent: *
Allow: /

Sitemap: {BASE_URL}/sitemap.xml
"""
    (web_dir / "robots.txt").write_text(robots, encoding="utf-8")


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s | %(levelname)s | %(message)s")
    build_all(Path(__file__).resolve().parent.parent, refresh_bacen=True)
