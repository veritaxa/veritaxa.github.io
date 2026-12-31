"""Validação do site estático SEO v3.3 (19 páginas: 10 suíte + 2 educacionais + 7 guias/tabelas BACEN), suporte, og:image, sitemap e snapshot BACEN."""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WEB = ROOT / "web"

EXPECTED_GUIDES = [
    "tabela-taxa-media-bacen-consignado-inss-25468",
    "impugnacao-excesso-execucao-art-525-cpc",
    "efeito-cascata-seguro-prestamista-tema-972-stj",
    "revisao-rmc-rcc-cartao-consignado-calculo",
    "plano-superendividamento-60-meses-art-104a-cdc",
    "tabela-taxa-media-bacen-veiculos-cdc-25471-capital-giro",
]


def test_bacen_snapshot_integrity() -> None:
    snap_path = WEB / "assets" / "bacen_snapshot.json"
    assert snap_path.exists(), "Execute engine/build_site.py antes dos testes de site."
    data = json.loads(snap_path.read_text(encoding="utf-8"))
    series = data.get("series") or {}
    assert len(series) == 15
    for key in ("consignado_inss", "veiculos_pf", "capital_giro_acima_365", "imobiliario_sfh", "cartao_rotativo_pf"):
        assert key in series
        assert len(series[key]["values"]) >= 60


def test_social_og_image_exists() -> None:
    og_img = WEB / "assets" / "og-veritaxa.png"
    assert og_img.exists(), "Missing og-veritaxa.png social cover"
    assert og_img.stat().st_size > 20000


def test_seo_pages_and_structured_data() -> None:
    expected_pages = [
        WEB / "index.html",
        WEB / "impugnacao-de-calculos" / "index.html",
        WEB / "revisao-em-lote" / "index.html",
        WEB / "consignado" / "index.html",
        WEB / "rmc-rcc" / "index.html",
        WEB / "superendividamento" / "index.html",
        WEB / "veiculos-cdc" / "index.html",
        WEB / "capital-de-giro" / "index.html",
        WEB / "imobiliario" / "index.html",
        WEB / "en" / "index.html",
    ]
    for page in expected_pages:
        assert page.exists(), f"Missing SEO page: {page}"
        html = page.read_text(encoding="utf-8")
        assert '"@type": "SoftwareApplication"' in html
        assert '"@type": "FAQPage"' in html
        assert 'rel="canonical"' in html
        assert 'property="og:image"' in html
        assert "og-veritaxa.png" in html
        assert 'name="twitter:card"' in html
        assert "peritojudicialfinanceiro@gmail.com" in html
        assert "https://wa.me/5561983555185" in html
        assert "Lote B2B" not in html
        if page.parent.name == "en":
            assert "how-it-works/" in html
            assert "Law Firm Batch" in html
            assert "1. Calculation Challenge (AI)" in html
            assert "Official Data Source:" in html
            assert "Support & Inquiries:" in html
            assert "+55 (61) 98355-5185" in html
            for forbidden_pt in (
                "Impugnação de Cálculos",
                "Sentença × Laudo",
                "Auditar Excesso de Execução",
                "Fonte Oficial de Dados:",
                "Dúvidas e Suporte:",
                "Guias Técnicos",
                "Dados do Contrato Bancário",
                "Orçamento Familiar",
                "Acesso / Código VTX",
            ):
                assert forbidden_pt not in html, f"Untranslated PT string found in /en/: {forbidden_pt}"
        else:
            assert "como-funciona/" in html
            assert "guias/" in html
            assert "Lote para Escritórios" in html
            assert "Como Funciona" in html
            assert "Dúvidas e Suporte:" in html
            assert "(61) 98355-5185" in html
        assert "math_engine.js" in html
        assert "bacen_client.js" in html
        assert "ccb_parser.js" in html
        assert "impugnacao_engine.js" in html
        assert "batch_engine.js" in html
        assert "graph_engine.js" in html
        assert "impVault" in html
        assert "batchVault" in html
        assert "contractGraphBox" in html

    edu_pt = WEB / "como-funciona" / "index.html"
    assert edu_pt.exists(), "Missing /como-funciona/index.html"
    edu_pt_html = edu_pt.read_text(encoding="utf-8")
    assert "Lote B2B" not in edu_pt_html
    assert "Lote para Escritórios" in edu_pt_html
    assert "en/how-it-works/" in edu_pt_html
    assert "eduEcosystemGraph" in edu_pt_html
    assert "eduAnatomyExplorer" in edu_pt_html
    assert '"isEducational": true' in edu_pt_html
    assert "peritojudicialfinanceiro@gmail.com" in edu_pt_html
    assert "https://wa.me/5561983555185" in edu_pt_html
    assert "og-veritaxa.png" in edu_pt_html
    assert "impPrincipal" not in edu_pt_html

    edu_en = WEB / "en" / "how-it-works" / "index.html"
    assert edu_en.exists(), "Missing /en/how-it-works/index.html"
    edu_en_html = edu_en.read_text(encoding="utf-8")
    assert "What VERITAXA Is and Why It Exists" in edu_en_html
    assert "Law Firm Batch" in edu_en_html
    assert "../../como-funciona/" in edu_en_html
    assert '"lang": "en"' in edu_en_html
    assert '"isEducational": true' in edu_en_html
    assert "peritojudicialfinanceiro@gmail.com" in edu_en_html
    assert "https://wa.me/5561983555185" in edu_en_html
    assert "Support & Inquiries:" in edu_en_html
    assert "og-veritaxa.png" in edu_en_html
    for forbidden_pt in (
        "Razão de Existir",
        "O que é o VERITAXA",
        "Fonte Oficial de Dados:",
        "Dúvidas e Suporte:",
        "Guias Técnicos",
        "Acesso / Código VTX",
        "Como Funciona",
    ):
        assert forbidden_pt not in edu_en_html, f"Untranslated PT string found in /en/how-it-works/: {forbidden_pt}"


