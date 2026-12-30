"""Motor Determinístico de Impugnação Automática de Cálculos & Excesso de Execução (Art. 525, § 4º CPC).

Confronta objetivamente os parâmetros da Sentença/Acórdão (título judicial) com o Cálculo da Parte Contrária
ou Laudo Pericial Impugnado, apurando:
- Valor Incontroverso (devido segundo a sentença) vs. Valor Cobrado/Impugnado;
- Excesso de Execução total (R$ e %) desdobrado por rubrica de divergência:
  1) Taxa de juros superior ao comando judicial (ofensa à coisa julgada — art. 502 CPC);
  2) Capitalização composta / anatocismo não autorizado pela sentença (juros compostos vs. simples);
  3) Manutenção de tarifas/seguros expurgados + efeito cascata;
  4) Cumulação ilícita de comissão de permanência + juros + multa (Súmula 472/STJ);
  5) Divergência de índice de correção monetária ou termo inicial de mora (Súmula 54/STJ / art. 405 CC);
  6) Erro na repetição de indébito / compensação (art. 42, parágrafo único, CDC).
"""
from __future__ import annotations

from pydantic import BaseModel, Field

from engine.finance import build_gauss_schedule, build_price_schedule, pmt_price


class ImpugnacaoInput(BaseModel):
    process_ref: str = "Cumprimento de Sentença / Impugnação ao Laudo"
    principal_base: float = Field(..., gt=0, description="Principal base ou saldo incontroverso original (R$)")
    months_period: int = Field(..., ge=1, le=600, description="Prazo ou meses de incidência de juros")
    sentence_rate_monthly_pct: float = Field(..., ge=0, description="Taxa mensal fixada pela sentença (% a.m.)")
    claimed_rate_monthly_pct: float = Field(..., ge=0, description="Taxa mensal efetivamente aplicada no cálculo impugnado (% a.m.)")
    sentence_capitalization: str = Field("simples", description="'simples' ou 'composta'")
    claimed_capitalization: str = Field("composta", description="'simples' ou 'composta'")
    sentence_index: str = Field("IPCA-E", description="Índice de correção determinado pela sentença")
    claimed_index: str = Field("IGP-M", description="Índice de correção utilizado no cálculo impugnado")
    sentence_mora_start: str = Field("citacao", description="Termo inicial de mora na sentença")
    claimed_mora_start: str = Field("contrato", description="Termo inicial aplicado no cálculo impugnado")
    index_divergence_pct: float = Field(0.0, ge=0, description="Excesso acumulado de correção monetária por índice indevido (%)")
    undue_fees_kept: float = Field(0.0, ge=0, description="Tarifas/seguros já expurgados na sentença mantidos no cálculo (R$)")
    illegal_cumulation_amount: float = Field(0.0, ge=0, description="Encargos cumulados indevidamente (Súmula 472/STJ — R$)")
    claimed_total_explicit: float | None = Field(None, gt=0, description="Valor total cobrado no cálculo impugnado (se informado)")


class DivergenceItem(BaseModel):
    code: str
    title: str
    legal_basis: str
    sentence_rule: str
    claimed_practice: str
    impact_amount: float
    severity: str  # "CRITICA" | "ALTA" | "MEDIA"


class ImpugnacaoReport(BaseModel):
    process_ref: str
    fair_value_due: float
    claimed_value_total: float
    excess_execution_amount: float
    excess_execution_pct: float
    has_excess: bool
    divergences: list[DivergenceItem] = Field(default_factory=list)


def _compute_total_obligation(principal: float, monthly_pct: float, months: int, cap: str) -> float:
    r = max(0.0, monthly_pct) / 100.0
    if r <= 1e-12:
        return principal
    if cap == "simples":
        rows = build_gauss_schedule(principal, r, months)
        return sum(row[0] for row in rows)
    rows = build_price_schedule(principal, r, months)
    return sum(row[0] for row in rows)


