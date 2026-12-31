"""Testes unitários rigorosos do motor matemático-pericial do VERITAXA."""
from __future__ import annotations

from pathlib import Path

from openpyxl import load_workbook

from engine.excel_report import export_audit_to_excel
from engine.finance import (
    ContractInput,
    benford_first_digit_audit,
    build_gauss_schedule,
    build_price_schedule,
    build_sac_schedule,
    calculate_fees_cascade_impact,
    pmt_price,
    run_contract_audit,
    simulate_overindebtedness_plan,
    simulate_rmc_rcc_conversion,
    solve_implied_monthly_rate,
)


def test_irr_roundtrip_price_accuracy() -> None:
    principal = 30000.0
    rate = 0.0245  # 2.45% a.m.
    n = 60
    pmt = pmt_price(principal, rate, n)
    solved = solve_implied_monthly_rate(principal, pmt, n)
    assert abs(solved - rate) < 1e-8


def test_price_sac_gauss_amortization_invariants() -> None:
    p, r, n = 50000.0, 0.02, 48
    price = build_price_schedule(p, r, n)
    sac = build_sac_schedule(p, r, n)
    gauss = build_gauss_schedule(p, r, n)

    for sched in (price, sac, gauss):
        assert len(sched) == n
        assert abs(sum(row[2] for row in sched) - p) < 0.05
        assert abs(sched[-1][3]) < 1e-6

    # Gauss (juros simples) deve gerar menos juros totais que Price (compostos) na mesma taxa
    total_price = sum(row[0] for row in price)
    total_gauss = sum(row[0] for row in gauss)
    assert total_gauss < total_price


def test_contract_audit_detects_abusiveness_and_hidden_fees() -> None:
    # Contrato com taxa real ~2,95% a.m. vs BACEN 1,80% a.m. (>= 1.5x -> INDICIO_FORTE)
    inp = ContractInput(
        contract_label="Consignado Teste",
        modality_key="consignado_inss",
        contract_date="2024-06",
        principal_contracted=30000.0,
        embedded_fees=2000.0,
        installment_value=895.0,
        total_installments=84,
        paid_installments=24,
        contract_rate_monthly_pct=2.10,
        bacen_rate_monthly_pct=1.80,
    )
    rep = run_contract_audit(inp)
    assert rep.net_principal_released == 28000.0
    assert rep.implied_monthly_rate_on_net_pct > rep.implied_monthly_rate_on_contracted_pct
    assert rep.bacen_ratio >= 1.50
    assert rep.abusiveness_tier == "INDICIO_FORTE"
    assert rep.scenario_bacen_price.total_savings > 15000.0
    assert rep.scenario_bacen_price.overcharge_paid_double == round(rep.scenario_bacen_price.overcharge_paid_simple * 2.0, 2)
    assert rep.scenario_gauss_bacen.total_savings > rep.scenario_bacen_price.total_savings


def test_rmc_rcc_conversion() -> None:
    res = simulate_rmc_rcc_conversion(
        amount_withdrawn=4500.0,
        monthly_rmc_deduction=180.0,
        months_already_deducted=48,
        bacen_consignado_monthly_pct=1.80,
        target_term_months=84,
    )
    assert res["total_deducted_so_far"] == 8640.0
    assert res["fair_consignado_monthly_pmt"] < 120.0
    assert res["excess_paid_simple"] > 3000.0
    assert res["excess_paid_double"] == round(res["excess_paid_simple"] * 2.0, 2)


def test_benford_audit() -> None:
    # Amostra claramente artificial (todos começando com dígito 9) -> NAO_CONFORME_ALERTA_FORENSE
    fake = [910.0 + i for i in range(40)]
    res = benford_first_digit_audit(fake)
    assert res["n"] == 40
    assert res["conformity"] == "NAO_CONFORME_ALERTA_FORENSE"
    assert res["mad"] > 0.05


def test_excel_export_contains_open_formulas(tmp_path: Path) -> None:
    inp = ContractInput(
        principal_contracted=20000.0,
        embedded_fees=1000.0,
        installment_value=680.0,
        total_installments=48,
        paid_installments=12,
        bacen_rate_monthly_pct=1.80,
    )
    rep = run_contract_audit(inp)
    xlsx_path = export_audit_to_excel(inp, rep, tmp_path / "laudo_teste.xlsx")
    assert xlsx_path.exists()

    wb = load_workbook(xlsx_path, data_only=False)
    assert wb.sheetnames == ["Resumo Pericial", "Evolucao BACEN (Price)", "Evolucao Gauss (MAJS)"]
    ws_resumo = wb["Resumo Pericial"]
    assert ws_resumo["B7"].value == "=B5-B6"
    assert ws_resumo["B12"].value == "=(1+B11)^12-1"
    assert ws_resumo["B14"].value == "=(1+B13)^12-1"
    assert ws_resumo["B15"].value == '=IF(B13>0,B11/B13,1)'
    assert str(ws_resumo["E20"].value).startswith("=")
    ws_price = wb["Evolucao BACEN (Price)"]
    assert ws_price["J4"].value == "=B4-F4"
    assert str(ws_price["B52"].value).startswith("=SUM(")


def test_fees_cascade_impact() -> None:
    res = calculate_fees_cascade_impact(1800.0, 2.65, 84)
    assert res["embedded_fees"] == 1800.0
    assert res["total_cascade_cost"] > 4000.0
    assert res["interest_on_fees"] == round(res["total_cascade_cost"] - 1800.0, 2)
    assert res["multiplier"] > 2.2


def test_overindebtedness_plan_lei_14181() -> None:
    debts = [
        {"creditor": "Banco A", "modality": "Consignado", "balance": 30000, "current_payment": 1200},
        {"creditor": "Banco B", "modality": "Pessoal", "balance": 20000, "current_payment": 1100},
        {"creditor": "Cartão C", "modality": "Rotativo", "balance": 10000, "current_payment": 800},
    ]
    plan = simulate_overindebtedness_plan(
        net_monthly_income=4500.0,
        essential_expenses=3150.0,
        debts=debts,
        plan_months=60,
        grace_months=3,
        max_commitment_pct=30.0,
    )
    assert plan["is_overindebted"] is True
    assert plan["total_debt"] == 60000.0
    assert plan["proposed_monthly_total"] == 1000.0  # min(1350 capacity, 60000/60=1000)
    assert plan["preserved_income"] == 3500.0
    assert abs(sum(a["share_pct"] for a in plan["allocations"]) - 100.0) < 0.05
    assert plan["allocations"][0]["share_pct"] == 50.0
    assert plan["allocations"][0]["proposed_monthly_payment"] == 500.0
