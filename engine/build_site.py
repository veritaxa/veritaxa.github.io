"""Gerador estático de SEO programático do VERITAXA v3.3 (19 páginas: 10 suíte + 2 educacionais + 7 guias/tabelas BACEN, suporte E-mail/WhatsApp, og:image, JSON-LD, sitemap.xml e robots.txt)."""
from __future__ import annotations

import json
import logging
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path

from engine.bacen import build_bacen_snapshot
from engine.guides_data import GUIDES, render_guides_hub, render_single_guide

logger = logging.getLogger(__name__)

BASE_URL = "https://veritaxa.pages.dev"
OG_IMAGE_URL = "https://raw.githubusercontent.com/veritaxa/veritaxa.github.io/main/web/assets/og-veritaxa.png"
GSC_TOKEN = "qMlfA9Z-RoUoKCqY-fnS0aMi3BN7A_kAeBvF-9k6fK0"
SUPPORT_EMAIL = "peritojudicialfinanceiro@gmail.com"
SUPPORT_WA_DIGITS = "5561983555185"
SUPPORT_WA_DISPLAY_PT = "(61) 98355-5185"
SUPPORT_WA_DISPLAY_EN = "+55 (61) 98355-5185"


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
        meta_desc="Professional forensic loan auditing suite: AI-assisted calculation challenges (Judgment vs. Claim), multi-contract Law Firm Batch auditing, interactive layperson forensic graphs, and open-formula Excel exports.",
        badge="VERITAXA PRO v3.0 • Deterministic Math + AI Drafting + Interactive Forensic Graph",
        h1="VERITAXA PRO — Forensic Loan, Judgment Challenge & Graph Suite",
        subtitle="Audit banking contracts individually or in Law Firm Batches, detect execution overcharges against court judgments with hybrid AI drafting, and present every finding via an interactive forensic graph.",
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
            ("Does VERITAXA generate visual graphs for laypeople and clients?", "Yes. Every core module generates a sleek Interactive Forensic Graph explaining each finding in plain English when clicking any node, with 1-click PNG/SVG export."),
            ("Is access instant and 100% self-service?", "Yes. Payment via Pix (Mercado Pago) automatically unlocks your personal VTX-... code in about 2 seconds with zero manual calls."),
        ],
    ),
]

NAV_ITEMS = [
    ("", "Início", "Hub", "", "./"),
    ("como-funciona/", "Como Funciona", "How It Works", "edu-nav-pill", "how-it-works/"),
    ("impugnacao-de-calculos/", "Impugnação (IA)", "Challenge AI", "", "./?mode=impugnacao"),
    ("revisao-em-lote/", "Lote para Escritórios", "Law Firm Batch", "", "./?mode=batch"),
    ("consignado/", "Consignado", "Payroll", "", "./?mode=contract&mod=consignado_inss"),
    ("rmc-rcc/", "RMC/RCC", "RMC/RCC", "", "./?mode=rmc"),
    ("superendividamento/", "Superendiv.", "Debt Plan", "", "./?mode=super"),
    ("veiculos-cdc/", "Veículos", "Auto", "", "./?mode=contract&mod=veiculos_pf"),
    ("capital-de-giro/", "PJ", "Corp", "", "./?mode=contract&mod=capital_giro_acima_365"),
    ("imobiliario/", "Imob.", "Mortgage", "", "./?mode=contract&mod=imobiliario_sfh"),
]


def _build_nav_html(slug: str, is_en: bool, prefix: str, default_mode: str = "", default_mod: str = "") -> str:
    nav_html = []
    if is_en:
        en_base = "../" if slug in ("en/how-it-works", "en/demo") else ""
        for path, _lbl_pt, lbl_en, extra_cls, en_rel in NAV_ITEMS:
            href = f"{en_base}{en_rel}" if en_rel != "./" else (f"{en_base}index.html" if en_base else "./")
            active = ""
            if slug == "en/how-it-works" and path == "como-funciona/":
                active = "active"
            elif slug == "en" and path == "":
                active = "active"
            cls = " ".join(c for c in (extra_cls, active) if c)
            nav_html.append(f'<a href="{href}" class="{cls}">{lbl_en}</a>')
        pt_href = "../../como-funciona/" if slug == "en/how-it-works" else ("../../demonstracao/" if slug == "en/demo" else "../index.html")
        nav_html.append(f'<a href="{pt_href}" class="lang-pill">PT-BR</a>')
        return "".join(nav_html)

    for path, lbl_pt, _lbl_en, extra_cls, _en_rel in NAV_ITEMS:
        href = f"{prefix}{path}" if path else (f"{prefix}index.html" if prefix else "./")
        active = "active" if (slug + "/" == path or (slug == "" and path == "")) else ""
        cls = " ".join(c for c in (extra_cls, active) if c)
        nav_html.append(f'<a href="{href}" class="{cls}">{lbl_pt}</a>')

    if slug == "como-funciona":
        en_href = f"{prefix}en/how-it-works/"
    elif slug == "demonstracao":
        en_href = f"{prefix}en/demo/"
    elif slug == "":
        en_href = "en/"
    elif slug == "guias" or slug.startswith("guias/"):
        en_href = f"{prefix}en/"
    else:
        qs = f"?mode={default_mode}&mod={default_mod}" if default_mode else ""
        en_href = f"{prefix}en/{qs}"
    nav_html.append(f'<a href="{en_href}" class="lang-pill">EN</a>')
    return "".join(nav_html)


def _render_expert_services_section(is_en: bool) -> str:
    t = lambda pt, en: en if is_en else pt
    wa_direct_text = (
        "Hello%2C%20I%20would%20like%20more%20information%20about%20hiring%20the%20Economist%20Expert%20directly%20(VHTE%20R%24%20574%2Fh%20%E2%80%94%20COFECON)."
        if is_en
        else "Ol%C3%A1%2C%20gostaria%20de%20maiores%20informa%C3%A7%C3%B5es%20sobre%20a%20contrata%C3%A7%C3%A3o%20direta%20do%20Perito%20Economista%20(VHTE%20R%24%20574%2Fh%20%E2%80%94%20COFECON)."
    )
    wa_direct_href = f"https://wa.me/{SUPPORT_WA_DIGITS}?text={wa_direct_text}"
    mail_subj = (
        "Direct%20Expert%20Hiring%20Inquiry%20(VHTE%20R%24%20574%2Fh%20%E2%80%94%20COFECON)"
        if is_en
        else "Consulta%20%E2%80%94%20Contrata%C3%A7%C3%A3o%20Direta%20de%20Perito%20Economista%20(VHTE%20R%24%20574%2Fh)"
    )
    wa_disp = SUPPORT_WA_DISPLAY_EN if is_en else SUPPORT_WA_DISPLAY_PT
    return f"""  <section class="vtx-expert-section">
    <div class="vtx-expert-grid">
      <article class="vtx-expert-card black-featured">
        <div>
          <span class="vtx-expert-kicker gold">{t('Exclusivo Assinantes VERITAXA BLACK • Garantia 7 Dias no BLACK', 'Exclusive for VERITAXA BLACK Subscribers • 7-Day BLACK Guarantee')}</span>
          <h3>{t('Laudo Técnico do Caso Concreto com Assinatura Digital do Perito', 'Concrete-Case Technical Report Digitally Signed by the Expert')}</h3>
          <p>{t('Além de ser o único plano com direito de desistência em 7 dias (art. 49 CDC) e todas as demonstrações inclusas sem custo extra, assinantes <strong>VERITAXA BLACK</strong> têm acesso exclusivo à contratação de Laudo Técnico individualizado com assinatura digital do Economista.', 'Beyond being the sole tier with a 7-day withdrawal guarantee and free access to all product demos, active <strong>VERITAXA BLACK</strong> subscribers unlock exclusive access to an individualized Technical Report digitally signed by our licensed Forensic Economist.')}</p>
          <div class="vtx-expert-price-row">
            <s>{t('R$ 574,00 fora da promoção', 'R$ 574.00 regular')}</s>
            <strong>{t('R$ 274,00', 'R$ 274.00')}</strong>
            <span style="font-size:12px;color:#fde68a;font-weight:700;">{t('na promoção de inauguração (exclusivo BLACK)', 'launch promo (BLACK exclusive)')}</span>
          </div>
          <ul>
            <li>{t('Elaborado sobre o caso concreto com assinatura digital válida (CORECON-DF 6642 / CNPEF 1133)', 'Prepared on your concrete case with valid digital signature (CORECON-DF 6642 / CNPEF 1133)')}</li>
            <li>{t('Conferência técnica das séries oficiais BACEN, memória de cálculo e fundamentação metodológica', 'Technical verification of official Central Bank series, calculation schedule, and methodology')}</li>
            <li>{t('Exige código ativo do Plano VERITAXA BLACK (validado automaticamente no checkout)', 'Requires an active VERITAXA BLACK subscription code (automatically verified at checkout)')}</li>
          </ul>
        </div>
        <div>
          <div class="btn-row" style="margin:0;">
            <button type="button" class="btn btn-gold js-open-plan" data-plan="laudo_perito_black">{t('Contratar Laudo Assinado (R$ 274 BLACK)', 'Order Signed Report (R$ 274 BLACK)')}</button>
            <button type="button" class="btn btn-outline js-open-plan" data-plan="black_mensal" style="background:rgba(255,255,255,0.08);color:#fff;border-color:rgba(255,255,255,0.3);">{t('Ver Plano VERITAXA BLACK', 'View VERITAXA BLACK Plan')}</button>
          </div>
          <div class="vtx-expert-footnote">{t('Sujeito à verificação prévia de ausência de impedimento, suspeição ou conflito de interesses (arts. 144, 145 e 148 do CPC). Parecer/Laudo Técnico Extrajudicial mediante validação do escopo.', 'Subject to prior conflict-of-interest and judicial impediment verification (Brazilian CPC Arts. 144, 145 & 148). Full immediate refund if any impediment is identified prior to work start.')}</div>
        </div>
      </article>

      <article class="vtx-expert-card">
        <div>
          <span class="vtx-expert-kicker navy">{t('Atuação Profissional Direta • Sob Contato Prévio', 'Direct Professional Engagement • Contact Required')}</span>
          <h3>{t('Contratação Direta do Profissional como Perito Economista', 'Direct Hiring of the Licensed Forensic Economist')}</h3>
          <p>{t('Para demandas complexas, perícias empresariais, apuração de haveres, recuperações judiciais ou pareceres técnico-econômicos sob medida, contrate diretamente o Economista Perito (CORECON-DF 6642 / CNPEF 1133).', 'For complex disputes, corporate valuations, insolvency proceedings, or bespoke economic-financial reports, engage the licensed Forensic Economist directly (CORECON-DF 6642 / CNPEF 1133).')}</p>
          <div class="vtx-expert-price-row">
            <strong>{t('R$ 574,00', 'R$ 574.00')}</strong>
            <span style="font-size:13.5px;color:#0b1d2e;font-weight:800;">{t('/ hora trabalhada (VHTE — COFECON)', '/ worked hour (VHTE — COFECON)')}</span>
          </div>
          <ul>
            <li>{t('Valor referenciado no <strong>Valor-piso da Hora de Trabalho do Economista (VHTE)</strong>, corrigido anualmente através da publicação de <strong>Portaria específica do Conselho Federal de Economia (COFECON)</strong>', "Referenced to the official <strong>Economist Minimum Hourly Fee (VHTE)</strong>, adjusted annually by specific Ordinance of Brazil's <strong>Federal Council of Economics (COFECON)</strong>")}</li>
            <li>{t('Orçamento transparente por estimativa de horas técnicas após análise documental inicial', 'Transparent hour-estimate proposal following preliminary document review')}</li>
            <li>{t('<strong>Não disponível para checkout automático:</strong> entre em contato pelos canais abaixo para obter maiores informações e proposta formal', '<strong>Not available for instant checkout:</strong> contact us directly below for scope review and formal fee proposal')}</li>
          </ul>
        </div>
        <div>
          <div class="btn-row" style="margin:0;">
            <a href="{wa_direct_href}" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="width:auto;text-decoration:none;">&#128172; {t(f'Solicitar Informações via WhatsApp {wa_disp}', f'Inquire via WhatsApp {wa_disp}')}</a>
            <a href="mailto:{SUPPORT_EMAIL}?subject={mail_subj}" class="btn btn-outline" style="text-decoration:none;">&#9993; {t('Consultar por E-mail', 'Inquire via Email')}</a>
          </div>
          <div class="vtx-expert-footnote">{t('Lei nº 1.411/1951 (COFECON). Contratação condicionada à triagem prévia de ausência de impedimento, suspeição ou conflito de interesses (arts. 144, 145 e 148 do CPC).', 'Law 1.411/1951 (COFECON). Subject to prior verification of absence of judicial impediment or conflict of interest (Brazilian CPC Arts. 144, 145 & 148).')}</div>
        </div>
      </article>
    </div>
  </section>"""