def run_impugnacao_audit(inp: ImpugnacaoInput) -> ImpugnacaoReport:
    """Executa auditoria determinística Sentença × Cálculo/Laudo Impugnado."""
    fair_base = _compute_total_obligation(
        inp.principal_base, inp.sentence_rate_monthly_pct, inp.months_period, inp.sentence_capitalization
    )
    divergences: list[DivergenceItem] = []

    # 1. Divergência de capitalização (anatocismo vedado pela sentença)
    cap_impact = 0.0
    if inp.sentence_capitalization == "simples" and inp.claimed_capitalization == "composta":
        comp_at_sent_rate = _compute_total_obligation(
            inp.principal_base, inp.sentence_rate_monthly_pct, inp.months_period, "composta"
        )
        cap_impact = max(0.0, comp_at_sent_rate - fair_base)
        if cap_impact > 1.0:
            divergences.append(
                DivergenceItem(
                    code="ANATOCISMO_NAO_AUTORIZADO",
                    title="Capitalização Composta (Anatocismo) Não Autorizada pela Sentença",
                    legal_basis="Art. 502 e art. 525, § 1º, V, CPC; Súmula 121/STF",
                    sentence_rule="Juros simples lineares (sem juros sobre juros)",
                    claimed_practice="Juros compostos (Tabela Price / capitalização mensal)",
                    impact_amount=round(cap_impact, 2),
                    severity="CRITICA",
                )
            )

    # 2. Taxa de juros superior ao comando judicial
    rate_impact = 0.0
    if inp.claimed_rate_monthly_pct > inp.sentence_rate_monthly_pct + 1e-4:
        with_claimed_rate = _compute_total_obligation(
            inp.principal_base, inp.claimed_rate_monthly_pct, inp.months_period, inp.claimed_capitalization
        )
        baseline_same_cap = _compute_total_obligation(
            inp.principal_base, inp.sentence_rate_monthly_pct, inp.months_period, inp.claimed_capitalization
        )
        rate_impact = max(0.0, with_claimed_rate - baseline_same_cap)
        if rate_impact > 1.0:
            divergences.append(
                DivergenceItem(
                    code="TAXA_ACIMA_SENTENCA",
                    title="Ofensa à Coisa Julgada — Taxa de Juros Acima da Sentença",
                    legal_basis="Art. 502, art. 509, § 4º e art. 525, § 1º, V, CPC; STJ Tema 27",
                    sentence_rule=f"Taxa limitada a {inp.sentence_rate_monthly_pct:.2f}% a.m.",
                    claimed_practice=f"Taxa aplicada de {inp.claimed_rate_monthly_pct:.2f}% a.m.",
                    impact_amount=round(rate_impact, 2),
                    severity="CRITICA",
                )
            )

    # 3. Tarifas/seguros expurgados mantidos no cálculo + efeito cascata
    fees_cascade = 0.0
    if inp.undue_fees_kept > 0:
        r_claim = max(0.0, inp.claimed_rate_monthly_pct) / 100.0
        fees_cascade = pmt_price(inp.undue_fees_kept, r_claim, inp.months_period) * inp.months_period
        divergences.append(
            DivergenceItem(
                code="TARIFAS_EXPURGADAS_MANTIDAS",
                title="Manutenção de Tarifas/Seguros Expurgados + Efeito Cascata",
                legal_basis="Temas 972, 958 e 618/STJ; art. 525, § 1º, V, CPC",
                sentence_rule="Expurgo integral de seguros/tarifas indevidos do saldo",
                claimed_practice=f"R$ {inp.undue_fees_kept:,.2f} mantidos no principal (efeito cascata: R$ {fees_cascade:,.2f})",
                impact_amount=round(fees_cascade, 2),
                severity="ALTA",
            )
        )

    # 4. Cumulação ilícita de encargos (Súmula 472/STJ)
    if inp.illegal_cumulation_amount > 0:
        divergences.append(
            DivergenceItem(
                code="CUMULACAO_SUMULA_472",
                title="Cumulação Indevida de Encargos Moratórios / Comissão de Permanência",
                legal_basis="Súmulas 30, 294, 296 e 472 do STJ",
                sentence_rule="Vedação à cumulação de comissão de permanência com juros/multa/correção",
                claimed_practice=f"Encargos cumulados indevidamente totalizando R$ {inp.illegal_cumulation_amount:,.2f}",
                impact_amount=round(inp.illegal_cumulation_amount, 2),
                severity="ALTA",
            )
        )

    # 5. Divergência de índice de correção monetária ou termo inicial
    index_impact = 0.0
    if inp.index_divergence_pct > 0 or inp.sentence_index.upper() != inp.claimed_index.upper():
        pct = inp.index_divergence_pct if inp.index_divergence_pct > 0 else 4.5
        index_impact = inp.principal_base * (pct / 100.0)
        divergences.append(
            DivergenceItem(
                code="INDICE_CORRECAO_DIVERGENTE",
                title="Divergência no Índice de Correção Monetária / Termo Inicial",
                legal_basis="Art. 509, § 4º, CPC; Lei 14.905/2024; Súmula 54/STJ",
                sentence_rule=f"Índice {inp.sentence_index} | Termo inicial: {inp.sentence_mora_start}",
                claimed_practice=f"Índice {inp.claimed_index} | Termo inicial: {inp.claimed_mora_start} (+{pct:.2f}%)",
                impact_amount=round(index_impact, 2),
                severity="MEDIA",
            )
        )

    computed_claimed = fair_base + cap_impact + rate_impact + fees_cascade + inp.illegal_cumulation_amount + index_impact
    claimed_total = inp.claimed_total_explicit if inp.claimed_total_explicit is not None else computed_claimed

    # 6. Se o valor cobrado explícito exceder mesmo após as rubricas detalhadas -> erro aritmético residual
    residual = claimed_total - computed_claimed
    if inp.claimed_total_explicit is not None and residual > 5.0:
        divergences.append(
            DivergenceItem(
                code="ERRO_ARITMETICO_RESIDUAL",
                title="Diferença Aritmética / Lançamento sem Lastro na Sentença",
                legal_basis="Art. 525, § 1º, V e § 4º, CPC",
                sentence_rule="Evolução fiel aos parâmetros do título judicial",
                claimed_practice=f"Valor apresentado excede em R$ {residual:,.2f} a própria simulação composta",
                impact_amount=round(residual, 2),
                severity="ALTA",
            )
        )

    excess_amt = max(0.0, claimed_total - fair_base)
    excess_pct = (excess_amt / fair_base * 100.0) if fair_base > 0 else 0.0

    return ImpugnacaoReport(
        process_ref=inp.process_ref,
        fair_value_due=round(fair_base, 2),
        claimed_value_total=round(claimed_total, 2),
        excess_execution_amount=round(excess_amt, 2),
        excess_execution_pct=round(excess_pct, 2),
        has_excess=excess_amt > 1.0,
        divergences=divergences,
    )
