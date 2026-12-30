"""Gerador do Kit Demonstrativo Local do VERITAXA PRO (Excel .xlsx com fórmulas abertas, PDF institucional vetorial e Grafos HD PNG).

Produz arquivos 100% reais a partir dos motores determinísticos oficiais do VERITAXA em casos fictícios fixos
(zero cálculo gratuito de contratos de terceiros) para envio direto no WhatsApp, LinkedIn e apresentações.
"""
from __future__ import annotations

import subprocess
from pathlib import Path

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

from engine.excel_report import export_audit_to_excel
from engine.finance import ContractInput, build_gauss_schedule, build_price_schedule, pmt_price, run_contract_audit

EDGE_EXE = Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe")

NAVY = "0B1D2E"
SLATE = "163759"
GOLD_BG = "FDF6E3"
RED_BG = "FEE2E2"
GREEN_BG = "E6F6F3"
GRAY_BG = "F4F6F9"
BORDER_COLOR = "D0D7DE"


def _build_consignado_demo_xlsx(out_dir: Path) -> Path:
    inp = ContractInput(
        contract_label="AMOSTRA DEMONSTRATIVA (CASO FICTÍCIO) — CCB Consignado INSS",
        modality_key="consignado_inss",
        contract_date="2024-06",
        principal_contracted=30000.0,
        embedded_fees=1800.0,
        installment_value=895.0,
        total_installments=84,
        paid_installments=24,
        contract_rate_monthly_pct=2.10,
        bacen_rate_monthly_pct=1.63,
    )
    report = run_contract_audit(inp)
    xlsx_path = out_dir / "VERITAXA_Demo_Consignado_Formulas_Abertas.xlsx"
    export_audit_to_excel(inp, report, xlsx_path)

    # Adiciona faixa institucional de amostra na linha 26 da Aba 1 mantendo 100% das fórmulas abertas
    wb = load_workbook(xlsx_path)
    ws = wb["Resumo Pericial"]
    ws.merge_cells("A27:G27")
    ws["A27"] = (
        "AMOSTRA REAL GERADA PELO VERITAXA PRO (CASO FICTÍCIO FIXO) • "
        "Para auditar contratos reais com API Oficial BACEN + Grafo + Petição: https://veritaxa.pages.dev/ "
        "| Dúvidas: peritojudicialfinanceiro@gmail.com | WhatsApp: (61) 98355-5185"
    )
    ws["A27"].font = Font(name="Calibri", size=10, bold=True, color="854D0E")
    ws["A27"].fill = PatternFill("solid", fgColor=GOLD_BG)
    ws["A27"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[27].height = 24
    wb.save(xlsx_path)
    return xlsx_path


def _build_impugnacao_demo_xlsx(out_dir: Path) -> Path:
    principal = 45000.0
    months = 60
    sent_rate = 1.63
    claim_rate = 2.45
    undue_fees = 2800.0
    cum_amt = 3450.0
    idx_pct = 6.2
    claimed_total = 104850.0

    fair_base = round(sum(r[0] for r in build_gauss_schedule(principal, sent_rate / 100.0, months)), 2)
    comp_at_sent = sum(r[0] for r in build_price_schedule(principal, sent_rate / 100.0, months))
    cap_impact = round(max(0.0, comp_at_sent - fair_base), 2)
    with_claim = sum(r[0] for r in build_price_schedule(principal, claim_rate / 100.0, months))
    rate_impact = round(max(0.0, with_claim - comp_at_sent), 2)
    fees_cascade = round(pmt_price(undue_fees, claim_rate / 100.0, months) * months, 2)
    index_impact = round(principal * (idx_pct / 100.0), 2)
    computed = fair_base + cap_impact + rate_impact + fees_cascade + cum_amt + index_impact
    residual = round(max(0.0, claimed_total - computed), 2)

    divergences = [
        ("1. Capitalização Composta (Anatocismo) Não Autorizada", "Juros simples (Gauss)", "Tabela Price (juros sobre juros)", "Art. 502 & 525 CPC; Súm. 121/STF", "CRÍTICA", cap_impact),
        ("2. Taxa de Juros Acima do Comando Judicial", "1,63% a.m. (Sentença)", "2,45% a.m. (Planilha contrária)", "Art. 502 & 509 §4º CPC; Tema 27 STJ", "CRÍTICA", rate_impact),
        ("3. Seguro Prestamista Expurgado Mantido (+ Cascata)", "Exclusão integral de R$ 2.800,00", "Mantido no principal por 60 meses", "Temas 972, 958 e 618 STJ", "ALTA", fees_cascade),
        ("4. Cumulação Ilícita de Encargos Moratórios", "Sem cumulação proibida", "Comissão + juros + multa cumulados", "Súmulas 30, 294, 296 e 472 STJ", "ALTA", cum_amt),
        ("5. Divergência de Índice de Correção / Início Mora", "IPCA-E | Mora: Citação", "IGP-M | Mora: Contrato (+6,20%)", "Art. 509 §4º CPC; Súmula 54 STJ", "MÉDIA", index_impact),
    ]
    if residual > 5.0:
        divergences.append(
            ("6. Diferença Aritmética Residual sem Lastro Judicial", "Fidelidade aritmética ao dispositivo", "Lançamento excedente sem amparo", "Art. 525 §1º V e §4º CPC", "ALTA", residual)
        )

    wb = Workbook()
    thin = Side(style="thin", color=BORDER_COLOR)
    border = Border(left=thin, right=thin, top=thin, bottom=thin)
    title_font = Font(name="Calibri", size=14, bold=True, color="FFFFFF")
    header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    bold_font = Font(name="Calibri", size=11, bold=True, color=NAVY)
    norm_font = Font(name="Calibri", size=10, color="1F2937")
    navy_fill = PatternFill("solid", fgColor=NAVY)
    slate_fill = PatternFill("solid", fgColor=SLATE)
    gold_fill = PatternFill("solid", fgColor=GOLD_BG)
    red_fill = PatternFill("solid", fgColor=RED_BG)
    green_fill = PatternFill("solid", fgColor=GREEN_BG)
    zebra_fill = PatternFill("solid", fgColor=GRAY_BG)

    # Aba 1: Resumo Excesso Art 525
    ws = wb.active
    ws.title = "Resumo Excesso Art 525"
    ws.merge_cells("A1:D1")
    ws["A1"] = "VERITAXA PRO — IMPUGNAÇÃO DE CÁLCULOS & EXCESSO DE EXECUÇÃO (ART. 525 CPC) • AMOSTRA"
    ws["A1"].font = title_font
    ws["A1"].fill = navy_fill
    ws["A1"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[1].height = 30

    ws["A2"] = "Indicador Pericial (Caso Fictício Demonstrativo)"
    ws["B2"] = "Valor Auditado"
    for col in ("A", "B"):
        ws[f"{col}2"].font = header_font
        ws[f"{col}2"].fill = slate_fill
        ws[f"{col}2"].border = border

    rows = [
        ("Processo / Referência", "0000000-00.2026.8.00.0000 (Caso Fictício VERITAXA)", "@", None),
        ("Principal Base da Condenação (R$)", principal, "#,##0.00", None),
        ("Prazo Base (meses)", months, "0", None),
        ("Valor Cobrado pelo Exequente / Planilha Impugnada (R$)", claimed_total, "#,##0.00", red_fill),
        ("Valor Incontroverso — Fiel à Sentença (R$)", fair_base, "#,##0.00", green_fill),
        ("EXCESSO DE EXECUÇÃO APURADO (R$)", "=B6-B7", "#,##0.00", gold_fill),
        ("Percentual de Excesso sobre o Incontroverso (%)", "=IF(B7>0,B8/B7,0)", "0.00%", gold_fill),
        ("Conferência — Soma da Matriz de Divergências (R$)", "=SUM('Matriz de Divergencias'!F4:F9)", "#,##0.00", None),
        ("Diferença de Conciliação (deve ser R$ 0,00)", "=ROUND(B8-B10,2)", "#,##0.00", green_fill),
    ]
    for idx, (lbl, val, fmt, fill) in enumerate(rows, start=3):
        ws[f"A{idx}"] = lbl
        ws[f"A{idx}"].font = bold_font if idx in (6, 7, 8, 9) else norm_font
        ws[f"A{idx}"].border = border
        c = ws[f"B{idx}"]
        c.value = val
        c.number_format = fmt
        c.font = bold_font if idx in (6, 7, 8, 9) else norm_font
        c.border = border
        if fill:
            ws[f"A{idx}"].fill = fill
            c.fill = fill
        elif idx % 2 == 0:
            ws[f"A{idx}"].fill = zebra_fill
            c.fill = zebra_fill

    ws.merge_cells("A13:D13")
    ws["A13"] = (
        "AMOSTRA REAL GERADA PELO VERITAXA PRO (CASO FICTÍCIO) • "
        "Confronte Sentença × Laudo com IA + Grafo + Excel aberto em https://veritaxa.pages.dev/impugnacao-de-calculos/ "
        "| peritojudicialfinanceiro@gmail.com | WhatsApp (61) 98355-5185"
    )
    ws["A13"].font = Font(name="Calibri", size=9.5, bold=True, color="854D0E")
    ws["A13"].fill = gold_fill
    ws.row_dimensions[13].height = 24
    ws.column_dimensions["A"].width = 50
    ws.column_dimensions["B"].width = 36
    ws.column_dimensions["C"].width = 16
    ws.column_dimensions["D"].width = 16

    # Aba 2: Matriz de Divergencias
    ws2 = wb.create_sheet(title="Matriz de Divergencias")
    ws2.merge_cells("A1:F1")
    ws2["A1"] = "VERITAXA PRO — MATRIZ DE DIVERGÊNCIAS (COISA JULGADA × CÁLCULO IMPUGNADO)"
    ws2["A1"].font = title_font
    ws2["A1"].fill = navy_fill
    ws2.row_dimensions[1].height = 26

    headers = ["Divergência Detectada", "Comando da Sentença", "Prática no Cálculo", "Base Legal", "Gravidade", "Excesso (R$)"]
    for ci, h in enumerate(headers, start=1):
        c = ws2.cell(row=3, column=ci, value=h)
        c.font = header_font
        c.fill = slate_fill
        c.border = border
        c.alignment = Alignment(horizontal="center", wrap_text=True)

    for r_i, item in enumerate(divergences, start=4):
        for ci, val in enumerate(item, start=1):
            c = ws2.cell(row=r_i, column=ci, value=val)
            c.font = bold_font if ci in (1, 6) else norm_font
            c.border = border
            if ci == 6:
                c.number_format = "#,##0.00"
            if r_i % 2 == 1:
                c.fill = zebra_fill

    tot_r = 4 + len(divergences)
    ws2.cell(row=tot_r, column=1, value="TOTAL DO EXCESSO DE EXECUÇÃO AUDITADO").font = bold_font
    ws2.cell(row=tot_r, column=1).fill = gold_fill
    ws2.cell(row=tot_r, column=1).border = border
    for ci in range(2, 6):
        ws2.cell(row=tot_r, column=ci, value="").fill = gold_fill
        ws2.cell(row=tot_r, column=ci).border = border
    tot_c = ws2.cell(row=tot_r, column=6, value=f"=SUM(F4:F{tot_r - 1})")
    tot_c.font = bold_font
    tot_c.number_format = "#,##0.00"
    tot_c.fill = gold_fill
    tot_c.border = border

    widths = [44, 28, 30, 30, 12, 18]
    for ci, w in enumerate(widths, start=1):
        ws2.column_dimensions[get_column_letter(ci)].width = w

    xlsx_path = out_dir / "VERITAXA_Demo_Impugnacao_Art525_CPC.xlsx"
    wb.save(xlsx_path)
    return xlsx_path


def _build_pdf_and_graph_pngs(root_dir: Path, out_dir: Path) -> tuple[Path, Path, Path]:
    assets_uri = (root_dir / "web" / "assets").resolve().as_uri()
    pdf_html = out_dir / "_dossie_source.html"
    g_imp_html = out_dir / "_graph_imp.html"
    g_con_html = out_dir / "_graph_con.html"

    # 1) HTML Vetorial para o PDF Executivo (3 páginas A4 limpas com grafos reais renderizados por graph_engine.js)
    pdf_html.write_text(
        f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<title>VERITAXA PRO — Dossiê Demonstrativo Oficial</title>
<link rel="stylesheet" href="{assets_uri}/style.css">
<style>
  @page {{ size: A4; margin: 12mm 13mm; }}
  body {{ background: #fff; color: #162231; font-size: 12px; }}
  .pdf-header {{
    background: linear-gradient(135deg, #0b1d2e 0%, #163759 100%);
    color: #fff; border-radius: 12px; padding: 18px 22px; margin-bottom: 14px;
    border-bottom: 4px solid #c89b3c; display: flex; justify-content: space-between; align-items: center;
  }}
  .pdf-header h1 {{ margin: 4px 0 4px; font-size: 19px; color: #fff; }}
  .pdf-header p {{ margin: 0; font-size: 11.5px; color: #cbd9e8; }}
  .pdf-stamp {{ background: rgba(200,155,60,0.22); border: 1px solid #fde68a; color: #fde68a; padding: 4px 10px; border-radius: 999px; font-size: 10px; font-weight: 800; letter-spacing: 0.5px; display: inline-block; }}
  .pdf-page-break {{ page-break-before: always; break-before: page; }}
  .pdf-section-tag {{ display: inline-block; background: #0b1d2e; color: #fde68a; font-size: 10px; font-weight: 800; padding: 3px 10px; border-radius: 999px; margin-bottom: 6px; letter-spacing: 0.6px; }}
  .pdf-h2 {{ margin: 0 0 8px; font-size: 16px; color: #0b1d2e; font-weight: 800; }}
  .kpi-grid {{ grid-template-columns: repeat(4, 1fr) !important; gap: 8px; margin-bottom: 10px; }}
  .kpi {{ padding: 9px 10px; }}
  .kpi-val {{ font-size: 15px; }}
  .verdict-banner {{ padding: 10px 14px; margin-bottom: 10px; }}
  .verdict-title {{ font-size: 13px; }}
  .verdict-ratio {{ font-size: 18px; }}
  table {{ font-size: 10.5px; }}
  th, td {{ padding: 5px 7px; white-space: normal; }}
  tr {{ break-inside: avoid; page-break-inside: avoid; }}
  .vtx-graph-toolbar button, .vtx-graph-hint {{ display: none !important; }}
  .vtx-graph-toolbar::after {{ content: "Grafo Forense Vetorial Gerado pelo Motor Determinístico VERITAXA PRO"; color: #fde68a; font-size: 11px; font-weight: 700; }}
  .vtx-graph-shell {{ margin-top: 8px; margin-bottom: 10px; break-inside: avoid; }}
  .pdf-excerpt {{ background: #f8fafc; border: 1px solid #dce3ec; border-radius: 8px; padding: 10px 12px; font-family: Consolas, monospace; font-size: 9.8px; line-height: 1.44; white-space: pre-wrap; color: #1e293b; }}
  .pdf-cta-footer {{ margin-top: 14px; background: #0b1d2e; color: #fff; border: 1.5px solid #c89b3c; border-radius: 10px; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center; gap: 12px; break-inside: avoid; }}
  .pdf-cta-footer strong {{ color: #fde68a; }}
</style>
</head>
<body>
  <!-- PÁGINA 1: CAPA + CASO 1 (KPIs + GRAFO FORENSE VETORIAL) -->
  <div class="pdf-header">
    <div>
      <span class="pdf-stamp">AMOSTRA REAL GERADA PELO MOTOR VERITAXA PRO • CASOS FICTÍCIOS</span>
      <h1>VERITAXA PRO — Dossiê Demonstrativo Pericial</h1>
      <p>Impugnação de Cálculos (Art. 525 CPC) • Auditoria Consignado BACEN (SGS #25468) • Superendividamento 60m</p>
    </div>
    <div style="text-align:right;font-size:11px;color:#fde68a;font-weight:700;white-space:nowrap;">
      veritaxa.pages.dev<br>
      <span style="color:#cbd9e8;font-weight:400;">WhatsApp: (61) 98355-5185</span>
    </div>
  </div>

  <span class="pdf-section-tag">CASO DEMONSTRATIVO #1 • CARRO-CHEFE (IMPUGNAÇÃO ART. 525 CPC)</span>
  <h2 class="pdf-h2">Confronto Sentença × Planilha Contrária — Apuração Determinística de Excesso de Execução</h2>
  <p style="margin:0 0 8px;color:#475569;font-size:11px;"><strong>Parâmetros do Caso Fictício:</strong> Principal R$ 45.000,00 (60m) | <strong>Sentença:</strong> 1,63% a.m. Juros Simples (Gauss) + IPCA-E + Mora Citação | <strong>Cálculo Impugnado:</strong> 2,45% a.m. Tabela Price (Composta) + IGP-M + Mora Contrato + R$ 2.800,00 Seguro Prestamista + R$ 3.450,00 Cumulação Súm. 472/STJ | Total Cobrado: R$ 104.850,00.</p>

  <div class="verdict-banner INDICIO_FORTE">
    <div><div id="p1Title" class="verdict-title"></div><div id="p1Sub" class="verdict-sub"></div></div>
    <div id="p1Ratio" class="verdict-ratio"></div>
  </div>
  <div class="kpi-grid">
    <div class="kpi bad"><div class="kpi-label">Cobrado / Impugnado</div><div id="p1Claimed" class="kpi-val"></div></div>
    <div class="kpi good"><div class="kpi-label">Incontroverso (Sentença)</div><div id="p1Fair" class="kpi-val"></div></div>
    <div class="kpi bad accent"><div class="kpi-label">Excesso de Execução</div><div id="p1Excess" class="kpi-val"></div></div>
    <div class="kpi"><div class="kpi-label">Divergências</div><div id="p1Count" class="kpi-val"></div></div>
  </div>
  <div id="p1Graph"></div>

  <!-- PÁGINA 2: MATRIZ COMPLETA DE DIVERGÊNCIAS + PRÉVIA DA PEÇA DE IMPUGNAÇÃO -->
  <div class="pdf-page-break"></div>
  <span class="pdf-section-tag">CASO DEMONSTRATIVO #1 (CONT.) • MATRIZ DE DIVERGÊNCIAS &amp; PEÇA ART. 525 CPC</span>
  <h2 class="pdf-h2">Detalhamento Rubrica por Rubrica do Excesso de Execução Apurado</h2>
  <table><thead><tr><th>Divergência / Base Legal</th><th>Sentença</th><th>Planilha Impugnada</th><th>Gravidade</th><th>Excesso (R$)</th></tr></thead><tbody id="p1Body"></tbody></table>

  <h3 style="margin:14px 0 6px;font-size:13px;color:#0b1d2e;">Amostra Real da Peça de Impugnação Gerada (Motor Determinístico + IA Híbrida)</h3>
  <div id="p3Excerpt" class="pdf-excerpt"></div>

  <!-- PÁGINA 3: CASO 2 (AUDITORIA CONSIGNADO BACEN SGS #25468) -->
  <div class="pdf-page-break"></div>
  <span class="pdf-section-tag">CASO DEMONSTRATIVO #2 • REVISÃO BANCÁRIA &amp; API OFICIAL BACEN (SGS #25468)</span>
  <h2 class="pdf-h2">Auditoria de Empréstimo Consignado INSS + Efeito Cascata de Seguro Prestamista (Tema 972 STJ)</h2>
  <p style="margin:0 0 8px;color:#475569;font-size:11px;"><strong>Parâmetros do Caso Fictício:</strong> Financiado R$ 30.000,00 | Seguro Prestamista Embutido R$ 1.800,00 (Líquido liberado R$ 28.200,00) | 84 parcelas de R$ 895,00 (24 já pagas) | Contratação: Junho/2024 | <strong>Taxa Média Oficial BACEN SGS #25468:</strong> 1,63% a.m.</p>

  <div id="p2Banner" class="verdict-banner INDICIO_FORTE">
    <div><div id="p2Title" class="verdict-title"></div><div id="p2Sub" class="verdict-sub"></div></div>
    <div id="p2Ratio" class="verdict-ratio"></div>
  </div>
  <div id="p2Cascade" class="cascade-banner" style="padding:8px 11px;font-size:11px;margin-bottom:8px;"></div>
  <div class="kpi-grid">
    <div class="kpi bad"><div class="kpi-label">Taxa Efetiva Real (Líq.)</div><div id="p2Real" class="kpi-val"></div></div>
    <div class="kpi"><div class="kpi-label">Taxa Média BACEN</div><div id="p2Bacen" class="kpi-val"></div></div>
    <div class="kpi good accent"><div class="kpi-label">Economia Total (Price)</div><div id="p2Savings" class="kpi-val"></div></div>
    <div class="kpi good"><div class="kpi-label">Indébito Pago (1x)</div><div id="p2Refund" class="kpi-val"></div></div>
  </div>
  <div id="p2Graph"></div>
  <h3 style="margin:8px 0 4px;font-size:13px;color:#0b1d2e;">Comparativo Pericial dos 3 Cenários de Recálculo (Price, SAC &amp; Gauss/MAJS)</h3>
  <table><thead><tr><th>Cenário Metodológico</th><th>1ª Parcela</th><th>Total Banco</th><th>Total Recalc.</th><th>Economia Total</th><th>Indébito 1x</th><th>Dobro CDC 2x</th></tr></thead><tbody id="p2Scenarios"></tbody></table>

  <!-- PÁGINA 4: CASO 3 (SUPERENDIVIDAMENTO 60M) + CTA INSTITUCIONAL -->
  <div class="pdf-page-break"></div>
  <span class="pdf-section-tag">CASO DEMONSTRATIVO #3 • LEI Nº 14.181/2021 (ART. 104-A CDC)</span>
  <h2 class="pdf-h2">Plano de Superendividamento em 60 Meses &amp; Grafo Visual para Audiência de Conciliação</h2>
  <p style="margin:0 0 8px;color:#475569;font-size:11px;"><strong>Parâmetros do Caso Fictício:</strong> Renda Líquida R$ 4.800,00 | Mínimo Existencial R$ 3.200,00 | Passivo Total R$ 62.500,00 (4 bancos) | Prazo: 60 meses | Carência: 3 meses | Teto de Comprometimento: 30%.</p>

  <div class="kpi-grid">
    <div class="kpi bad"><div class="kpi-label">Passivo Consolidado</div><div id="p3Total" class="kpi-val"></div></div>
    <div class="kpi good accent"><div class="kpi-label">Nova Parcela Plano</div><div id="p3Pmt" class="kpi-val"></div></div>
    <div class="kpi good"><div class="kpi-label">Alívio Mensal</div><div id="p3Relief" class="kpi-val"></div></div>
    <div class="kpi"><div class="kpi-label">Renda Preservada</div><div id="p3Preserved" class="kpi-val"></div></div>
  </div>
  <div id="p3Graph"></div>
  <table><thead><tr><th>Credor</th><th>Saldo (R$)</th><th>Parcela Atual</th><th>Rateio %</th><th>Nova Parcela 60m</th><th>Alívio/Mês</th></tr></thead><tbody id="p3Alloc"></tbody></table>

  <div class="pdf-cta-footer">
    <div>
      <strong>Quer gerar este exato padrão (Excel com fórmulas abertas + Grafos HD + Peça) para o caso real do seu cliente?</strong><br>
      <span style="font-size:11px;color:#cbd9e8;">Acesso 100% self-service com liberação em 2 segundos via Pix ou Cartão (a partir de R$ 29,90 — Preço Fundador por tempo limitado).</span>
    </div>
    <div style="text-align:right;white-space:nowrap;font-size:11px;">
      <strong>https://veritaxa.pages.dev/</strong><br>
      peritojudicialfinanceiro@gmail.com<br>
      WhatsApp: (61) 98355-5185
    </div>
  </div>

<script>window.VERITAXA_PAGE = {{"lang":"pt"}};</script>
<script src="{assets_uri}/math_engine.js"></script>
<script src="{assets_uri}/impugnacao_engine.js"></script>
<script src="{assets_uri}/graph_engine.js"></script>
<script>
  const fm = (v) => new Intl.NumberFormat("pt-BR", {{style:"currency",currency:"BRL"}}).format(v||0);
  const fp = (v,d=2) => (v||0).toFixed(d).replace(".",",") + "%";

  // Caso 1
  const imp = window.VeritaxaImpugnacao.runImpugnacaoAudit({{
    processRef: "0000000-00.2026.8.00.0000 (Caso Fictício VERITAXA)",
    principalBase: 45000, monthsPeriod: 60, sentenceRatePct: 1.63, claimedRatePct: 2.45,
    sentenceCap: "simples", claimedCap: "composta", sentenceIndex: "IPCA-E", claimedIndex: "IGP-M",
    sentenceMoraStart: "citacao", claimedMoraStart: "contrato", indexDivergencePct: 6.2,
    undueFeesKept: 2800, illegalCumulation: 3450, claimedTotalExplicit: 104850
  }});
  document.getElementById("p1Title").textContent = `EXCESSO DE EXECUÇÃO DETECTADO — ${{imp.divergences.length}} Divergências Frente à Sentença`;
  document.getElementById("p1Sub").textContent = `Cobrado: ${{fm(imp.claimedValueTotal)}} vs. Incontroverso (Sentença): ${{fm(imp.fairValueDue)}} → Excesso de ${{fm(imp.excessExecutionAmount)}}`;
  document.getElementById("p1Ratio").textContent = `+${{imp.excessExecutionPct.toFixed(1).replace(".",",")}}%`;
  document.getElementById("p1Claimed").textContent = fm(imp.claimedValueTotal);
  document.getElementById("p1Fair").textContent = fm(imp.fairValueDue);
  document.getElementById("p1Excess").textContent = fm(imp.excessExecutionAmount);
  document.getElementById("p1Count").textContent = String(imp.divergences.length);
  window.VeritaxaGraph.renderImpugnacaoGraph("p1Graph", imp);
  document.getElementById("p1Body").innerHTML = imp.divergences.map((d,i)=>`<tr><td><strong>${{i+1}}. ${{d.title}}</strong><br><span style="color:#64748b;font-size:9.5px">${{d.legalBasis}}</span></td><td>${{d.sentenceRule}}</td><td>${{d.claimedPractice}}</td><td><span class="sev-pill sev-${{d.severity}}">${{d.severity}}</span></td><td style="color:#b91c1c;font-weight:800">${{fm(d.impactAmount)}}</td></tr>`).join("");
  document.getElementById("p3Excerpt").textContent = window.VeritaxaImpugnacao.buildDeterministicImpugnacaoText(imp, false).slice(0, 1450) + "\\n[...]";

  // Caso 2
  const con = window.VeritaxaMath.runContractAudit({{
    contractLabel: "CCB Consignado INSS Fictícia (Amostra VERITAXA)", modalityKey: "consignado_inss",
    contractDate: "2024-06", principalContracted: 30000, embeddedFees: 1800, installmentValue: 895,
    totalInstallments: 84, paidInstallments: 24, contractDeclaredMonthlyPct: 2.10, bacenRateMonthlyPct: 1.63
  }}, false);
  const casc = window.VeritaxaMath.calculateFeesCascadeImpact(con.embeddedFees, con.impliedMonthlyRateOnContractedPct, con.totalInstallments);
  const sp = con.scenarioBacenPrice;
  document.getElementById("p2Title").textContent = con.abusivenessLabel;
  document.getElementById("p2Sub").textContent = `TIR Real sobre Líquido: ${{fp(con.impliedMonthlyRateOnNetPct)}} a.m. (${{fp(con.impliedAnnualRateOnNetPct)}} a.a.) vs. Média BACEN SGS #25468 ${{fp(con.bacenMonthlyPct)}} a.m.`;
  document.getElementById("p2Ratio").textContent = `${{con.bacenRatio.toFixed(2).replace(".",",")}}x`;
  document.getElementById("p2Cascade").innerHTML = `<strong>Efeito Cascata STJ Tema 972:</strong> R$ 1.800,00 de Seguro Prestamista financiados viram <strong>${{fm(casc.totalCascadeCost)}}</strong> em 84 parcelas (<strong>${{casc.multiplier.toFixed(2).replace(".",",")}}x</strong> — sendo ${{fm(casc.interestOnFees)}} só de juros sobre o seguro).`;
  document.getElementById("p2Real").textContent = `${{fp(con.impliedMonthlyRateOnNetPct)}} a.m.`;
  document.getElementById("p2Bacen").textContent = `${{fp(con.bacenMonthlyPct)}} a.m.`;
  document.getElementById("p2Savings").textContent = fm(sp.totalSavings);
  document.getElementById("p2Refund").textContent = `${{fm(sp.overchargePaidSimple)}}`;
  window.VeritaxaGraph.renderContractGraph("p2Graph", con, casc);
  document.getElementById("p2Scenarios").innerHTML = [con.scenarioBacenPrice, con.scenarioBacenSac, con.scenarioGaussBacen].map(sc => `<tr><td><strong>${{sc.name}}</strong></td><td>${{fm(sc.firstInstallment)}}</td><td>${{fm(sc.totalPaidContract)}}</td><td>${{fm(sc.totalRecalculated)}}</td><td style="color:#0f766e;font-weight:800">${{fm(sc.totalSavings)}}</td><td>${{fm(sc.overchargePaidSimple)}}</td><td>${{fm(sc.overchargePaidDouble)}}</td></tr>`).join("");

  // Caso 3
  const sup = window.VeritaxaMath.simulateOverindebtednessPlan(4800, 3200, [
    {{creditor:"Banco A (Consignado)",modality:"Consignado",balance:28000,currentPayment:1120}},
    {{creditor:"Banco B (Pessoal)",modality:"Pessoal",balance:16500,currentPayment:980}},
    {{creditor:"Cartão C (Parcelado)",modality:"Cartão",balance:11200,currentPayment:790}},
    {{creditor:"Banco D (Cheque Esp.)",modality:"Cheque Esp.",balance:6800,currentPayment:460}}
  ], 60, 3, 30);
  document.getElementById("p3Total").textContent = fm(sup.totalDebt);
  document.getElementById("p3Pmt").textContent = fm(sup.proposedMonthlyTotal) + "/mês";
  document.getElementById("p3Relief").textContent = fm(sup.monthlyRelief) + "/mês";
  document.getElementById("p3Preserved").textContent = fm(sup.preservedIncome) + "/mês";
  window.VeritaxaGraph.renderSuperGraph("p3Graph", sup);
  document.getElementById("p3Alloc").innerHTML = sup.allocations.map(a => `<tr><td><strong>${{a.creditor}}</strong></td><td>${{fm(a.balance)}}</td><td>${{fm(a.currentPayment)}}</td><td>${{fp(a.sharePct,1)}}</td><td style="color:#0f766e;font-weight:800">${{fm(a.proposedMonthlyPayment)}}</td><td style="color:#0f766e;font-weight:700">${{fm(a.monthlyReduction)}}</td></tr>`).join("");
</script>
</body>
</html>""",
        encoding="utf-8",
    )

    # 2) Standalone HD Graph PNGs (ideal for WhatsApp & LinkedIn posts!)
    def _write_graph_harness(path: Path, title: str, subtitle: str, js_body: str) -> None:
        path.write_text(
            f"""<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">
<link rel="stylesheet" href="{assets_uri}/style.css">
<style>
  body {{ margin: 0; background: #071321; padding: 24px 28px; font-family: "Segoe UI", sans-serif; overflow: hidden; }}
  .hd-top {{ display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; border-bottom: 2px solid #c89b3c; padding-bottom: 12px; }}
  .hd-top h1 {{ margin: 0; font-size: 20px; color: #fff; }}
  .hd-top p {{ margin: 3px 0 0; font-size: 12.5px; color: #f8de9d; }}
  .vtx-graph-toolbar button, .vtx-graph-hint {{ display: none !important; }}
  .vtx-graph-toolbar::after {{ content: "Grafo Forense Gerado pelo Motor Determinístico VERITAXA PRO — veritaxa.pages.dev"; color: #fde68a; font-size: 12px; font-weight: 700; }}
  .vtx-graph-shell {{ margin-top: 0; border-color: rgba(200,155,60,0.45); }}
</style></head><body>
<div class="hd-top">
  <div><h1>{title}</h1><p>{subtitle}</p></div>
  <div style="text-align:right;color:#fde68a;font-weight:800;font-size:14px;">VERITAXA PRO<br><span style="font-size:11.5px;color:#cbd9e8;font-weight:400;">veritaxa.pages.dev • Caso Demonstrativo</span></div>
</div>
<div id="box"></div>
<script>window.VERITAXA_PAGE = {{"lang":"pt"}};</script>
<script src="{assets_uri}/math_engine.js"></script>
<script src="{assets_uri}/impugnacao_engine.js"></script>
<script src="{assets_uri}/graph_engine.js"></script>
<script>{js_body}</script>
</body></html>""",
            encoding="utf-8",
        )

    _write_graph_harness(
        g_imp_html,
        "Grafo Forense — Impugnação de Cálculos & Excesso de Execução (Art. 525 CPC)",
        "Amostra Real VERITAXA • Sentença (1,63% Gauss) × Planilha Impugnada (2,45% Price + Seguro + IGP-M)",
        """
        const imp = window.VeritaxaImpugnacao.runImpugnacaoAudit({
          processRef: "Caso Demonstrativo Art. 525 CPC", principalBase: 45000, monthsPeriod: 60,
          sentenceRatePct: 1.63, claimedRatePct: 2.45, sentenceCap: "simples", claimedCap: "composta",
          sentenceIndex: "IPCA-E", claimedIndex: "IGP-M", sentenceMoraStart: "citacao", claimedMoraStart: "contrato",
          indexDivergencePct: 6.2, undueFeesKept: 2800, illegalCumulation: 3450, claimedTotalExplicit: 104850
        });
        window.VeritaxaGraph.renderImpugnacaoGraph("box", imp);
        """,
    )

    _write_graph_harness(
        g_con_html,
        "Grafo Forense — Auditoria Consignado INSS (BACEN SGS #25468) + Efeito Cascata STJ",
        "Amostra Real VERITAXA • R$ 30.000,00 | Seguro R$ 1.800,00 | 84× R$ 895,00 | Ref. Jun/2024",
        """
        const con = window.VeritaxaMath.runContractAudit({
          contractLabel: "CCB Consignado INSS Demonstrativa", modalityKey: "consignado_inss",
          contractDate: "2024-06", principalContracted: 30000, embeddedFees: 1800, installmentValue: 895,
          totalInstallments: 84, paidInstallments: 24, contractDeclaredMonthlyPct: 2.10, bacenRateMonthlyPct: 1.63
        }, false);
        const casc = window.VeritaxaMath.calculateFeesCascadeImpact(con.embeddedFees, con.impliedMonthlyRateOnContractedPct, con.totalInstallments);
        window.VeritaxaGraph.renderContractGraph("box", con, casc);
        """,
    )

    pdf_out = out_dir / "VERITAXA_Demo_Dossie_Completo.pdf"
    png_imp = out_dir / "VERITAXA_Demo_Grafo_Impugnacao_HD.png"
    png_con = out_dir / "VERITAXA_Demo_Grafo_Consignado_HD.png"

    common = [
        str(EDGE_EXE),
        "--headless",
        "--disable-gpu",
        "--allow-file-access-from-files",
        "--virtual-time-budget=4000",
    ]
    subprocess.run(
        [*common, "--no-pdf-header-footer", f"--print-to-pdf={pdf_out}", pdf_html.resolve().as_uri()],
        check=True,
        capture_output=True,
    )
    subprocess.run(
        [*common, "--window-size=1280,850", f"--screenshot={png_imp}", g_imp_html.resolve().as_uri()],
        check=True,
        capture_output=True,
    )
    subprocess.run(
        [*common, "--window-size=1280,850", f"--screenshot={png_con}", g_con_html.resolve().as_uri()],
        check=True,
        capture_output=True,
    )

    # Remove arquivos HTML temporários internos para manter demo_pack/ limpo apenas com entregáveis finais
    for tmp in (pdf_html, g_imp_html, g_con_html):
        tmp.unlink(missing_ok=True)

    return pdf_out, png_imp, png_con


def generate_all(root_dir: Path) -> list[Path]:
    out_dir = root_dir / "demo_pack"
    out_dir.mkdir(parents=True, exist_ok=True)
    x1 = _build_consignado_demo_xlsx(out_dir)
    x2 = _build_impugnacao_demo_xlsx(out_dir)
    pdf_out, png_imp, png_con = _build_pdf_and_graph_pngs(root_dir, out_dir)
    return [x1, x2, pdf_out, png_imp, png_con]


if __name__ == "__main__":
    root = Path(__file__).resolve().parent.parent
    files = generate_all(root)
    for f in files:
        print(f"GENERATED: {f.name} ({f.stat().st_size} bytes)")
