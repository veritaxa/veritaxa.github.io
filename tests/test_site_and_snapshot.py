"""Validação do site estático SEO v3.0 (10 páginas BR + EN), sitemap, robots, módulos v3.0 e snapshot BACEN."""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WEB = ROOT / "web"


def test_bacen_snapshot_integrity() -> None:
    snap_path = WEB / "assets" / "bacen_snapshot.json"
    assert snap_path.exists(), "Execute engine/build_site.py antes dos testes de site."
    data = json.loads(snap_path.read_text(encoding="utf-8"))
    series = data.get("series") or {}
    assert len(series) == 15
    for key in ("consignado_inss", "veiculos_pf", "capital_giro_acima_365", "imobiliario_sfh", "cartao_rotativo_pf"):
        assert key in series
        assert len(series[key]["values"]) >= 60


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
        assert "Lote B2B" not in html
        if page.parent.name == "en":
            assert "how-it-works/" in html
            assert "Law Firm Batch" in html
            assert "1. Calculation Challenge (AI)" in html
            assert "Official Data Source:" in html
            for forbidden_pt in (
                "Impugnação de Cálculos",
                "Sentença × Laudo",
                "Auditar Excesso de Execução",
                "Fonte Oficial de Dados:",
                "Dados do Contrato Bancário",
                "Orçamento Familiar",
                "Acesso / Código VTX",
            ):
                assert forbidden_pt not in html, f"Untranslated PT string found in /en/: {forbidden_pt}"
        else:
            assert "como-funciona/" in html
            assert "Lote para Escritórios" in html
            assert "Como Funciona" in html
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
    assert "impPrincipal" not in edu_pt_html

    edu_en = WEB / "en" / "how-it-works" / "index.html"
    assert edu_en.exists(), "Missing /en/how-it-works/index.html"
    edu_en_html = edu_en.read_text(encoding="utf-8")
    assert "What VERITAXA Is and Why It Exists" in edu_en_html
    assert "Law Firm Batch" in edu_en_html
    assert "../../como-funciona/" in edu_en_html
    assert '"lang": "en"' in edu_en_html
    assert '"isEducational": true' in edu_en_html
    for forbidden_pt in ("Razão de Existir", "O que é o VERITAXA", "Fonte Oficial de Dados:", "Acesso / Código VTX", "Como Funciona"):
        assert forbidden_pt not in edu_en_html, f"Untranslated PT string found in /en/how-it-works/: {forbidden_pt}"

    sitemap = (WEB / "sitemap.xml").read_text(encoding="utf-8")
    assert sitemap.count("<url>") == 12
    assert "https://veritaxa.pages.dev/como-funciona/" in sitemap
    assert "https://veritaxa.pages.dev/en/how-it-works/" in sitemap
    robots = (WEB / "robots.txt").read_text(encoding="utf-8")
    assert "Sitemap:" in robots