def test_seo_guides_hub_and_bacen_tables() -> None:
    hub = WEB / "guias" / "index.html"
    assert hub.exists(), "Missing /guias/index.html"
    hub_html = hub.read_text(encoding="utf-8")
    assert '"@type": "CollectionPage"' in hub_html
    assert "peritojudicialfinanceiro@gmail.com" in hub_html
    assert "https://wa.me/5561983555185" in hub_html
    assert "og-veritaxa.png" in hub_html

    for slug in EXPECTED_GUIDES:
        assert f"{slug}/" in hub_html
        g_file = WEB / "guias" / slug / "index.html"
        assert g_file.exists(), f"Missing guide page: {g_file}"
        g_html = g_file.read_text(encoding="utf-8")
        assert '"@type": "Article"' in g_html
        assert '"@type": "BreadcrumbList"' in g_html
        assert '"@type": "FAQPage"' in g_html
        assert 'property="og:image"' in g_html
        assert "peritojudicialfinanceiro@gmail.com" in g_html
        assert "https://wa.me/5561983555185" in g_html
        assert "btnEduOpenPlans" in g_html

    # Historical official BACEN tables rendered dynamically from snapshot
    inss_guide = (WEB / "guias" / "tabela-taxa-media-bacen-consignado-inss-25468" / "index.html").read_text(encoding="utf-8")
    assert "SGS #25468" in inss_guide
    assert "SGS #25467" in inss_guide
    assert "SGS #25466" in inss_guide
    assert "<strong>2025</strong>" in inss_guide or "<strong>2026</strong>" in inss_guide

    veic_guide = (WEB / "guias" / "tabela-taxa-media-bacen-veiculos-cdc-25471-capital-giro" / "index.html").read_text(encoding="utf-8")
    assert "SGS #25471" in veic_guide
    assert "SGS #25442" in veic_guide
    assert "SGS #25498" in veic_guide
    assert "<strong>2025</strong>" in veic_guide or "<strong>2026</strong>" in veic_guide

    sitemap = (WEB / "sitemap.xml").read_text(encoding="utf-8")
    assert sitemap.count("<url>") == 21
    assert "https://veritaxa.pages.dev/como-funciona/" in sitemap
    assert "https://veritaxa.pages.dev/en/how-it-works/" in sitemap
    assert "https://veritaxa.pages.dev/demonstracao/" in sitemap
    assert "https://veritaxa.pages.dev/en/demo/" in sitemap
    assert "https://veritaxa.pages.dev/guias/" in sitemap
    for slug in EXPECTED_GUIDES:
        assert f"https://veritaxa.pages.dev/guias/{slug}/" in sitemap
    robots = (WEB / "robots.txt").read_text(encoding="utf-8")
    assert "Sitemap:" in robots


