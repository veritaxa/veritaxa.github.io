"""Gerador de Planilha Excel Pericial (.xlsx) com FÓRMULAS NATIVAS ABERTAS e auditáveis."""
from __future__ import annotations

from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

from engine.finance import AuditReport, ContractInput

NAVY = "0F2537"
SLATE = "1E3A5F"
GOLD_LIGHT = "FDF6E3"
GREEN_BG = "E8F5E9"
RED_BG = "FFEBEE"
GRAY_BG = "F4F6F9"
BORDER_COLOR = "D0D7DE"


def export_audit_to_excel(inp: ContractInput, report: AuditReport, output_path: Path) -> Path:
    """Cria planilha .xlsx auditável com 3 abas: Resumo Executivo, Evolução BACEN (Price) e Evolução Gauss (MAJS)."""
    wb = Workbook()
    thin = Side(style="thin", color=BORDER_COLOR)
    border = Border(left=thin, right=thin, top=thin, bottom=thin)

    title_font = Font(name="Calibri", size=14, bold=True, color="FFFFFF")
    header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    bold_font = Font(name="Calibri", size=11, bold=True, color=NAVY)
    norm_font = Font(name="Calibri", size=10, color="1F2937")

    navy_fill = PatternFill("solid", fgColor=NAVY)
    slate_fill = PatternFill("solid", fgColor=SLATE)
    zebra_fill = PatternFill("solid", fgColor=GRAY_BG)
    highlight_fill = PatternFill("solid", fgColor=GREEN_BG if report.abusiveness_tier == "CONFORME" else RED_BG)

    # ==================== ABA 1: RESUMO PERICIAL ====================
    ws = wb.active
    ws.title = "Resumo Pericial"
    ws.views.sheetView[0].showGridLines = True

    ws.merge_cells("A1:D1")
    ws["A1"] = f"VERITAXA — MEMÓRIA DE CÁLCULO PERICIAL BANCÁRIA | {report.contract_label}"
    ws["A1"].font = title_font
    ws["A1"].fill = navy_fill
    ws["A1"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[1].height = 30

    params = [
        ("Modalidade / Série BACEN", report.modality_key, "", "@"),
        ("Data-Base da Contratação", report.contract_date, "", "@"),
        ("Valor Financiado em Contrato (R$)", inp.principal_contracted, "", "#,##0.00"),
        ("Tarifas/Seguros Embutidos Expurgados (R$)", inp.embedded_fees, "", "#,##0.00"),
        ("Valor Líquido Liberado (R$)", None, "=B5-B6", "#,##0.00"),
        ("Parcela Cobrada pelo Banco (R$)", inp.installment_value, "", "#,##0.00"),
        ("Prazo Total (meses)", inp.total_installments, "", "0"),
        ("Parcelas Já Pagas", inp.paid_installments, "", "0"),
        ("Taxa Efetiva Real Praticada (% a.m.)", report.implied_monthly_rate_on_net_pct / 100.0, "", "0.00%"),
        ("Taxa Efetiva Real Praticada (% a.a.)", None, "=(1+B11)^12-1", "0.00%"),
        ("Taxa Média Oficial BACEN na Data (% a.m.)", report.bacen_monthly_pct / 100.0, "", "0.00%"),
        ("Taxa Média Oficial BACEN na Data (% a.a.)", None, "=(1+B13)^12-1", "0.00%"),
        ("Relação Taxa Praticada / Média BACEN", None, "=IF(B13>0,B11/B13,1)", "0.00\"x\""),
        ("Diagnóstico Técnico Preliminar", report.abusiveness_label, "", "@"),
    ]

    ws["A2"] = "Parâmetro / Indicador"
    ws["B2"] = "Valor Auditado"
    for col in ("A", "B"):
        ws[f"{col}2"].font = header_font
        ws[f"{col}2"].fill = slate_fill
        ws[f"{col}2"].border = border

    for idx, (label, val, formula, num_fmt) in enumerate(params, start=3):
        ws[f"A{idx}"] = label
        ws[f"A{idx}"].font = bold_font if idx in (7, 10, 12, 14, 16) else norm_font
        ws[f"A{idx}"].border = border
        cell = ws[f"B{idx}"]
        cell.value = formula if formula else val
        cell.number_format = num_fmt
        cell.font = bold_font if idx in (7, 10, 12, 14, 16) else norm_font
        cell.border = border
        if idx == 16:
            cell.fill = highlight_fill
        elif idx % 2 == 0:
            ws[f"A{idx}"].fill = zebra_fill
            cell.fill = zebra_fill

    # Tabela Comparativa de Cenários (Fórmulas ligadas às abas!)
    start_row = 19
    headers_comp = [
        "Cenário de Recálculo",
        "1ª Parcela Recalc. (R$)",
        "Total Original (R$)",
        "Total Recalculado (R$)",
        "Economia Total (R$)",
        "Indébito Pago Simples (R$)",
        "Indébito em Dobro CDC (R$)",
    ]
    for c_idx, h in enumerate(headers_comp, start=1):
        cell = ws.cell(row=start_row, column=c_idx, value=h)
        cell.font = header_font
        cell.fill = slate_fill
        cell.border = border
        cell.alignment = Alignment(horizontal="center", wrap_text=True)

    n_rows = inp.total_installments
    last_data_row = 3 + n_rows
    paid_end_row = 3 + min(inp.paid_installments, n_rows)

    comp_rows = [
        (
            "1. Taxa Média BACEN — Tabela Price",
            "='Evolucao BACEN (Price)'!F4",
            f"=SUM('Evolucao BACEN (Price)'!B4:B{last_data_row})",
            f"=SUM('Evolucao BACEN (Price)'!F4:F{last_data_row})",
            "=C20-D20",
            f"=MAX(0,SUM('Evolucao BACEN (Price)'!J4:J{paid_end_row}))" if inp.paid_installments > 0 else 0.0,
            "=F20*2",
        ),
        (
            "2. Taxa Média BACEN — Sistema SAC",
            report.scenario_bacen_sac.first_installment,
            report.scenario_bacen_sac.total_paid_contract,
            report.scenario_bacen_sac.total_recalculated,
            "=C21-D21",
            report.scenario_bacen_sac.overcharge_paid_simple,
            "=F21*2",
        ),
        (
            "3. Método de Gauss / MAJS (Juros Simples)",
            "='Evolucao Gauss (MAJS)'!F4",
            f"=SUM('Evolucao Gauss (MAJS)'!B4:B{last_data_row})",
            f"=SUM('Evolucao Gauss (MAJS)'!F4:F{last_data_row})",
            "=C22-D22",
            f"=MAX(0,SUM('Evolucao Gauss (MAJS)'!J4:J{paid_end_row}))" if inp.paid_installments > 0 else 0.0,
            "=F22*2",
        ),
    ]

    for r_offset, row_vals in enumerate(comp_rows, start=1):
        r_num = start_row + r_offset
        for c_idx, v in enumerate(row_vals, start=1):
            c = ws.cell(row=r_num, column=c_idx, value=v)
            c.border = border
            c.font = bold_font if c_idx in (1, 5, 6) else norm_font
            if c_idx > 1:
                c.number_format = "#,##0.00"

    # Aviso técnico / compliance
    ws["A25"] = (
        "Nota Metodológica (VERITAXA): Planilha gerada automaticamente com fórmulas abertas e séries públicas do "
        "SGS/Banco Central do Brasil. Destina-se a triagem técnica e memória de cálculo conferível; não substitui "
        "análise jurídica individualizada do advogado."
    )
    ws["A25"].font = Font(name="Calibri", size=9, italic=True, color="4B5563")

    col_widths = [42, 22, 20, 22, 20, 24, 24]
    for i, w in enumerate(col_widths, start=1):
        ws.column_dimensions[get_column_letter(i)].width = w

    # ==================== ABAS 2 E 3: EVOLUÇÕES PARCELA A PARCELA ====================
    def _build_schedule_sheet(sheet_title: str, rows_data: list) -> None:
        s = wb.create_sheet(title=sheet_title)
        s.merge_cells("A1:K1")
        s["A1"] = f"VERITAXA — {sheet_title} | {report.contract_label}"
        s["A1"].font = title_font
        s["A1"].fill = navy_fill
        s.row_dimensions[1].height = 26

        cols = [
            "Nº",
            "Parcela Banco (R$)",
            "Juros Banco (R$)",
            "Amort. Banco (R$)",
            "Saldo Banco (R$)",
            "Parcela Recalc. (R$)",
            "Juros Recalc. (R$)",
            "Amort. Recalc. (R$)",
            "Saldo Recalc. (R$)",
            "Diferença Mês (R$)",
            "Diferença Acum. (R$)",
        ]
        for ci, h in enumerate(cols, start=1):
            cell = s.cell(row=3, column=ci, value=h)
            cell.font = header_font
            cell.fill = slate_fill
            cell.border = border
            cell.alignment = Alignment(horizontal="center", wrap_text=True)

        for idx, r in enumerate(rows_data, start=4):
            vals = [
                r.n,
                r.pmt_original,
                r.interest_original,
                r.amort_original,
                r.balance_original,
                r.pmt_recalc,
                r.interest_recalc,
                r.amort_recalc,
                r.balance_recalc,
                f"=B{idx}-F{idx}",
                f"=J{idx}" if idx == 4 else f"=K{idx-1}+J{idx}",
            ]
            for ci, v in enumerate(vals, start=1):
                c = s.cell(row=idx, column=ci, value=v)
                c.font = norm_font
                c.border = border
                c.number_format = "0" if ci == 1 else "#,##0.00"
                if idx % 2 == 1:
                    c.fill = zebra_fill

        tot_r = 4 + len(rows_data)
        s.cell(row=tot_r, column=1, value="TOTAL").font = bold_font
        for ci, col_let in ((2, "B"), (3, "C"), (4, "D"), (6, "F"), (7, "G"), (8, "H"), (10, "J")):
            c = s.cell(row=tot_r, column=ci, value=f"=SUM({col_let}4:{col_let}{tot_r-1})")
            c.font = bold_font
            c.number_format = "#,##0.00"
            c.border = border

        for ci in range(1, 12):
            s.column_dimensions[get_column_letter(ci)].width = 16 if ci > 1 else 8

    _build_schedule_sheet("Evolucao BACEN (Price)", report.scenario_bacen_price.schedule)
    _build_schedule_sheet("Evolucao Gauss (MAJS)", report.scenario_gauss_bacen.schedule)

    output_path.parent.mkdir(parents=True, exist_ok=True)
    wb.save(output_path)
    return output_path
