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
        assert "math_engine.js" in html
        assert "bacen_client.js" in html
        assert "ccb_parser.js" in html
        assert "impugnacao_engine.js" in html
        assert "batch_engine.js" in html
        assert "graph_engine.js" in html
        assert "impVault" in html
        assert "batchVault" in html
        assert "contractGraphBox" in html

    sitemap = (WEB / "sitemap.xml").read_text(encoding="utf-8")
    assert sitemap.count("<url>") == 10
    robots = (WEB / "robots.txt").read_text(encoding="utf-8")
    assert "Sitemap:" in robots