def _render_footer(is_en: bool, prefix: str) -> str:
    t = lambda pt, en: en if is_en else pt
    year = datetime.now(timezone.utc).year
    wa_text = (
        "Hello%2C%20I%20have%20a%20question%20about%20VERITAXA."
        if is_en
        else "Ol%C3%A1%2C%20tenho%20uma%20d%C3%BAvida%20sobre%20o%20VERITAXA."
    )
    wa_href = f"https://wa.me/{SUPPORT_WA_DIGITS}?text={wa_text}"
    wa_disp = SUPPORT_WA_DISPLAY_EN if is_en else SUPPORT_WA_DISPLAY_PT
    guides_line = (
        f'<br><a href="{prefix}en/demo/">Live Sample Output (Demo)</a>'
        if is_en
        else f'<br><a href="{prefix}demonstracao/">Demonstração Real (Grafo + Excel)</a> &bull; <a href="{prefix}guias/">Guias &amp; Tabelas BACEN</a>'
    )
    return f"""  <footer class="footer">
    <div class="footer-inner">
      <div style="max-width:520px;">
        <strong>VERITAXA PRO — {t('Suíte Automatizada de Cálculos Bancários, Impugnação e Grafos Forenses', 'Deterministic Legal-Financial Software Suite')}</strong><br>
        {t('O VERITAXA é uma suíte tecnológica automatizada de cálculos financeiro-matemáticos alimentada pelas séries públicas oficiais do Banco Central do Brasil (API SGS). Os relatórios, grafos e minutas destinam-se a subsídio técnico conferível, não configurando prestação de serviços advocatícios nem atuação pessoal de assistência técnica judicial.', 'VERITAXA is an automated mathematical software suite powered by official public Central Bank series (BCB/SGS). Its reports, interactive graphs, and drafts provide auditable technical support and do not constitute legal advice or personal judicial technical-assistant representation.')}
      </div>
      <div>
        <strong>{t('Dúvidas e Suporte:', 'Support & Inquiries:')}</strong>
        <ul class="footer-support-list">
          <li>{t('E-mail:', 'Email:')} <a href="mailto:{SUPPORT_EMAIL}">{SUPPORT_EMAIL}</a></li>
          <li>WhatsApp: <a href="{wa_href}" target="_blank" rel="noopener noreferrer">{wa_disp}</a></li>
        </ul>
      </div>
      <div>
        <strong>{t('Fonte Oficial de Dados:', 'Official Data Source:')}</strong><br>
        {t('Banco Central do Brasil (API Pública SGS)', 'Central Bank of Brazil (Public SGS API)')}{guides_line}<br>
        &copy; {year} VERITAXA PRO
      </div>
    </div>
  </footer>"""