def test_live_demo_showcase_pages() -> None:
    demo_pt = WEB / "demonstracao" / "index.html"
    assert demo_pt.exists(), "Missing /demonstracao/index.html"
    pt_html = demo_pt.read_text(encoding="utf-8")
    assert "demo_page.js" in pt_html
    assert "demoImpGate" in pt_html
    assert "demoConGate" in pt_html
    assert "demoSupGate" in pt_html
    assert "demoImpUnlocked" in pt_html
    assert "demoImpGraphBox" in pt_html
    assert "demoConGraphBox" in pt_html
    assert "demoSupGraphBox" in pt_html
    assert "btnDemoDownloadImpXls" in pt_html
    assert "btnDemoDownloadConXls" in pt_html
    assert "R$ 2,00" in pt_html
    assert "R$ 274,00" in pt_html
    assert "R$ 574,00" in pt_html
    assert "VHTE" in pt_html
    assert "COFECON" in pt_html
    assert 'data-plan="laudo_perito_black"' in pt_html
    assert "peritojudicialfinanceiro@gmail.com" in pt_html
    assert "https://wa.me/5561983555185" in pt_html
    assert "en/demo/" in pt_html

    demo_en = WEB / "en" / "demo" / "index.html"
    assert demo_en.exists(), "Missing /en/demo/index.html"
    en_html = demo_en.read_text(encoding="utf-8")
    assert "demo_page.js" in en_html
    assert "demoImpGate" in en_html
    assert "demoConGate" in en_html
    assert "demoSupGate" in en_html
    assert "R$ 2.00" in en_html
    assert "R$ 274.00" in en_html
    assert "R$ 574.00" in en_html
    assert "VHTE" in en_html
    assert "COFECON" in en_html
    assert '"lang": "en"' in en_html
    assert "../../demonstracao/" in en_html
    assert "Support & Inquiries:" in en_html
    assert "peritojudicialfinanceiro@gmail.com" in en_html
    for forbidden_pt in (
        "Dúvidas e Suporte:",
        "Fonte Oficial de Dados:",
        "Caso Fictício #1:",
        "Acesso / Código VTX",
        "Inspecione uma Demonstração Real",
        "Contratação Direta do Profissional",
        "Laudo Técnico do Caso Concreto",
    ):
        assert forbidden_pt not in en_html, f"Untranslated PT string found in /en/demo/: {forbidden_pt}"

    app_js = (WEB / "assets" / "app.js").read_text(encoding="utf-8")
    assert "vtx-vault-demo-link" in app_js
    assert "VTX-TERMO-2026-V1" in app_js
    assert "laudo_perito_black" in app_js
    assert "demo_impugnacao" in app_js
    assert "demo_contrato" in app_js
    assert "demo_super" in app_js
    assert "vtxSignerName" in app_js
    assert "vtxSignerDoc" in app_js
    assert "vtxConsentCheck" in app_js
    assert "VeritaxaBilling" in app_js
    assert "demonstracao/" in app_js
    assert "en/demo/" in app_js

    worker_js = (ROOT / "worker" / "veritaxa-api.js").read_text(encoding="utf-8")
    assert "VTX-TERMO-2026-V1" in worker_js
    assert "CONSENT_REQUIRED" in worker_js
    assert "BLACK_SUBSCRIPTION_REQUIRED" in worker_js
    assert "laudo_perito_black" in worker_js
    assert "demo_impugnacao" in worker_js
    assert "574.00" in worker_js
    assert "274.00" in worker_js
