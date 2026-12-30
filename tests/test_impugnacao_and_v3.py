"""Testes unitários do motor de Impugnação Automática de Cálculos & Excesso de Execução (v3.0)."""
from __future__ import annotations

from engine.impugnacao import ImpugnacaoInput, run_impugnacao_audit


def test_impugnacao_detects_all_major_divergences() -> None:
    inp = ImpugnacaoInput(
        process_ref="0814229-74.2025.8.07.0001",
        principal_base=45000.0,
        months_period=60,
        sentence_rate_monthly_pct=1.63,
        claimed_rate_monthly_pct=2.45,
        sentence_capitalization="simples",
        claimed_capitalization="composta",
        sentence_index="IPCA-E",
        claimed_index="IGP-M",
        sentence_mora_start="citacao",
        claimed_mora_start="contrato",
        index_divergence_pct=6.2,
        undue_fees_kept=2800.0,
        illegal_cumulation_amount=3450.0,
        claimed_total_explicit=104850.0,
    )
    rep = run_impugnacao_audit(inp)
    assert rep.has_excess is True
    assert rep.fair_value_due < rep.claimed_value_total
    assert rep.excess_execution_amount == round(rep.claimed_value_total - rep.fair_value_due, 2)
    assert rep.excess_execution_pct > 25.0

    codes = {d.code for d in rep.divergences}
    assert "ANATOCISMO_NAO_AUTORIZADO" in codes
    assert "TAXA_ACIMA_SENTENCA" in codes
    assert "TARIFAS_EXPURGADAS_MANTIDAS" in codes
    assert "CUMULACAO_SUMULA_472" in codes
    assert "INDICE_CORRECAO_DIVERGENTE" in codes


def test_impugnacao_conforming_calculation_has_no_excess() -> None:
    inp = ImpugnacaoInput(
        principal_base=20000.0,
        months_period=24,
        sentence_rate_monthly_pct=1.50,
        claimed_rate_monthly_pct=1.50,
        sentence_capitalization="composta",
        claimed_capitalization="composta",
        sentence_index="IPCA-E",
        claimed_index="IPCA-E",
        sentence_mora_start="citacao",
        claimed_mora_start="citacao",
    )
    rep = run_impugnacao_audit(inp)
    assert rep.has_excess is False
    assert rep.excess_execution_amount == 0.0
    assert len(rep.divergences) == 0