def _render_page(spec: PageSpec) -> str:
    is_en = spec.lang == "en"
    t = lambda pt, en: en if is_en else pt
    prefix = "" if spec.slug == "" else "../"
    asset_base = f"{prefix}assets/"
    canonical = f"{BASE_URL}/" if spec.slug == "" else f"{BASE_URL}/{spec.slug}/"
    nav_links_html = _build_nav_html(spec.slug, is_en, prefix, spec.default_mode, spec.default_modality)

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
<html lang="{'en' if is_en else 'pt-BR'}">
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
  <meta property="og:image" content="{OG_IMAGE_URL}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="{OG_IMAGE_URL}">
  <link rel="stylesheet" href="{asset_base}style.css">
  <script type="application/ld+json">{json.dumps(app_ld, ensure_ascii=False)}</script>
  <script type="application/ld+json">{json.dumps(faq_ld, ensure_ascii=False)}</script>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand" href="{'./' if is_en else f'{prefix}index.html'}">
        <div class="brand-mark">V</div>
        <div>
          <span class="brand-name">VERITAXA</span>
          <span class="brand-sub">{t('Suíte Jurídico-Pericial Bancária', 'Forensic Legal-Financial Suite')}</span>
        </div>
      </a>
      <nav class="nav-links" aria-label="{t('Navegação principal', 'Primary navigation')}">
        {nav_links_html}
        <button id="vtxTopLicenseBtn" type="button" class="license-topbar-pill">&#128274; {t('Acesso / Código VTX', 'Unlock / VTX Code')}</button>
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
      <button class="mode-tab" data-mode="impugnacao" type="button">{t('1. Impugnação de Cálculos (IA)', '1. Calculation Challenge (AI)')}<span class="tab-badge-gold">PREMIUM</span></button>
      <button class="mode-tab" data-mode="batch" type="button">{t('2. Revisão &amp; Superendiv. em Lote', '2. Law Firm Batch Audit')}</button>
      <button class="mode-tab" data-mode="contract" type="button">{t('3. Auditoria de Contrato &amp; BACEN', '3. Single Loan &amp; Central Bank Audit')}</button>
      <button class="mode-tab" data-mode="rmc" type="button">{t('4. Conversão RMC / RCC', '4. RMC / RCC Conversion')}</button>
      <button class="mode-tab" data-mode="super" type="button">{t('5. Superendividamento (60m)', '5. Over-Indebtedness Plan (60m)')}</button>
      <button class="mode-tab" data-mode="benford" type="button">{t('6. Lei de Benford', "6. Benford's Law Audit")}</button>
    </div>

    <!-- ==================== PAINEL 1: IMPUGNAÇÃO ==================== -->
    <section id="panelImpugnacao">
      <div class="grid-main">
        <div class="card input-panel">
          <h2 class="card-title">{t('Sentença × Laudo / Cálculo Impugnado', 'Court Judgment × Challenged Calculation')}</h2>

          <div class="ccb-box no-print">
            <div class="ccb-box-head">
              <strong style="font-size:12.5px;color:#0b1d2e;">{t('Upload Local de PDFs (Sentença + Cálculo)', 'Local PDF Upload (Judgment + Opposing Claim)')}</strong>
              <span class="ccb-badge">{t('100% LGPD', '100% Private')}</span>
            </div>
            <div class="form-group" style="margin-bottom:8px;">
              <label for="impSentPdf">{t('1. PDF da Sentença / Acórdão (opcional)', '1. Court Judgment PDF (optional)')}</label>
              <input id="impSentPdf" type="file" accept=".pdf,application/pdf" style="padding:5px;font-size:12px;">
              <div id="impSentStatus" class="ccb-status"></div>
            </div>
            <div class="form-group" style="margin-bottom:8px;">
              <label for="impCalcPdf">{t('2. PDF do Laudo Pericial / Cálculo Contrário (opcional)', '2. Opposing Calculation / Expert Report PDF (optional)')}</label>
              <input id="impCalcPdf" type="file" accept=".pdf,application/pdf" style="padding:5px;font-size:12px;">
              <div id="impCalcStatus" class="ccb-status"></div>
            </div>
            <button id="btnImpSample" class="btn btn-sm btn-outline" type="button" style="width:100%;">{t('Carregar Caso Exemplo (Sentença × Cálculo do Banco)', 'Load Sample Case (Judgment × Lender Claim)')}</button>
          </div>

          <div class="form-group">
            <label for="impProcessRef">{t('Nº do Processo / Referência', 'Case Number / Reference')}</label>
            <input id="impProcessRef" type="text" value="{t('Cumprimento de Sentença — Processo Exemplo', 'Judgment Enforcement — Sample Case')}">
          </div>

          <div class="form-row">
            <div class="form-group"><label for="impPrincipal">{t('Principal Base (R$)', 'Base Principal (BRL)')}</label><input id="impPrincipal" type="number" step="100" value="45000.00"></div>
            <div class="form-group"><label for="impMonths">{t('Prazo / Meses', 'Term / Months')}</label><input id="impMonths" type="number" step="1" value="60"></div>
          </div>

          <div class="form-row">
            <div class="form-group"><label for="impSentRate">{t('Taxa da Sentença (% a.m.)', 'Judgment Rate (% /mo)')}</label><input id="impSentRate" type="number" step="0.01" value="1.63"></div>
            <div class="form-group"><label for="impClaimRate">{t('Taxa Aplicada no Cálculo (% a.m.)', 'Claimed Rate (% /mo)')}</label><input id="impClaimRate" type="number" step="0.01" value="2.45"></div>
          </div>

          <div class="form-row">
            <div class="form-group"><label for="impSentCap">{t('Capitalização (Sentença)', 'Capitalization (Judgment)')}</label><select id="impSentCap"><option value="simples" selected>{t('Juros Simples (Gauss)', 'Simple Interest (Gauss)')}</option><option value="composta">{t('Juros Compostos (Price)', 'Compound Interest (Price)')}</option></select></div>
            <div class="form-group"><label for="impClaimCap">{t('Capitalização (Impugnado)', 'Capitalization (Claimed)')}</label><select id="impClaimCap"><option value="composta" selected>{t('Juros Compostos (Anatocismo)', 'Compound Interest')}</option><option value="simples">{t('Juros Simples', 'Simple Interest')}</option></select></div>
          </div>

          <div class="form-row">
            <div class="form-group"><label for="impSentIdx">{t('Índice (Sentença)', 'Index (Judgment)')}</label><select id="impSentIdx"><option>IPCA-E</option><option>INPC</option><option>SELIC</option><option>TR</option><option>IGP-M</option></select></div>
            <div class="form-group"><label for="impClaimIdx">{t('Índice (Impugnado)', 'Index (Claimed)')}</label><select id="impClaimIdx"><option selected>IGP-M</option><option>IPCA-E</option><option>INPC</option><option>SELIC</option><option>TR</option></select></div>
          </div>

          <div class="form-row">
            <div class="form-group"><label for="impSentMora">{t('Início Mora (Sentença)', 'Default Interest Start (Judgment)')}</label><select id="impSentMora"><option value="citacao" selected>{t('Citação', 'Service of Process')}</option><option value="contrato">{t('Contrato / Evento', 'Origination / Event')}</option></select></div>
            <div class="form-group"><label for="impClaimMora">{t('Início Mora (Impugnado)', 'Default Interest Start (Claimed)')}</label><select id="impClaimMora"><option value="contrato" selected>{t('Contrato / Evento', 'Origination / Event')}</option><option value="citacao">{t('Citação', 'Service of Process')}</option></select></div>
          </div>

          <div class="form-row">
            <div class="form-group"><label for="impUndueFees">{t('Tarifas Expurgadas Mantidas (R$)', 'Barred Fees Retained (BRL)')}</label><input id="impUndueFees" type="number" step="50" value="2800.00"></div>
            <div class="form-group"><label for="impCumulation">{t('Cumulação Súm. 472/STJ (R$)', 'Prohibited Stacking (BRL)')}</label><input id="impCumulation" type="number" step="50" value="3450.00"></div>
          </div>

          <div class="form-row">
            <div class="form-group"><label for="impIdxDivPct">{t('Excesso Índice Correção (%)', 'Index Spread Drift (%)')}</label><input id="impIdxDivPct" type="number" step="0.1" value="6.2"></div>
            <div class="form-group"><label for="impClaimedTotal">{t('Total Cobrado Exequente (R$)', 'Total Claimed (BRL)')}</label><input id="impClaimedTotal" type="number" step="100" value="104850.00"></div>
          </div>

          <details class="stj-accordion">
            <summary><span>{t('Colar Trechos da Sentença e do Laudo (opcional para IA)', 'Paste Judgment &amp; Calculation Excerpts (optional for AI)')}</span><span>&#9662;</span></summary>
            <div style="margin-top:8px;">
              <div class="form-group"><label for="impSentText">{t('Trecho da Sentença', 'Judgment Excerpt')}</label><textarea id="impSentText" rows="3" placeholder="{t('Cole o dispositivo da sentença...', 'Paste the dispositive section of the ruling...')}"></textarea></div>
              <div class="form-group" style="margin-bottom:0;"><label for="impCalcText">{t('Trecho do Laudo / Cálculo Impugnado', 'Opposing Calculation Excerpt')}</label><textarea id="impCalcText" rows="3" placeholder="{t('Cole o resumo do cálculo contrário...', 'Paste the opposing calculation summary...')}"></textarea></div>
            </div>
          </details>

          <button id="btnImpRun" class="btn btn-primary" type="button">{t('Auditar Excesso de Execução &amp; Redigir Impugnação', 'Audit Excess Execution &amp; Draft Challenge Brief')}</button>
        </div>

        <div>
          <div id="impVault"></div>
          <div id="impResultsContent" class="hidden">
            <div class="card">
              <div id="impVerdictBanner" class="verdict-banner INDICIO_FORTE">
                <div><div id="impVerdictTitle" class="verdict-title">—</div><div id="impVerdictSub" class="verdict-sub">—</div></div>
                <div id="impVerdictRatio" class="verdict-ratio">+0%</div>
              </div>
              <div class="kpi-grid">
                <div class="kpi bad"><div class="kpi-label">{t('Cobrado / Impugnado', 'Claimed Total')}</div><div id="impKpiClaimed" class="kpi-val">—</div></div>
                <div class="kpi good"><div class="kpi-label">{t('Incontroverso (Sentença)', 'Undisputed (Judgment)')}</div><div id="impKpiFair" class="kpi-val">—</div></div>
                <div class="kpi bad accent"><div class="kpi-label">{t('Excesso de Execução', 'Excess Execution')}</div><div id="impKpiExcess" class="kpi-val">—</div></div>
                <div class="kpi"><div class="kpi-label">{t('Divergências', 'Divergences')}</div><div id="impKpiCount" class="kpi-val">0</div></div>
              </div>
              <div id="impGraphBox"></div>
              <h3 class="card-title" style="margin-top:18px;">{t('Matriz de Divergências (Coisa Julgada × Cálculo Impugnado)', 'Divergence Matrix (Court Mandate × Opposing Claim)')}</h3>
              <div class="table-wrap"><table><thead><tr><th>{t('Divergência / Base Legal', 'Divergence / Legal Basis')}</th><th>{t('Comando da Sentença', 'Judgment Rule')}</th><th>{t('Prática no Cálculo', 'Claimed Practice')}</th><th>{t('Gravidade', 'Severity')}</th><th>{t('Excesso (R$)', 'Excess (BRL)')}</th></tr></thead><tbody id="impDivergencesBody"></tbody></table></div>
              <div class="btn-row no-print" style="margin-top:16px;">
                <button id="btnImpExcel" class="btn btn-gold" type="button">{t('Baixar Planilha Excel de Excesso (.xls)', 'Download Excess Excel Workbook (.xls)')}</button>
                <button id="btnImpCopy" class="btn btn-outline" type="button">{t('Copiar Peça de Impugnação', 'Copy Challenge Brief')}</button>
                <button id="btnImpTxt" class="btn btn-outline" type="button">{t('Baixar .txt', 'Download .txt')}</button>
              </div>
            </div>
            <div class="card no-print">
              <div class="card-title"><span>{t('Peça de Impugnação ao Cumprimento de Sentença / Laudo (Art. 525 CPC)', 'Structured Calculation Challenge Brief')}</span><span id="impAiStatus" class="ccb-badge">{t('Motor Híbrido', 'Hybrid Engine')}</span></div>
              <textarea id="impDraftOutput" class="petition-textarea" readonly></textarea>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ==================== PAINEL 2: LOTE PARA ESCRITÓRIOS ==================== -->
    <section id="panelBatch" class="hidden">
      <div class="grid-main">
        <div class="card input-panel">
          <h2 class="card-title">{t('Carteira de Contratos em Lote (Multi-PDF / CSV)', 'Law Firm Multi-Loan Portfolio (Multi-PDF / CSV)')}</h2>
          <div class="ccb-box no-print">
            <div class="ccb-box-head"><strong style="font-size:12.5px;color:#0b1d2e;">{t('Upload Múltiplo de PDFs de CCBs', 'Multi-PDF Loan Upload')}</strong><span class="ccb-badge">{t('100% Local • LGPD', '100% Local • Private')}</span></div>
            <input id="batchPdfMulti" type="file" multiple accept=".pdf,application/pdf" style="padding:5px;font-size:12px;">
            <div id="batchStatus" class="ccb-status"></div>
          </div>
          <details class="stj-accordion">
            <summary><span>{t('Importar Carteira via CSV / Planilha (colar linhas)', 'Import Portfolio via CSV / Spreadsheet (paste rows)')}</span><span>&#9662;</span></summary>
            <div style="margin-top:8px;">
              <textarea id="batchCsvInput" rows="4" placeholder="{t('Banco A;consignado_inss;2024-06;32450;2650;968.40;84;24', 'Bank A;consignado_inss;2024-06;32450;2650;968.40;84;24')}"></textarea>
              <button id="btnBatchCsvLoad" type="button" class="btn btn-sm btn-outline" style="margin-top:6px;">{t('Carregar Linhas CSV', 'Load CSV Rows')}</button>
            </div>
          </details>
          <div class="card-title" style="margin-bottom:8px;"><span style="font-size:14px;">{t('Contratos no Lote', 'Contracts in Batch')}</span><button id="btnBatchAdd" class="btn btn-sm btn-outline" type="button">{t('+ Adicionar Contrato', '+ Add Contract')}</button></div>
          <div id="batchListInputs"></div>
          <button id="btnBatchRun" class="btn btn-primary" type="button" style="margin-top:10px;">{t('Auditar Lote no BACEN &amp; Gerar Petição Integrada', 'Audit Batch vs. Central Bank &amp; Draft Integrated Brief')}</button>
        </div>
        <div>
          <div id="batchVault"></div>
          <div id="batchResultsContent" class="hidden">
            <div class="card">
              <div class="kpi-grid">
                <div class="kpi bad"><div class="kpi-label">{t('Abusivos / Total', 'Abusive / Total')}</div><div id="batchKpiCount" class="kpi-val">—</div></div>
                <div class="kpi good accent"><div class="kpi-label">{t('Economia Global (Price)', 'Portfolio Savings (Price)')}</div><div id="batchKpiSavings" class="kpi-val">—</div></div>
                <div class="kpi good"><div class="kpi-label">{t('Alívio Mensal Imediato', 'Immediate Monthly Relief')}</div><div id="batchKpiRelief" class="kpi-val">—</div></div>
                <div class="kpi good"><div class="kpi-label">{t('Restituição Dobro CDC', 'Double Refund (2x)')}</div><div id="batchKpiDouble" class="kpi-val">—</div></div>
              </div>
              <div id="batchGraphBox"></div>
              <h3 class="card-title" style="margin-top:18px;">{t('Ranking de Abusividade por Contrato (API Oficial BACEN)', 'Abusiveness Ranking by Contract (Official Central Bank API)')}</h3>
              <div class="table-wrap"><table><thead><tr><th>{t('Contrato / Série BACEN', 'Contract / BCB Series')}</th><th>{t('TIR Real', 'True IRR')}</th><th>{t('BACEN', 'BCB Avg')}</th><th>{t('Razão', 'Ratio')}</th><th>{t('Cascata STJ', 'Fee Cascade')}</th><th>{t('Economia Price', 'Price Savings')}</th><th>{t('Indébito 2x', '2x Refund')}</th></tr></thead><tbody id="batchTableBody"></tbody></table></div>
              <div class="btn-row no-print" style="margin-top:16px;">
                <button id="btnBatchExcel" class="btn btn-gold" type="button">{t('Baixar Excel Consolidado do Lote (.xls)', 'Download Consolidated Batch Excel (.xls)')}</button>
                <button id="btnBatchSendSuper" class="btn btn-outline" type="button">{t('Enviar Lote para Plano Superendividamento (60m)', 'Send Batch to 60-Month Debt Plan')}</button>
                <button id="btnBatchCopyPet" class="btn btn-outline" type="button">{t('Copiar Petição Inicial Integrada', 'Copy Integrated Brief')}</button>
              </div>
            </div>
            <div class="card no-print"><h3 class="card-title">{t('Petição Inicial Completa Integrada ao Lote', 'Integrated Batch Initial Complaint')}</h3><textarea id="batchPetitionOutput" class="petition-textarea" readonly></textarea></div>
          </div>
        </div>
      </div>
    </section>

    <!-- ==================== PAINEL 3: CONTRATO INDIVIDUAL ==================== -->
    <section id="panelContract" class="hidden">
      <div class="grid-main">
        <div class="card input-panel">
          <h2 class="card-title">{t('Dados do Contrato Bancário', 'Loan Contract Parameters')}</h2>
          <div class="ccb-box no-print">
            <div class="ccb-box-head"><strong style="font-size:12.5px;color:#0b1d2e;">{t('Leitor Automático de PDF da CCB / Contrato', 'Automatic Loan PDF Reader')}</strong><span class="ccb-badge">{t('100% Local • LGPD', '100% Local • Private')}</span></div>
            <div class="hint" style="margin:0 0 8px;">{t('Selecione o PDF da CCB para extrair valores, taxa e seguros localmente.', 'Select a loan contract PDF to extract principal, rates, and bundled fees locally.')}</div>
            <div class="btn-row" style="align-items:center;"><input id="ccbPdfInput" type="file" accept=".pdf,application/pdf" style="padding:5px;font-size:12px;flex:1;"><button id="btnCcbSample" class="btn btn-sm btn-outline" type="button">{t('Testar CCB', 'Load Sample')}</button></div>
            <div id="ccbStatus" class="ccb-status"></div>
          </div>
          <div class="form-group"><label for="contractLabel">{t('Identificação do Contrato', 'Contract Label')}</label><input id="contractLabel" type="text" value="{spec.sample_label}"></div>
          <div class="form-group"><label for="modality">{t('Modalidade de Crédito (Série Oficial BACEN)', 'Credit Product (Official Central Bank Series)')}</label><select id="modality"></select></div>
          <div class="form-row">
            <div class="form-group"><label for="contractDate">{t('Mês/Ano Contratação', 'Origination Month')}</label><input id="contractDate" type="month" value="{spec.sample_date}"></div>
            <div class="form-group"><label for="bacenRate">{t('Taxa Média BACEN (% a.m.)', 'Central Bank Avg (% /mo)')}</label><input id="bacenRate" type="number" step="0.01" min="0.01" value="1.80"></div>
          </div>
          <div id="bacenStatus" class="bacen-pill loading">{t('Carregando série oficial do BACEN...', 'Loading official Central Bank series...')}</div>
          <div class="form-row">
            <div class="form-group"><label for="principal">{t('Valor Financiado (R$)', 'Financed Principal (BRL)')}</label><input id="principal" type="number" step="100" min="1" value="{spec.sample_principal:.2f}"></div>
            <div class="form-group"><label for="embeddedFees">{t('Total Tarifas/Seguros (R$)', 'Bundled Fees/Insurance (BRL)')}</label><input id="embeddedFees" type="number" step="50" min="0" value="{spec.sample_fees:.2f}"></div>
          </div>
          <details id="stjAccordion" class="stj-accordion">
            <summary><span>{t('Detalhar Tarifas Indevidas (Temas STJ 972, 958 e 618)', 'Itemize Bundled Insurance &amp; Origination Fees')}</span><span>&#9662;</span></summary>
            <div style="margin-top:10px;">
              <div class="form-row">
                <div class="form-group"><label for="feeSeguro">{t('Seguro Prestamista (T. 972)', 'Credit Insurance')}</label><input id="feeSeguro" type="number" step="50" min="0" value="{spec.sample_fees:.2f}"></div>
                <div class="form-group"><label for="feeAvaliacao">{t('Tarifa Avaliação (T. 958)', 'Appraisal Fee')}</label><input id="feeAvaliacao" type="number" step="50" min="0" value="0.00"></div>
              </div>
              <div class="form-row">
                <div class="form-group"><label for="feeRegistro">{t('Registro Contrato (T. 958)', 'Registration Fee')}</label><input id="feeRegistro" type="number" step="50" min="0" value="0.00"></div>
                <div class="form-group"><label for="feeTerceiros">{t('Serv. Terceiros (T. 958)', 'Third-Party Fee')}</label><input id="feeTerceiros" type="number" step="50" min="0" value="0.00"></div>
              </div>
              <div class="form-group" style="margin-bottom:0;"><label for="feeTac">{t('TAC / TEC / Cadastro (T. 618)', 'Origination / Setup Fees')}</label><input id="feeTac" type="number" step="50" min="0" value="0.00"></div>
            </div>
          </details>
          <div class="form-row">
            <div class="form-group"><label for="installment">{t('Valor da Parcela (R$)', 'Monthly Payment (BRL)')}</label><input id="installment" type="number" step="10" min="1" value="{spec.sample_installment:.2f}"></div>
            <div class="form-group"><label for="declaredRate">{t('Taxa Informada (% a.m.)', 'Disclosed Rate (% /mo)')}</label><input id="declaredRate" type="number" step="0.01" min="0" value="{spec.sample_declared}"></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label for="totalInstallments">{t('Prazo Total (parcelas)', 'Total Term (months)')}</label><input id="totalInstallments" type="number" step="1" min="1" max="600" value="{spec.sample_n}"></div>
            <div class="form-group"><label for="paidInstallments">{t('Parcelas Já Pagas', 'Installments Paid')}</label><input id="paidInstallments" type="number" step="1" min="0" max="600" value="{spec.sample_paid}"></div>
          </div>
          <button id="btnCalculate" class="btn btn-primary" type="button">{t('Auditar Contrato &amp; Gerar Grafo + Laudo', 'Audit Loan &amp; Generate Graph + Report')}</button>
        </div>

        <div>
          <div id="contractVault"></div>
          <div id="contractResultsContent" class="hidden">
            <div class="card">
              <div id="verdictBanner" class="verdict-banner CONFORME"><div><div id="verdictTitle" class="verdict-title">—</div><div id="verdictSub" class="verdict-sub">—</div></div><div id="verdictRatio" class="verdict-ratio">1.00x</div></div>
              <div id="cascadeAlert" class="cascade-banner hidden"></div>
              <div class="kpi-grid">
                <div class="kpi bad"><div class="kpi-label">{t('Taxa Efetiva Real', 'True Effective IRR')}</div><div id="kpiRealRate" class="kpi-val">—</div><div id="kpiRealRateSub" class="kpi-sub">—</div></div>
                <div class="kpi"><div class="kpi-label">{t('Taxa Média BACEN', 'Central Bank Avg')}</div><div id="kpiBacenRate" class="kpi-val">—</div><div id="kpiBacenRateSub" class="kpi-sub">—</div></div>
                <div class="kpi good accent"><div class="kpi-label">{t('Economia Total (Price)', 'Total Savings (Price)')}</div><div id="kpiSavings" class="kpi-val">—</div><div id="kpiSavingsSub" class="kpi-sub">—</div></div>
                <div class="kpi good"><div class="kpi-label">{t('Indébito Pago Simples', 'Paid Overcharge (1x)')}</div><div id="kpiRefund" class="kpi-val">—</div><div id="kpiRefundSub" class="kpi-sub">—</div></div>
              </div>
              <div id="contractGraphBox"></div>
              <h3 class="card-title" style="margin-top:18px;">{t('Comparativo Pericial dos 3 Cenários de Recálculo', 'Forensic Comparison of 3 Recalculation Methods')}</h3>
              <div class="table-wrap"><table><thead><tr><th>{t('Cenário Metodológico', 'Method')}</th><th>{t('1ª Parcela', '1st Payment')}</th><th>{t('Total Banco', 'Bank Total')}</th><th>{t('Total Recalc.', 'Fair Total')}</th><th>{t('Economia Total', 'Total Savings')}</th><th>{t('Indébito (1x)', 'Refund (1x)')}</th><th>{t('Dobro CDC (2x)', 'Double (2x)')}</th></tr></thead><tbody id="scenariosBody"></tbody></table></div>
              <div class="chart-box"><div class="chart-legend"><span><i class="dot" style="background:#b91c1c"></i>{t('Saldo Banco (Original)', 'Original Bank Balance')}</span><span><i class="dot" style="background:#0f766e"></i>{t('Recálculo BACEN (Price)', 'Central Bank Recalc (Price)')}</span><span><i class="dot" style="background:#c89b3c"></i>{t('Método de Gauss (Simples)', 'Gauss Method (Simple)')}</span></div><div id="balanceChart"></div></div>
              <div class="btn-row no-print" style="margin-top:16px;">
                <button id="btnDownloadExcel" class="btn btn-gold" type="button">{t('Baixar Planilha Excel com Fórmulas (.xls)', 'Download Open-Formula Excel (.xls)')}</button>
                <button id="btnPrintPdf" class="btn btn-outline" type="button">{t('Imprimir / Salvar Memória em PDF', 'Print / Save PDF Report')}</button>
              </div>
            </div>
            <div class="card no-print">
              <div class="card-title"><span>{t('Bloco Técnico para Petição Inicial + 8 Quesitos Periciais', 'Technical Legal Brief + 8 Expert Questions')}</span><div class="btn-row"><button id="btnCopyPetition" class="btn btn-sm btn-gold" type="button">{t('Copiar Minuta e Quesitos', 'Copy Brief &amp; Questions')}</button><button id="btnDownloadPetition" class="btn btn-sm btn-outline" type="button">{t('Baixar .txt', 'Download .txt')}</button></div></div>
              <textarea id="petitionOutput" class="petition-textarea" readonly></textarea>
            </div>
            <div class="card">
              <div class="card-title"><span>{t('Evolução Parcela a Parcela (Banco vs. Taxa Média BACEN)', 'Installment-by-Installment Amortization Schedule')}</span><label class="no-print" style="display:inline-flex;align-items:center;gap:6px;margin:0;font-weight:600;cursor:pointer;"><input id="showAllRows" type="checkbox" style="width:auto;"><span>{t('Mostrar todas', 'Show all')}</span></label></div>
              <div id="scheduleLimitNote" class="hint" style="margin-bottom:8px;"></div>
              <div class="table-wrap"><table><thead><tr><th>#</th><th>{t('Parc. Banco', 'Bank Pmt')}</th><th>{t('Juros Banco', 'Bank Int.')}</th><th>{t('Saldo Banco', 'Bank Bal.')}</th><th>{t('Parc. BACEN', 'Fair Pmt')}</th><th>{t('Juros BACEN', 'Fair Int.')}</th><th>{t('Saldo BACEN', 'Fair Bal.')}</th><th>{t('Dif. Mês', 'Mo. Diff')}</th><th>{t('Dif. Acum.', 'Cum. Diff')}</th></tr></thead><tbody id="scheduleBody"></tbody></table></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ==================== PAINEL 4: RMC / RCC ==================== -->
    <section id="panelRmc" class="hidden">
      <div class="grid-main">
        <div class="card input-panel">
          <h2 class="card-title">{t('Conversão RMC / RCC em Consignado', 'RMC / RCC Conversion to Payroll Loan')}</h2>
          <div class="form-group"><label for="rmcWithdrawn">{t('Valor do Saque Inicial Liberado (R$)', 'Initial Cash Withdrawn (BRL)')}</label><input id="rmcWithdrawn" type="number" step="100" value="4500.00"></div>
          <div class="form-row">
            <div class="form-group"><label for="rmcDeduction">{t('Desconto Mensal RMC/RCC (R$)', 'Monthly Deduction (BRL)')}</label><input id="rmcDeduction" type="number" step="10" value="180.00"></div>
            <div class="form-group"><label for="rmcMonths">{t('Meses Já Descontados', 'Months Already Deducted')}</label><input id="rmcMonths" type="number" step="1" value="48"></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label for="rmcBacenRate">{t('Taxa Média Consignado BACEN (% a.m.)', 'Central Bank Payroll Avg (% /mo)')}</label><input id="rmcBacenRate" type="number" step="0.01" value="1.80"></div>
            <div class="form-group"><label for="rmcTerm">{t('Prazo Padrão Consignado (meses)', 'Standard Payroll Term (months)')}</label><input id="rmcTerm" type="number" step="1" value="84"></div>
          </div>
          <button id="btnRmcRun" class="btn btn-primary" type="button">{t('Calcular Conversão RMC / RCC', 'Run RMC / RCC Conversion')}</button>
        </div>
        <div>
          <div id="rmcVault"></div>
          <div id="rmcResultsContent" class="hidden">
            <div class="card">
              <h2 class="card-title">{t('Diagnóstico Pericial — Conversão RMC / RCC', 'Forensic Diagnosis — RMC / RCC Conversion')}</h2>
              <div class="kpi-grid">
                <div class="kpi bad"><div class="kpi-label">{t('Total Já Descontado', 'Total Deducted')}</div><div id="rmcTotalDeducted" class="kpi-val">—</div></div>
                <div class="kpi"><div class="kpi-label">{t('Parcela Justa Consignado', 'Fair Payroll Payment')}</div><div id="rmcFairPmt" class="kpi-val">—</div><div class="kpi-sub">{t('Total justo:', 'Fair total:')} <span id="rmcFairTotal">—</span></div></div>
                <div class="kpi good accent"><div class="kpi-label">{t('Indébito Pago Simples', 'Paid Overcharge (1x)')}</div><div id="rmcExcessSimple" class="kpi-val">—</div><div class="kpi-sub">{t('Dobro (CDC):', 'Double (2x):')} <span id="rmcExcessDouble">—</span></div></div>
                <div class="kpi good"><div class="kpi-label">{t('Excedente Pós-Quitação', 'Post-Payoff Surplus')}</div><div id="rmcFullPayoff" class="kpi-val">—</div><div class="kpi-sub">{t('Saldo justo:', 'Fair balance:')} <span id="rmcRemBal">—</span></div></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ==================== PAINEL 5: SUPERENDIVIDAMENTO ==================== -->
    <section id="panelSuper" class="hidden">
      <div class="grid-main">
        <div class="card input-panel">
          <h2 class="card-title">{t('Orçamento Familiar &amp; Regras (Art. 104-A CDC)', 'Household Budget &amp; Restructuring Rules (60m)')}</h2>
          <div class="form-row">
            <div class="form-group"><label for="superIncome">{t('Renda Líquida Mensal (R$)', 'Net Monthly Income (BRL)')}</label><input id="superIncome" type="number" step="100" value="4800.00"></div>
            <div class="form-group"><label for="superEssentials">{t('Mínimo Existencial / Essenciais (R$)', 'Essential Living Minimum (BRL)')}</label><input id="superEssentials" type="number" step="100" value="3200.00"></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label for="superMonths">{t('Prazo do Plano (máx. 60m)', 'Plan Term (max 60m)')}</label><input id="superMonths" type="number" min="1" max="60" value="60"></div>
            <div class="form-group"><label for="superGrace">{t('Carência Inicial (0 a 6m)', 'Grace Period (0–6m)')}</label><input id="superGrace" type="number" min="0" max="6" value="3"></div>
          </div>
          <div class="form-group"><label for="superMaxPct">{t('Teto Máximo da Renda (%)', 'Max Income Cap (%)')}</label><input id="superMaxPct" type="number" min="10" max="60" value="30"></div>
          <div class="card-title" style="margin-top:14px;margin-bottom:8px;"><span style="font-size:14px;">{t('Credores no Plano', 'Creditors in Plan')}</span><button id="btnAddDebt" class="btn btn-sm btn-outline" type="button">{t('+ Adicionar Banco', '+ Add Lender')}</button></div>
          <div id="superDebtsList"></div>
          <button id="btnSuperRun" class="btn btn-primary" type="button" style="margin-top:10px;">{t('Gerar Plano 60m + Grafo Familiar', 'Generate 60m Plan + Family Graph')}</button>
        </div>
        <div>
          <div id="superVault"></div>
          <div id="superResultsContent" class="hidden">
            <div class="card">
              <div id="superBanner" class="verdict-banner INDICIO_FORTE"><div><div id="superBannerTitle" class="verdict-title">—</div><div id="superBannerSub" class="verdict-sub">—</div></div><div id="superBannerRatio" class="verdict-ratio">0%</div></div>
              <div class="kpi-grid">
                <div class="kpi bad"><div class="kpi-label">{t('Passivo Consolidado', 'Consolidated Debt')}</div><div id="superTotalDebt" class="kpi-val">—</div><div id="superHaircutSub" class="kpi-sub">—</div></div>
                <div class="kpi good accent"><div class="kpi-label">{t('Nova Parcela do Plano', 'New Plan Payment')}</div><div id="superProposedPmt" class="kpi-val">—</div><div id="superProposedSub" class="kpi-sub">—</div></div>
                <div class="kpi good"><div class="kpi-label">{t('Alívio Mensal Imediato', 'Monthly Relief')}</div><div id="superRelief" class="kpi-val">—</div></div>
                <div class="kpi"><div class="kpi-label">{t('Renda Preservada', 'Income Preserved')}</div><div id="superPreserved" class="kpi-val">—</div></div>
              </div>
              <div id="superGraphBox"></div>
              <h3 class="card-title" style="margin-top:18px;">{t('Rateio Proporcional por Credor (Pari Passu — 60 Meses)', 'Pro-Rata Creditor Allocation (Pari Passu — 60 Months)')}</h3>
              <div class="table-wrap"><table><thead><tr><th>{t('Credor', 'Creditor')}</th><th>{t('Saldo', 'Balance')}</th><th>{t('Parcela Atual', 'Current Pmt')}</th><th>{t('Rateio %', 'Share %')}</th><th>{t('Nova Parcela', 'New Pmt')}</th><th>{t('Total Plano', 'Plan Total')}</th><th>{t('Alívio/Mês', 'Relief/Mo')}</th></tr></thead><tbody id="superAllocBody"></tbody></table></div>
              <div class="btn-row no-print" style="margin-top:16px;">
                <button id="btnDownloadSuperExcel" class="btn btn-gold" type="button">{t('Baixar Planilha Excel do Plano (.xls)', 'Download Plan Excel (.xls)')}</button>
                <button id="btnCopySuperMinute" class="btn btn-outline" type="button">{t('Copiar Minuta Art. 104-A CDC', 'Copy Legal Plan Draft')}</button>
              </div>
            </div>
            <div class="card no-print"><h3 class="card-title">{t('Minuta do Plano de Pagamento em Bloco (Art. 104-A CDC)', 'Unified Debt Restructuring Plan Draft')}</h3><textarea id="superMinute" class="petition-textarea" readonly></textarea></div>
          </div>
        </div>
      </div>
    </section>

    <!-- ==================== PAINEL 6: LEI DE BENFORD ==================== -->
    <section id="panelBenford" class="hidden">
      <div class="grid-main">
        <div class="card input-panel">
          <h2 class="card-title">{t('Auditoria Forense — Lei de Benford', "Forensic Audit — Benford's Law")}</h2>
          <div class="form-group"><label for="benfordInput">{t('Cole os valores de lançamentos/extratos', 'Paste ledger / bank statement amounts')}</label><textarea id="benfordInput" rows="10" placeholder="1250.40&#10;3490.00&#10;890.50"></textarea></div>
          <div class="btn-row">
            <button id="btnBenfordRun" class="btn btn-primary" style="flex:1" type="button">{t('Executar Teste de Benford', "Run Benford's Law Test")}</button>
            <button id="btnBenfordSample" class="btn btn-outline" type="button">{t('Carregar Exemplo', 'Load Sample')}</button>
          </div>
        </div>
        <div>
          <div id="benfordVault"></div>
          <div id="benfordResultsContent" class="hidden">
            <div class="card">
              <h2 class="card-title">{t('Conformidade Estatística (Critério de Nigrini — MAD e Qui-Quadrado)', 'Statistical Conformity (Nigrini Criteria — MAD &amp; Chi-Square)')}</h2>
              <div class="kpi-grid">
                <div class="kpi"><div class="kpi-label">{t('Amostra (N)', 'Sample (N)')}</div><div id="benfordN" class="kpi-val">0</div></div>
                <div class="kpi"><div class="kpi-label">MAD</div><div id="benfordMad" class="kpi-val">0.00000</div></div>
                <div class="kpi"><div class="kpi-label">Chi-Square</div><div id="benfordChi" class="kpi-val">0.00</div></div>
                <div class="kpi accent"><div class="kpi-label">{t('Classificação', 'Classification')}</div><div id="benfordStatus" class="kpi-val" style="font-size:14px">—</div></div>
              </div>
              <div class="table-wrap"><table><thead><tr><th>{t('1º Dígito', '1st Digit')}</th><th>{t('Freq.', 'Count')}</th><th>{t('Observado %', 'Observed %')}</th><th>{t('Esperado Benford %', 'Expected %')}</th><th>{t('Desvio (p.p.)', 'Deviation (p.p.)')}</th></tr></thead><tbody id="benfordBody"></tbody></table></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </main>

  <section class="seo-section">
    <div class="card">
      <h2 class="card-title">{t('Base Técnica, Metodologia Pericial & Perguntas Frequentes', 'Methodology & Frequently Asked Questions')}</h2>
      {faqs_html}
      {'' if is_en else f'''<div class="seo-guides-strip">
        <strong style="font-size:12.5px;color:#526377;">Guias Técnicos &amp; Tabelas Oficiais BACEN:</strong>
        <a href="{prefix}guias/">Biblioteca Completa</a>
        <a href="{prefix}guias/tabela-taxa-media-bacen-consignado-inss-25468/">Tabela BACEN Consignado (25468)</a>
        <a href="{prefix}guias/impugnacao-excesso-execucao-art-525-cpc/">Excesso de Execução (Art. 525 CPC)</a>
        <a href="{prefix}guias/efeito-cascata-seguro-prestamista-tema-972-stj/">Efeito Cascata Seguro (Tema 972 STJ)</a>
        <a href="{prefix}guias/revisao-rmc-rcc-cartao-consignado-calculo/">Revisão RMC/RCC</a>
        <a href="{prefix}guias/plano-superendividamento-60-meses-art-104a-cdc/">Superendividamento 60m</a>
        <a href="{prefix}guias/tabela-taxa-media-bacen-veiculos-cdc-25471-capital-giro/">Tabela Veículos (25471) &amp; PJ</a>
      </div>'''}
    </div>
  </section>

{_render_expert_services_section(is_en)}

{_render_footer(is_en, prefix)}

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


def _render_educational_page(is_en: bool = False) -> str:
    t = lambda pt, en: en if is_en else pt
    slug = "en/how-it-works" if is_en else "como-funciona"
    asset_base = "../../assets/" if is_en else "../assets/"
    suite_href = "../index.html" if is_en else "../index.html"
    canonical = f"{BASE_URL}/{slug}/"
    nav_links_html = _build_nav_html(slug, is_en, "../../" if is_en else "../")
    page_cfg_json = json.dumps({"lang": "en" if is_en else "pt", "isEducational": True, "assetBase": asset_base})
    year = datetime.now(timezone.utc).year
    ld = {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "name": t("Como Funciona o VERITAXA — Guia Visual e Educacional", "How VERITAXA Works — Visual & Educational Guide"),
        "url": canonical,
        "description": t(
            "Entenda de forma visual, simples e intuitiva o que é o VERITAXA, por que ele existe e quais problemas bancários e periciais resolve com Grafos Interativos.",
            "Understand visually and intuitively what VERITAXA is, why it exists, and how its Interactive Forensic Graphs turn complex banking math into instant clarity.",
        ),
    }

    mod_links = [
        (t("../impugnacao-de-calculos/", "../?mode=impugnacao"), t("Carro-Chefe • IA Híbrida", "Flagship • Hybrid AI"), "gold",
         t("1. Impugnação de Cálculos", "1. Calculation Challenge"),
         t("Confronta a Sentença contra o laudo ou cálculo da parte contrária, apura o Excesso de Execução (art. 525 CPC) e redige os tópicos da impugnação com rigor matemático.",
           "Cross-checks the court judgment against opposing spreadsheets, isolates exact Excess Execution overcharges, and drafts structured challenge topics."),
         t("Conhecer Impugnação", "Explore Calculation Challenge")),
        (t("../revisao-em-lote/", "../?mode=batch"), t("Escala para Escritórios", "Built for Law Firms"), "",
         t("2. Lote para Escritórios", "2. Law Firm Batch"),
         t("Audita vários contratos bancários simultaneamente (multi-PDF ou CSV) contra o BACEN, gera a Petição Inicial Integrada e transfere o lote em 1 clique para o Plano 60m.",
           "Audits multiple banking contracts simultaneously (multi-PDF or CSV) against official Central Bank series, drafts an Integrated Complaint, and exports to a 60m Debt Plan."),
         t("Conhecer Lote para Escritórios", "Explore Law Firm Batch")),
        (t("../consignado/", "../?mode=contract&mod=consignado_inss"), t("Revisão Individual", "Single Loan Audit"), "",
         t("3. Auditoria de Contrato &amp; BACEN", "3. Loan &amp; Central Bank Audit"),
         t("Descobre a taxa real embutida no empréstimo (Consignado, CDC, Capital de Giro, Imobiliário), expurga tarifas em cascata e entrega Price, SAC, Gauss, Excel aberto e 8 Quesitos.",
           "Uncovers true effective IRR (payroll, auto, business, mortgage), strips out cascading hidden fees, and delivers Price, SAC, Gauss, open Excel, and 8 Expert Questions."),
         t("Conhecer Auditoria", "Explore Loan Audit")),
        (t("../rmc-rcc/", "../?mode=rmc"), t("INSS &amp; Servidores", "Payroll Credit Card"), "",
         t("4. Conversão RMC / RCC", "4. RMC / RCC Conversion"),
         t("Converte descontos perpétuos de cartão de crédito consignado em empréstimo consignado tradicional à Taxa Média do BACEN, apurando o indébito simples e em dobro.",
           "Converts perpetual payroll credit-card deductions into a standard fixed-term payroll loan at official Central Bank rates, computing simple and double restitution."),
         t("Conhecer RMC / RCC", "Explore RMC / RCC")),
        (t("../superendividamento/", "../?mode=super"), t("Lei nº 14.181/2021", "60-Month Restructuring"), "",
         t("5. Superendividamento (60m)", "5. Over-Indebtedness Plan (60m)"),
         t("Protege o Mínimo Existencial da família, organiza todos os credores em um plano proporcional de até 60 meses e gera Grafo didático ideal para audiências de conciliação.",
           "Protects the household living minimum, organizes all creditors into a fair pro-rata plan up to 60 months, and renders a courtroom-ready Didactic Graph."),
         t("Conhecer Superendividamento", "Explore Debt Plan")),
        (t("../capital-de-giro/", "../?mode=benford"), t("Auditoria Forense", "Forensic Statistics"), "",
         t("6. Lei de Benford", "6. Benford's Law Audit"),
         t("Aplica análise estatística forense (critérios de Nigrini — MAD e Qui-Quadrado) sobre extratos e lançamentos contábeis para rastrear anomalias numéricas em massa.",
           "Applies forensic statistical testing (Nigrini criteria — MAD and Chi-Square) across statements and ledgers to detect numerical anomalies at scale."),
         t("Conhecer Auditoria PJ", "Explore Benford's Law")),
    ]
    modules_html = "\n".join(
        f'<article class="edu-module-card"><div><span class="edu-module-tag {cls}">{tag}</span><h3>{title}</h3><p>{desc}</p></div><a class="edu-module-link" href="{href}">{cta} &rarr;</a></article>'
        for href, tag, cls, title, desc, cta in mod_links
    )

    return f"""<!DOCTYPE html>
<html lang="{'en' if is_en else 'pt-BR'}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="google-site-verification" content="{GSC_TOKEN}">
  <title>{t('Como Funciona o VERITAXA — Guia Visual e Educacional em Grafo', 'How VERITAXA Works — Visual & Educational Graph Guide')}</title>
  <meta name="description" content="{ld['description']}">
  <link rel="canonical" href="{canonical}">
  <meta property="og:title" content="{ld['name']}">
  <meta property="og:description" content="{ld['description']}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="{canonical}">
  <meta property="og:image" content="{OG_IMAGE_URL}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="{OG_IMAGE_URL}">
  <link rel="stylesheet" href="{asset_base}style.css">
  <script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand" href="{suite_href}">
        <div class="brand-mark">V</div>
        <div>
          <span class="brand-name">VERITAXA</span>
          <span class="brand-sub">{t('Suíte Jurídico-Pericial Bancária', 'Forensic Legal-Financial Suite')}</span>
        </div>
      </a>
      <nav class="nav-links" aria-label="{t('Navegação principal', 'Primary navigation')}">
        {nav_links_html}
        <button id="vtxTopLicenseBtn" type="button" class="license-topbar-pill">&#128274; {t('Acesso / Código VTX', 'Unlock / VTX Code')}</button>
      </nav>
    </div>
  </header>

  <section class="edu-hero">
    <div class="edu-hero-inner">
      <div class="hero-badge">{t('Guia Educacional &amp; Arquitetura Visual • Sem Juridiquês', 'Visual &amp; Educational Architecture Guide • Plain English')}</div>
      <h1>{t('O que é o VERITAXA e Por Que Ele Existe', 'What VERITAXA Is and Why It Exists')}</h1>
      <p>{t('Contratos bancários, laudos contábeis e execuções judiciais costumam ser apresentados como caixas-pretas indecifráveis. O VERITAXA nasceu para transformar matemática financeira de alta complexidade em <strong>prova auditável e clareza visual imediata</strong> — para advogados, peritos, magistrados e cidadãos.', 'Banking contracts, expert reports, and enforcement spreadsheets are often presented as impenetrable black boxes. VERITAXA was built to turn complex financial math into <strong>auditable proof and immediate visual clarity</strong> — for lawyers, forensic experts, judges, and everyday citizens.')}</p>
    </div>
  </section>

  <main class="edu-container">
    <section class="edu-section">
      <div class="edu-section-header">
        <span class="edu-kicker">{t('Razão de Existir', 'Why It Exists')}</span>
        <h2>{t('Três Dores Reais que o VERITAXA Resolve', 'Three Real Problems VERITAXA Solves')}</h2>
        <p>{t('Mais do que uma calculadora, o VERITAXA foi concebido para eliminar o abismo entre o rigor da perícia matemática e a compreensão humana do problema.', 'More than a calculator, VERITAXA was engineered to bridge the gap between forensic mathematical rigor and effortless human comprehension.')}</p>
      </div>
      <div class="edu-pillars-3">
        <article class="edu-pillar-card">
          <div class="edu-pillar-num">{t('01 / TRANSPARÊNCIA', '01 / TRANSPARENCY')}</div>
          <h3>{t('O Fim da Caixa-Preta Bancária', 'Ending the Banking Black Box')}</h3>
          <p>{t('Seguros embutidos, tarifas financiadas e taxas acima da média oficial do Banco Central multiplicam dívidas silenciosamente. O VERITAXA expõe cada centavo de forma verificável.', 'Bundled credit insurance, financed fees, and above-market interest rates quietly multiply debt. VERITAXA exposes every cent transparently.')}</p>
        </article>
        <article class="edu-pillar-card">
          <div class="edu-pillar-num">{t('02 / RIGOR PERICIAL', '02 / FORENSIC RIGOR')}</div>
          <h3>{t('Matemática Determinística, Não Achismo', 'Deterministic Math, Not Guesswork')}</h3>
          <p>{t('Diferente de chats genéricos de IA que erram contas de juros compostos, toda a matemática roda em motor determinístico com planilhas Excel de fórmulas abertas — zero alucinação.', 'Unlike generic AI chats that hallucinate compound interest, 100% of math runs in a deterministic engine with open-formula Excel workbooks — zero hallucination.')}</p>
        </article>
        <article class="edu-pillar-card">
          <div class="edu-pillar-num">{t('03 / CLAREZA VISUAL', '03 / VISUAL CLARITY')}</div>
          <h3>{t('Grafos que Qualquer Pessoa Entende', 'Graphs Anyone Can Understand')}</h3>
          <p>{t('Em vez de depender apenas de tabelas áridas com 84 linhas, o VERITAXA desenha Grafos Interativos que mostram, em um olhar, de onde veio o prejuízo e qual é o valor justo.', 'Instead of relying solely on dense 84-row amortization tables, VERITAXA renders Interactive Graphs showing at a glance where overcharges originated and what is fair.')}</p>
        </article>
      </div>
    </section>

    <section class="edu-section">
      <div class="edu-section-header">
        <span class="edu-kicker">{t('Visão Panorâmica em Grafo', 'Panoramic Graph View')}</span>
        <h2>{t('Como o VERITAXA Conecta Problemas Reais a Soluções Prontas', 'How VERITAXA Connects Real Problems to Ready Proof')}</h2>
        <p>{t('Explore o mapa interativo abaixo: ao passar o mouse ou clicar em qualquer bloco, o grafo ilumina exatamente o caminho da dor até a entrega pronta.', 'Explore the interactive map below: hover or click any block to spotlight the exact pathway from problem to deliverable.')}</p>
      </div>
      <div id="eduEcosystemGraph"></div>
    </section>

    <section class="edu-section">
      <div class="edu-section-header">
        <span class="edu-kicker">{t('Anatomia Didática Interativa', 'Interactive Visual Anatomy')}</span>
        <h2>{t('Entenda em 30 Segundos o Que o VERITAXA Faz em Cada Cenário', 'Understand in 30 Seconds What VERITAXA Does in Each Scenario')}</h2>
        <p>{t('Alterne entre os três grandes problemas atendidos pela plataforma e clique nos nós do grafo para ler a explicação em linguagem simples.', 'Switch between the three flagship scenarios covered by the suite and click any node to read a plain-English explanation.')}</p>
      </div>
      <div id="eduAnatomyExplorer"></div>
    </section>

    <section class="edu-section">
      <div class="edu-section-header">
        <span class="edu-kicker">{t('Ecossistema Completo', 'Full Ecosystem')}</span>
        <h2>{t('Os 6 Módulos da Suíte Explicados de Forma Simples', 'All 6 Suite Modules Explained Simply')}</h2>
        <p>{t('Cada módulo resolve uma necessidade prática específica — todos integrados à mesma base oficial do Banco Central e visualizações em Grafo.', 'Each module solves a concrete legal-financial workflow — all powered by official Central Bank data and Interactive Graphs.')}</p>
      </div>
      <div class="edu-modules-grid">
        {modules_html}
      </div>
    </section>

    <section class="edu-section">
      <div class="edu-section-header">
        <span class="edu-kicker">{t('Arquitetura &amp; Segurança', 'Architecture &amp; Trust')}</span>
        <h2>{t('Por Que Profissionais Exigentes Escolhem o VERITAXA', 'Why Demanding Professionals Trust VERITAXA')}</h2>
      </div>
      <div class="edu-trust-strip">
        <div class="edu-trust-item"><strong>{t('Zero Alucinação Matemática', 'Zero Math Hallucination')}</strong><span>{t('Todas as cifras vêm de fórmulas determinísticas conferíveis no Excel; a IA apenas estrutura o texto sobre números auditados.', 'All numbers come from auditable deterministic formulas in Excel; AI solely structures legal prose around verified figures.')}</span></div>
        <div class="edu-trust-item"><strong>{t('API Oficial do Banco Central', 'Official Central Bank API')}</strong><span>{t('Consulta direta às séries públicas SGS do BACEN para a modalidade e o mês exatos de contratação.', 'Direct lookup against official public Central Bank (SGS) series for the exact credit product and origination month.')}</span></div>
        <div class="edu-trust-item"><strong>{t('Privacidade Total (LGPD)', '100% Local Privacy')}</strong><span>{t('A leitura dos PDFs de sentenças, laudos e CCBs acontece 100% dentro do seu navegador, sem expor dados sigilosos dos clientes.', 'PDF parsing of judgments, expert reports, and loan contracts runs 100% inside your browser, keeping sensitive client files private.')}</span></div>
        <div class="edu-trust-item"><strong>{t('Liberação em 2 Segundos', 'Instant 2-Second Unlock')}</strong><span>{t('Plataforma 100% self-service via Pix ou Cartão (Mercado Pago): acesso liberado automaticamente, sem filas e sem reuniões.', '100% self-service access via Pix or Card (Mercado Pago): unlocked automatically in seconds with no sales calls.')}</span></div>
      </div>
    </section>

    <section class="edu-cta-banner">
      <h2>{t('Pronto para Auditar um Caso Real com Clareza Absoluta?', 'Ready to Audit a Real Case with Absolute Clarity?')}</h2>
      <p>{t('Escolha o acesso ideal para a sua necessidade — teste demonstrações reais por apenas R$ 2,00 ou assine o VERITAXA BLACK (único plano com garantia de 7 dias, demos inclusas e direito ao Laudo Assinado pelo Perito).', 'Choose the right tier for your case — inspect real demonstrations for just R$ 2.00 or subscribe to VERITAXA BLACK (the sole plan with a 7-day refund guarantee, free demos, and Signed Expert Report access).')}</p>
      <div class="btn-row" style="justify-content:center;">
        <button id="btnEduOpenPlans" type="button" class="btn btn-gold">{t('Ver Planos &amp; Liberar Acesso', 'View Plans &amp; Unlock Access')}</button>
        <a href="{t('../demonstracao/', '../demo/')}" class="btn btn-outline" style="background:rgba(255,255,255,0.12);color:#fde68a;border-color:rgba(253,230,138,0.45);text-decoration:none;">&#128065; {t('Demonstração Real (R$ 2 • Grátis BLACK)', 'Real Demo (R$ 2 • Free in BLACK)')}</a>
        <a href="{suite_href}" class="btn btn-outline" style="background:rgba(255,255,255,0.08);color:#fff;border-color:rgba(255,255,255,0.28);text-decoration:none;">{t('Ir para a Suíte de Ferramentas', 'Open the Forensic Suite')}</a>
        {'' if is_en else '<a href="../guias/" class="btn btn-outline" style="background:rgba(255,255,255,0.08);color:#fff;border-color:rgba(255,255,255,0.28);text-decoration:none;">Guias &amp; Tabelas BACEN</a>'}
      </div>
      <div class="edu-support-note">{t('Dúvidas?', 'Questions?')} <a href="mailto:{SUPPORT_EMAIL}">{SUPPORT_EMAIL}</a> &bull; <a href="https://wa.me/{SUPPORT_WA_DIGITS}?text={'Hello%2C%20I%20have%20a%20question%20about%20VERITAXA.' if is_en else 'Ol%C3%A1%2C%20tenho%20uma%20d%C3%BAvida%20sobre%20o%20VERITAXA.'}" target="_blank" rel="noopener noreferrer">WhatsApp: {SUPPORT_WA_DISPLAY_EN if is_en else SUPPORT_WA_DISPLAY_PT}</a></div>
    </section>
  </main>

{_render_expert_services_section(is_en)}

{_render_footer(is_en, '../../' if is_en else '../')}

  <script>window.VERITAXA_PAGE = {page_cfg_json};</script>
  <script src="{asset_base}graph_engine.js"></script>
  <script src="{asset_base}app.js"></script>
</body>
</html>
"""


def _render_demo_page(is_en: bool = False) -> str:
    t = lambda pt, en: en if is_en else pt
    slug = "en/demo" if is_en else "demonstracao"
    prefix = "../../" if is_en else "../"
    asset_base = f"{prefix}assets/"
    suite_href = "../index.html"
    canonical = f"{BASE_URL}/{slug}/"
    nav_links_html = _build_nav_html(slug, is_en, prefix)
    page_cfg_json = json.dumps({"lang": "en" if is_en else "pt", "isEducational": True, "isDemo": True, "assetBase": asset_base})
    ld = {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "name": t("Demonstração Real VERITAXA PRO — Grafo Forense, Excel Aberto e Peça (Caso Fictício)", "VERITAXA PRO Live Sample Output — Interactive Graph, Open Excel & Brief (Fictitious Case)"),
        "url": canonical,
        "description": t(
            "Inspecione um produto real gerado pelo motor determinístico do VERITAXA PRO em 3 casos fictícios fixos: Impugnação Art. 525 CPC, Auditoria Consignado BACEN SGS #25468 e Plano Superendividamento 60m.",
            "Inspect real deliverables generated by VERITAXA PRO's deterministic engine across 3 fixed fictitious cases: Judgment Challenge, Loan & Central Bank Audit, and 60-Month Debt Restructuring.",
        ),
    }
    wa_text = "Hello%2C%20I%20have%20a%20question%20about%20VERITAXA." if is_en else "Ol%C3%A1%2C%20tenho%20uma%20d%C3%BAvida%20sobre%20o%20VERITAXA."
    wa_disp = SUPPORT_WA_DISPLAY_EN if is_en else SUPPORT_WA_DISPLAY_PT

    return f"""<!DOCTYPE html>
<html lang="{'en' if is_en else 'pt-BR'}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="google-site-verification" content="{GSC_TOKEN}">
  <title>{ld['name']}</title>
  <meta name="description" content="{ld['description']}">
  <link rel="canonical" href="{canonical}">
  <meta property="og:title" content="{ld['name']}">
  <meta property="og:description" content="{ld['description']}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="{canonical}">
  <meta property="og:image" content="{OG_IMAGE_URL}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="{OG_IMAGE_URL}">
  <link rel="stylesheet" href="{asset_base}style.css">
  <script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand" href="{suite_href}">
        <div class="brand-mark">V</div>
        <div><span class="brand-name">VERITAXA</span><span class="brand-sub">{t('Suíte Jurídico-Pericial Bancária', 'Forensic Legal-Financial Suite')}</span></div>
      </a>
      <nav class="nav-links" aria-label="{t('Navegação principal', 'Primary navigation')}">
        {nav_links_html}
        <button id="vtxTopLicenseBtn" type="button" class="license-topbar-pill">&#128274; {t('Acesso / Código VTX', 'Unlock / VTX Code')}</button>
      </nav>
    </div>
  </header>

  <section class="hero">
    <div class="hero-inner">
      <div class="hero-badge">{t('Demonstração Real por Módulo • Taxa Simbólica R$ 2,00 • Grátis no Plano BLACK', 'Real Module Demonstrations • R$ 2.00 Symbolic Fee • Free with BLACK Plan')}</div>
      <h1>{t('Inspecione uma Demonstração Real Gerada pelo VERITAXA por R$ 2,00', 'Inspect Real Deliverables Generated by VERITAXA PRO for R$ 2.00')}</h1>
      <p>{t('Apenas o <strong>Plano VERITAXA BLACK</strong> contempla direito de desistência em 7 dias (e já inclui todas as demonstrações). Nos demais planos de consumo imediato não há devolução pós-liberação — por isso oferecemos demonstrações reais de cada módulo pela taxa simbólica administrativa de <strong>R$ 2,00</strong>.', "Only <strong>VERITAXA BLACK</strong> includes a 7-day withdrawal guarantee (plus free access to all demos). All other plans are immediate-consumption digital tools with no post-unlock refund — inspect any module's real output beforehand for a symbolic administrative fee of <strong>R$ 2.00</strong>.")}</p>
    </div>
  </section>

  <main class="container" style="margin-top:24px;">
    <div class="demo-watermark-bar">
      <div><strong>{t('POLÍTICA TRANSPARENTE (DEMOS R$ 2,00 • GRÁTIS NO BLACK):', 'TRANSPARENT DEMO POLICY (R$ 2.00 • FREE WITH BLACK):')}</strong> {t('Cada módulo abaixo é desbloqueado por 24h mediante taxa simbólica de R$ 2,00 (ou automaticamente se você possuir um código ativo VERITAXA BLACK). Todos os planos exigem assinatura eletrônica prévia do Termo de Consentimento.', 'Each module below unlocks for 24h via a R$ 2.00 symbolic admin fee (or automatically with an active VERITAXA BLACK code). All purchases require electronic signature of our Consent Term.')}</div>
      <button type="button" class="btn btn-gold btn-sm js-demo-open-plans" data-plan="black_mensal">{t('Ver Plano BLACK (Demos Grátis + 7d)', 'View BLACK Plan (Free Demos + 7d)')}</button>
    </div>

    <div class="demo-tabs" role="tablist">
      <button type="button" class="demo-tab active" data-demo="demoPanelImp">{t('1. Demo Impugnação Art. 525 (R$ 2)', '1. Challenge Demo (R$ 2)')}</button>
      <button type="button" class="demo-tab" data-demo="demoPanelCon">{t('2. Demo Consignado BACEN (R$ 2)', '2. Loan Audit Demo (R$ 2)')}</button>
      <button type="button" class="demo-tab" data-demo="demoPanelSup">{t('3. Demo Superendividamento 60m (R$ 2)', '3. Debt Plan Demo (R$ 2)')}</button>
    </div>

    <!-- DEMO 1: IMPUGNAÇÃO -->
    <section id="demoPanelImp">
      <div id="demoImpGate"></div>
      <div id="demoImpUnlocked" class="hidden">
      <div class="card">
        <div class="demo-case-strip">
          <span><strong>{t('Caso Fictício #1:', 'Fictitious Case #1:')}</strong> {t('Cumprimento de Sentença Bancária', 'Bank Judgment Enforcement')}</span>
          <span><strong>{t('Principal:', 'Principal:')}</strong> {t('R$ 45.000,00 (60m)', '$45,000.00 (60m)')}</span>
          <span><strong>{t('Sentença:', 'Judgment:')}</strong> {t('1,63% a.m. Gauss + IPCA-E + Mora Citação', '1.63%/mo Simple + IPCA-E + Service Date')}</span>
          <span><strong>{t('Planilha Impugnada:', 'Opposing Claim:')}</strong> {t('2,45% a.m. Price + IGP-M + R$ 2.800 Seguro + R$ 3.450 Súm. 472', '2.45%/mo Compound + IGP-M + $2,800 Fees + $3,450 Stacking')}</span>
        </div>
        <div class="verdict-banner INDICIO_FORTE">
          <div><div id="demoImpVerdictTitle" class="verdict-title">—</div><div id="demoImpVerdictSub" class="verdict-sub">—</div></div>
          <div id="demoImpVerdictRatio" class="verdict-ratio">+0%</div>
        </div>
        <div class="kpi-grid">
          <div class="kpi bad"><div class="kpi-label">{t('Cobrado / Impugnado', 'Claimed Total')}</div><div id="demoImpClaimed" class="kpi-val">—</div></div>
          <div class="kpi good"><div class="kpi-label">{t('Incontroverso (Sentença)', 'Undisputed (Judgment)')}</div><div id="demoImpFair" class="kpi-val">—</div></div>
          <div class="kpi bad accent"><div class="kpi-label">{t('Excesso de Execução', 'Excess Execution')}</div><div id="demoImpExcess" class="kpi-val">—</div></div>
          <div class="kpi"><div class="kpi-label">{t('Divergências', 'Divergences')}</div><div id="demoImpCount" class="kpi-val">0</div></div>
        </div>
        <div id="demoImpGraphBox"></div>
        <h2 class="card-title" style="margin-top:20px;">{t('Matriz de Divergências Auditadas (Coisa Julgada × Cálculo Impugnado)', 'Audited Divergence Matrix (Court Mandate × Opposing Claim)')}</h2>
        <div class="table-wrap"><table><thead><tr><th>{t('Divergência / Base Legal', 'Divergence / Legal Basis')}</th><th>{t('Comando da Sentença', 'Judgment Rule')}</th><th>{t('Prática no Cálculo', 'Claimed Practice')}</th><th>{t('Gravidade', 'Severity')}</th><th>{t('Excesso', 'Excess')}</th></tr></thead><tbody id="demoImpBody"></tbody></table></div>
        <div class="btn-row" style="margin-top:16px;">
          <button id="btnDemoDownloadImpXls" type="button" class="btn btn-gold">&#128196; {t('Baixar Excel Demonstrativo com Fórmulas (.xls)', 'Download Sample Open-Formula Excel (.xls)')}</button>
          <button type="button" class="btn btn-primary js-demo-open-plans" style="width:auto;" data-plan="impugnacao">{t('Auditar Sentença Real do Meu Cliente (Pix 2s)', 'Audit My Client Judgment Now')}</button>
        </div>
      </div>
      <div class="card">
        <h2 class="card-title">{t('Prévia Real da Peça de Impugnação Gerada (Art. 525 CPC — Caso Fictício)', 'Real Sample Challenge Brief Generated (Fictitious Case)')}</h2>
        <textarea id="demoImpDraft" class="petition-textarea" readonly></textarea>
      </div>
      </div>
    </section>

    <!-- DEMO 2: CONTRATO BACEN -->
    <section id="demoPanelCon" class="hidden">
      <div id="demoConGate"></div>
      <div id="demoConUnlocked" class="hidden">
      <div class="card">
        <div class="demo-case-strip">
          <span><strong>{t('Caso Fictício #2:', 'Fictitious Case #2:')}</strong> {t('Consignado INSS (Ref. 2024-06)', 'Payroll Loan (Ref. 2024-06)')}</span>
          <span><strong>{t('Financiado:', 'Principal:')}</strong> {t('R$ 30.000,00 (Seguro Prestamista R$ 1.800,00)', '$30,000.00 (Bundled Insurance $1,800.00)')}</span>
          <span><strong>{t('Parcela:', 'Payment:')}</strong> {t('84× de R$ 895,00 (24 pagas)', '84× of $895.00 (24 paid)')}</span>
          <span><strong>{t('Série BACEN SGS #25468:', 'Central Bank SGS #25468:')}</strong> 1.63% {t('a.m.', '/mo')}</span>
        </div>
        <div id="demoConVerdictBanner" class="verdict-banner INDICIO_FORTE">
          <div><div id="demoConVerdictTitle" class="verdict-title">—</div><div id="demoConVerdictSub" class="verdict-sub">—</div></div>
          <div id="demoConVerdictRatio" class="verdict-ratio">1.00x</div>
        </div>
        <div id="demoConCascade" class="cascade-banner"></div>
        <div class="kpi-grid">
          <div class="kpi bad"><div class="kpi-label">{t('Taxa Efetiva Real', 'True Effective IRR')}</div><div id="demoConKpiReal" class="kpi-val">—</div><div id="demoConKpiRealSub" class="kpi-sub">—</div></div>
          <div class="kpi"><div class="kpi-label">{t('Taxa Média BACEN', 'Central Bank Avg')}</div><div id="demoConKpiBacen" class="kpi-val">—</div><div id="demoConKpiBacenSub" class="kpi-sub">—</div></div>
          <div class="kpi good accent"><div class="kpi-label">{t('Economia Total (Price)', 'Total Savings (Price)')}</div><div id="demoConKpiSavings" class="kpi-val">—</div><div id="demoConKpiSavingsSub" class="kpi-sub">—</div></div>
          <div class="kpi good"><div class="kpi-label">{t('Indébito Pago Simples', 'Paid Overcharge (1x)')}</div><div id="demoConKpiRefund" class="kpi-val">—</div><div id="demoConKpiRefundSub" class="kpi-sub">—</div></div>
        </div>
        <div id="demoConGraphBox"></div>
        <h2 class="card-title" style="margin-top:20px;">{t('Comparativo dos 3 Cenários de Recálculo (Price, SAC &amp; Gauss)', 'Comparison of 3 Recalculation Methods (Price, SAC &amp; Gauss)')}</h2>
        <div class="table-wrap"><table><thead><tr><th>{t('Cenário Metodológico', 'Method')}</th><th>{t('1ª Parcela', '1st Payment')}</th><th>{t('Total Banco', 'Bank Total')}</th><th>{t('Total Recalc.', 'Fair Total')}</th><th>{t('Economia Total', 'Total Savings')}</th><th>{t('Indébito (1x)', 'Refund (1x)')}</th><th>{t('Dobro CDC (2x)', 'Double (2x)')}</th></tr></thead><tbody id="demoConScenariosBody"></tbody></table></div>
        <div class="chart-box"><div class="chart-legend"><span><i class="dot" style="background:#b91c1c"></i>{t('Saldo Banco (Original)', 'Original Bank Balance')}</span><span><i class="dot" style="background:#0f766e"></i>{t('Recálculo BACEN (Price)', 'Central Bank Recalc (Price)')}</span><span><i class="dot" style="background:#c89b3c"></i>{t('Método de Gauss (Simples)', 'Gauss Method (Simple)')}</span></div><div id="demoBalanceChart"></div></div>
        <h3 class="card-title" style="margin-top:18px;">{t('Amostra da Evolução Parcela a Parcela (12 Primeiras de 84 Parcelas)', 'Amortization Schedule Preview (First 12 of 84 Installments)')}</h3>
        <div class="table-wrap"><table><thead><tr><th>#</th><th>{t('Parc. Banco', 'Bank Pmt')}</th><th>{t('Juros Banco', 'Bank Int.')}</th><th>{t('Saldo Banco', 'Bank Bal.')}</th><th>{t('Parc. BACEN', 'Fair Pmt')}</th><th>{t('Juros BACEN', 'Fair Int.')}</th><th>{t('Saldo BACEN', 'Fair Bal.')}</th><th>{t('Dif. Mês', 'Mo. Diff')}</th><th>{t('Dif. Acum.', 'Cum. Diff')}</th></tr></thead><tbody id="demoConScheduleBody"></tbody></table></div>
        <div class="btn-row" style="margin-top:16px;">
          <button id="btnDemoDownloadConXls" type="button" class="btn btn-gold">&#128196; {t('Baixar Excel 3 Abas Demonstrativo (.xls)', 'Download 3-Tab Sample Excel (.xls)')}</button>
          <button type="button" class="btn btn-primary js-demo-open-plans" style="width:auto;" data-plan="pass24h">{t('Auditar Contrato Real Agora (a partir de R$ 29,90)', 'Audit a Real Loan Now (from R$ 29.90)')}</button>
        </div>
      </div>
      <div class="card">
        <h2 class="card-title">{t('Prévia da Minuta Técnica + 8 Quesitos Periciais (Caso Fictício)', 'Sample Technical Brief + 8 Expert Questions (Fictitious Case)')}</h2>
        <textarea id="demoConPetition" class="petition-textarea" readonly></textarea>
      </div>
      </div>
    </section>

    <!-- DEMO 3: SUPERENDIVIDAMENTO -->
    <section id="demoPanelSup" class="hidden">
      <div id="demoSupGate"></div>
      <div id="demoSupUnlocked" class="hidden">
      <div class="card">
        <div class="demo-case-strip">
          <span><strong>{t('Caso Fictício #3:', 'Fictitious Case #3:')}</strong> {t('Plano em Bloco Art. 104-A CDC', '60-Month Restructuring Plan')}</span>
          <span><strong>{t('Renda Líquida:', 'Net Income:')}</strong> {t('R$ 4.800,00', '$4,800.00')}</span>
          <span><strong>{t('Mínimo Existencial:', 'Living Minimum:')}</strong> {t('R$ 3.200,00', '$3,200.00')}</span>
          <span><strong>{t('Passivo:', 'Total Debt:')}</strong> {t('R$ 62.500,00 (4 credores • 60m • carência 3m)', '$62,500.00 (4 creditors • 60m • 3m grace)')}</span>
        </div>
        <div class="verdict-banner INDICIO_FORTE">
          <div><div id="demoSupBannerTitle" class="verdict-title">—</div><div id="demoSupBannerSub" class="verdict-sub">—</div></div>
          <div id="demoSupBannerRatio" class="verdict-ratio">0%</div>
        </div>
        <div class="kpi-grid">
          <div class="kpi bad"><div class="kpi-label">{t('Passivo Consolidado', 'Consolidated Debt')}</div><div id="demoSupTotal" class="kpi-val">—</div></div>
          <div class="kpi good accent"><div class="kpi-label">{t('Nova Parcela do Plano', 'New Plan Payment')}</div><div id="demoSupNewPmt" class="kpi-val">—</div></div>
          <div class="kpi good"><div class="kpi-label">{t('Alívio Mensal Imediato', 'Monthly Relief')}</div><div id="demoSupRelief" class="kpi-val">—</div></div>
          <div class="kpi"><div class="kpi-label">{t('Renda Preservada', 'Income Preserved')}</div><div id="demoSupPreserved" class="kpi-val">—</div></div>
        </div>
        <div id="demoSupGraphBox"></div>
        <h2 class="card-title" style="margin-top:20px;">{t('Rateio Proporcional por Credor (Pari Passu — 60 Meses)', 'Pro-Rata Creditor Allocation (Pari Passu — 60 Months)')}</h2>
        <div class="table-wrap"><table><thead><tr><th>{t('Credor', 'Creditor')}</th><th>{t('Saldo', 'Balance')}</th><th>{t('Parcela Atual', 'Current Pmt')}</th><th>{t('Rateio %', 'Share %')}</th><th>{t('Nova Parcela', 'New Pmt')}</th><th>{t('Total Plano', 'Plan Total')}</th><th>{t('Alívio/Mês', 'Relief/Mo')}</th></tr></thead><tbody id="demoSupAllocBody"></tbody></table></div>
        <div class="btn-row" style="margin-top:16px;">
          <button id="btnDemoDownloadSupXls" type="button" class="btn btn-gold">&#128196; {t('Baixar Planilha Excel do Plano Demonstrativo (.xls)', 'Download Sample Plan Excel (.xls)')}</button>
          <button type="button" class="btn btn-primary js-demo-open-plans" style="width:auto;" data-plan="pro_lote">{t('Montar Plano Real para Meu Cliente (Pix 2s)', 'Build Real Client Plan Now')}</button>
        </div>
      </div>
      </div>
    </section>

    <section class="edu-cta-banner" style="margin-top:34px;">
      <h2>{t('Prefere Acesso Total com Garantia de 7 Dias e Todas as Demos Inclusas?', 'Prefer Full Access with a 7-Day Guarantee and All Demos Included?')}</h2>
      <p>{t('O Plano <strong>VERITAXA BLACK</strong> libera todos os módulos e demonstrações sem custo extra, garante 7 dias de arrependimento (art. 49 CDC) e dá direito exclusivo ao Laudo Técnico Assinado pelo Perito por R$ 274 na promoção.', '<strong>VERITAXA BLACK</strong> unlocks every module and demo at no extra fee, includes a 7-day withdrawal guarantee, and unlocks exclusive access to the Signed Forensic Expert Report at R$ 274 launch promo.')}</p>
      <div class="btn-row" style="justify-content:center;">
        <button id="btnEduOpenPlans" type="button" class="btn btn-gold">{t('Ver Planos &amp; Assinar Termo Agora', 'View Plans &amp; Unlock Access Now')}</button>
        <a href="{suite_href}" class="btn btn-outline" style="background:rgba(255,255,255,0.08);color:#fff;border-color:rgba(255,255,255,0.28);text-decoration:none;">{t('Abrir Suíte de Ferramentas', 'Open the Forensic Suite')}</a>
      </div>
      <div class="edu-support-note">{t('Dúvidas?', 'Questions?')} <a href="mailto:{SUPPORT_EMAIL}">{SUPPORT_EMAIL}</a> &bull; <a href="https://wa.me/{SUPPORT_WA_DIGITS}?text={wa_text}" target="_blank" rel="noopener noreferrer">WhatsApp: {wa_disp}</a></div>
    </section>
  </main>

{_render_expert_services_section(is_en)}

{_render_footer(is_en, prefix)}

  <script>window.VERITAXA_PAGE = {page_cfg_json};</script>
  <script src="{asset_base}math_engine.js"></script>
  <script src="{asset_base}impugnacao_engine.js"></script>
  <script src="{asset_base}graph_engine.js"></script>
  <script src="{asset_base}app.js"></script>
  <script src="{asset_base}demo_page.js"></script>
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

    for is_en_edu, rel in ((False, "como-funciona"), (True, "en/how-it-works")):
        edu_dir = web_dir / rel
        edu_dir.mkdir(parents=True, exist_ok=True)
        edu_file = edu_dir / "index.html"
        edu_file.write_text(_render_educational_page(is_en=is_en_edu), encoding="utf-8")
        urls.append(f"{BASE_URL}/{rel}/")
        logger.info("Generated Educational page: %s", edu_file)

    for is_en_demo, rel in ((False, "demonstracao"), (True, "en/demo")):
        demo_dir = web_dir / rel
        demo_dir.mkdir(parents=True, exist_ok=True)
        demo_file = demo_dir / "index.html"
        demo_file.write_text(_render_demo_page(is_en=is_en_demo), encoding="utf-8")
        urls.append(f"{BASE_URL}/{rel}/")
        logger.info("Generated Live Demo Showcase page: %s", demo_file)

    # Hub de Guias Técnicos & Tabelas Históricas Oficiais BACEN (7 páginas SEO)
    guias_dir = web_dir / "guias"
    guias_dir.mkdir(parents=True, exist_ok=True)
    hub_nav = _build_nav_html("guias", False, "../")
    hub_footer = _render_footer(False, "../")
    (guias_dir / "index.html").write_text(
        render_guides_hub(BASE_URL, GSC_TOKEN, hub_nav, hub_footer), encoding="utf-8"
    )
    urls.append(f"{BASE_URL}/guias/")
    logger.info("Generated Guides Hub: %s", guias_dir / "index.html")

    for guide in GUIDES:
        g_dir = guias_dir / guide.slug
        g_dir.mkdir(parents=True, exist_ok=True)
        g_nav = _build_nav_html(f"guias/{guide.slug}", False, "../../")
        g_footer = _render_footer(False, "../../")
        (g_dir / "index.html").write_text(
            render_single_guide(guide, root_dir, BASE_URL, GSC_TOKEN, g_nav, g_footer),
            encoding="utf-8",
        )
        urls.append(f"{BASE_URL}/guias/{guide.slug}/")
        logger.info("Generated Guide page: %s", g_dir / "index.html")

    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    url_entries = "\n".join(
        f"  <url><loc>{u}</loc><lastmod>{today}</lastmod><changefreq>weekly</changefreq><priority>{'1.0' if u == BASE_URL + '/' else '0.95' if ('como-funciona' in u or 'how-it-works' in u) else '0.90' if ('impugnacao' in u or 'lote' in u or '/guias/' in u) else '0.85'}</priority></url>"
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
    (web_dir / "_redirects").write_text(f"/assets/og-veritaxa.png {OG_IMAGE_URL} 302\n", encoding="utf-8")


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s | %(levelname)s | %(message)s")
    build_all(Path(__file__).resolve().parent.parent, refresh_bacen=True)
