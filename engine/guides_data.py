"""Hub SEO de Guias Técnico-Periciais e Tabelas Históricas Oficiais do BACEN (2017–2026) — VERITAXA."""
from __future__ import annotations

import json
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


OG_IMAGE_URL = "https://raw.githubusercontent.com/veritaxa/veritaxa.github.io/main/web/assets/og-veritaxa.png"


@dataclass(frozen=True)
class GuideSpec:
    slug: str
    tag: str
    title: str
    meta_desc: str
    h1: str
    subtitle: str
    cta_title: str
    cta_desc: str
    cta_btn: str
    cta_href: str
    cta_plan: str
    body_html: str
    faqs: list[tuple[str, str]]
    bacen_table_series: tuple[tuple[str, str], ...] = ()


def _load_bacen_snapshot(root_dir: Path) -> dict[str, Any]:
    snap_path = root_dir / "web" / "assets" / "bacen_snapshot.json"
    if not snap_path.exists():
        return {}
    return json.loads(snap_path.read_text(encoding="utf-8")).get("series") or {}


def _build_bacen_history_tables_html(series_data: dict[str, Any], targets: tuple[tuple[str, str], ...]) -> str:
    if not targets or not series_data:
        return ""
    blocks: list[str] = []
    for key, heading in targets:
        s = series_data.get(key)
        if not s:
            continue
        code = s.get("code", "")
        vals: dict[str, float] = s.get("values") or {}
        if not vals:
            continue
        # Agrupa por ano (média anual, mínima, máxima e últimos meses disponíveis)
        by_year: dict[str, list[tuple[str, float]]] = {}
        for ym, rate in sorted(vals.items()):
            yr = ym[:4]
            by_year.setdefault(yr, []).append((ym, float(rate)))
        yr_rows = []
        for yr in sorted(by_year.keys(), reverse=True):
            pts = [r for _, r in by_year[yr]]
            avg_m = sum(pts) / len(pts)
            avg_y = ((1.0 + avg_m / 100.0) ** 12 - 1.0) * 100.0
            last_ym, last_r = by_year[yr][-1]
            yr_rows.append(
                f"<tr><td><strong>{yr}</strong></td><td>{len(pts)} meses</td>"
                f"<td>{min(pts):.2f}% a.m.</td><td>{max(pts):.2f}% a.m.</td>"
                f"<td><strong>{avg_m:.2f}% a.m.</strong></td><td>{avg_y:.2f}% a.a.</td>"
                f"<td>{last_ym}: {last_r:.2f}%</td></tr>".replace(".", ",")
            )
        # Últimos 24 meses detalhados
        recent = sorted(vals.items(), reverse=True)[:24]
        recent_rows = []
        for ym, rate in recent:
            annual = ((1.0 + float(rate) / 100.0) ** 12 - 1.0) * 100.0
            recent_rows.append(
                f"<tr><td><strong>{ym}</strong></td><td><strong>{float(rate):.2f}% a.m.</strong></td>"
                f"<td>{annual:.2f}% a.a.</td><td>{(float(rate) * 1.25):.2f}% a.m.</td>"
                f"<td>{(float(rate) * 1.50):.2f}% a.m.</td></tr>".replace(".", ",")
            )
        blocks.append(f"""
        <h2>{heading} (Série Oficial BACEN SGS #{code})</h2>
        <p>Resumo anual consolidado da série pública oficial <strong>SGS #{code}</strong> do Banco Central do Brasil, utilizada como referência jurisprudencial em ações revisionais (STJ — Tema 27):</p>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Ano</th><th>Meses</th><th>Mínima</th><th>Máxima</th><th>Média Mensal</th><th>Equiv. Anual</th><th>Último Registro</th></tr></thead>
            <tbody>{''.join(yr_rows)}</tbody>
          </table>
        </div>
        <h3>Últimos 24 Meses Detalhados — Série SGS #{code} (com Faixas de Referência 1,25× e 1,50×)</h3>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Mês/Ano</th><th>Taxa Média Oficial</th><th>Equiv. Anual</th><th>Patamar 1,25× (Atenção)</th><th>Patamar 1,50× (Forte Abusividade)</th></tr></thead>
            <tbody>{''.join(recent_rows)}</tbody>
          </table>
        </div>
        """)
    return "\n".join(blocks)


GUIDES: list[GuideSpec] = [
    GuideSpec(
        slug="tabela-taxa-media-bacen-consignado-inss-25468",
        tag="Tabelas Oficiais BACEN • Atualizado 2017–2026",
        title="Tabela Taxa Média BACEN Consignado INSS (Série 25468), Público (25467) e Privado [2017–2026] — VERITAXA",
        meta_desc="Consulte a tabela histórica oficial da Taxa Média de Juros do Banco Central (SGS 25468 INSS, 25467 Servidor Público e 25466 Privado) de 2017 a 2026 e saiba identificar juros abusivos (STJ Tema 27).",
        h1="Tabela Histórica Oficial da Taxa Média do BACEN — Empréstimo Consignado (INSS, Público e Privado)",
        subtitle="Dados públicos oficiais da API SGS do Banco Central (Séries 25468, 25467 e 25466) organizados por ano e mês para fundamentar ações revisionais de empréstimos consignados.",
        cta_title="Quer Auditar um Contrato ou Carteira Inteira Contra Essas Séries?",
        cta_desc="O VERITAXA lê o PDF da CCB localmente (LGPD), apura a Taxa Efetiva Real (TIR), expurga seguro prestamista (efeito cascata) e entrega Excel aberto + Grafo Visual + Petição com 8 Quesitos.",
        cta_btn="Abrir Auditoria de Consignado",
        cta_href="../../consignado/",
        cta_plan="pro_lote",
        bacen_table_series=(
            ("consignado_inss", "Empréstimo Consignado INSS — Aposentados e Pensionistas"),
            ("consignado_publico", "Empréstimo Consignado — Servidores Públicos"),
            ("consignado_privado", "Empréstimo Consignado — Setor Privado (CLT)"),
        ),
        body_html="""
        <p>Na revisão judicial de empréstimos consignados, o Superior Tribunal de Justiça consolidou no <strong>Tema 27 (REsp 1.061.530/RS)</strong> que a abusividade dos juros remuneratórios se caracteriza quando a taxa efetiva contratada destoa significativamente da <strong>Taxa Média de Mercado divulgada pelo Banco Central do Brasil</strong> para a mesma modalidade na data da assinatura.</p>
        <div class="guide-callout">
          <strong>Atenção Pericial:</strong> nunca compare a taxa do contrato usando apenas a taxa nominal escrita na primeira folha da CCB. Quando o banco financia seguro prestamista ou tarifas dentro do valor liberado, a <strong>Taxa Interna de Retorno (TIR) real</strong> sobre o dinheiro líquido recebido é superior à taxa declarada.
        </div>
        <h2>Como Ler a Série Correta do Banco Central</h2>
        <ul>
          <li><strong>Série SGS 25468:</strong> exclusiva para beneficiários do <strong>INSS</strong> (aposentados e pensionistas).</li>
          <li><strong>Série SGS 25467:</strong> exclusiva para <strong>servidores públicos</strong> (federais, estaduais e municipais).</li>
          <li><strong>Série SGS 25466:</strong> destinada a trabalhadores da iniciativa privada (<strong>CLT</strong>).</li>
        </ul>
        """,
        faqs=[
            ("Qual percentual acima da média do BACEN configura abusividade no STJ?", "A jurisprudência majoritária aponta forte indício de abusividade quando a taxa efetiva supera a Taxa Média Oficial do BACEN em patamares relevantes (frequentemente a partir de 1,25× a 1,50× da média oficial, conforme o tribunal e as circunstâncias concretas do caso)."),
            ("De onde vêm os dados desta tabela?", "Diretamente da API Pública do Sistema Gerenciador de Séries Temporais (SGS) do Banco Central do Brasil, sincronizada mensalmente pelo VERITAXA."),
        ],
    ),
    GuideSpec(
        slug="impugnacao-excesso-execucao-art-525-cpc",
        tag="Guia Prático CPC • Carro-Chefe",
        title="Impugnação de Cálculo e Excesso de Execução (Art. 525, § 4º CPC): Guia Completo — VERITAXA",
        meta_desc="Aprenda como impugnar cálculos de cumprimento de sentença e laudos periciais bancários apontando o valor incontroverso (art. 525, §§ 4º e 5º CPC) e detectando os 6 erros matemáticos mais comuns.",
        h1="Como Impugnar Cálculos e Provar Excesso de Execução no Cumprimento de Sentença (Art. 525, § 4º CPC)",
        subtitle="Checklist técnico-jurídico dos 6 erros mais frequentes em planilhas de bancos e cálculos de execução — e como apresentar o valor incontroverso sem risco de rejeição liminar.",
        cta_title="Suba a Sentença e o Cálculo Contrário no Motor de Impugnação (IA)",
        cta_desc="Apure deterministicamente o valor incontroverso e cada centavo de excesso, visualize o Grafo de Divergências e receba a peça de impugnação redigida + planilha Excel com fórmulas abertas.",
        cta_btn="Ir para Impugnação de Cálculos (IA)",
        cta_href="../../impugnacao-de-calculos/",
        cta_plan="impugnacao",
        body_html="""
        <p>No cumprimento de sentença, alegar genericamente que o cálculo do credor está errado leva à <strong>rejeição liminar da impugnação</strong>. O <strong>art. 525, §§ 4º e 5º do CPC</strong> exige que o executado declare de imediato o <strong>valor que entende correto (incontroverso)</strong>, acompanhado de memória discriminada e atualizada do cálculo.</p>
        <h2>Os 6 Erros Mais Comuns que Geram Excesso de Execução</h2>
        <ol>
          <li><strong>Ofensa à coisa julgada na taxa de juros (art. 502 CPC):</strong> a sentença limitou os juros à média do BACEN (ex.: 1,63% a.m.), mas a planilha do banco manteve a taxa contratual original (ex.: 2,45% a.m.).</li>
          <li><strong>Capitalização composta (anatocismo) não autorizada:</strong> aplicação de Tabela Price / juros sobre juros quando o título judicial determinou juros simples lineares (Método de Gauss).</li>
          <li><strong>Manutenção de seguro prestamista e tarifas expurgadas:</strong> encargos excluídos na sentença permanecem somados ao principal e seguem capitalizados por todo o prazo (efeito cascata).</li>
          <li><strong>Cumulação ilícita de encargos moratórios (Súmula 472/STJ):</strong> soma indevida de comissão de permanência com juros remuneratórios, multa moratória ou correção monetária.</li>
          <li><strong>Troca do índice de correção monetária ou termo inicial de mora:</strong> substituição de IPCA-E/INPC por IGP-M ou contagem da mora desde a contratação quando a sentença determinou a partir da citação.</li>
          <li><strong>Diferenças aritméticas residuais sem lastro no dispositivo:</strong> lançamentos de custas, multas ou amortizações incorretas não amparadas pelo título executivo.</li>
        </ol>
        <div class="guide-callout">
          <strong>Exemplo Ilustrativo de Impacto:</strong> em um débito base de R$ 45.000,00 em 60 meses, a combinação de taxa acima da sentença (2,45% vs. 1,63%), capitalização composta indevida, manutenção de R$ 2.800,00 em seguro prestamista e índice divergente pode gerar <strong>mais de R$ 35.000,00 de excesso de execução</strong> — além de honorários advocatícios sobre o proveito econômico decotado (art. 85, § 1º CPC).
        </div>
        <h2>Por Que Juntar Excel Aberto + Grafo Visual na Impugnação?</h2>
        <p>Planilhas em PDF estático dificultam a conferência pelo magistrado e pela Contadoria Judicial. Quando a impugnação acompanha <strong>memória em Excel com fórmulas abertas</strong> e um <strong>Grafo de Divergências</strong> (mostrando visualmente Sentença × Cálculo Contrário → Excesso), o juízo identifica em segundos exatamente onde o título judicial foi descumprido.</p>
        """,
        faqs=[
            ("O que acontece se a impugnação não indicar o valor incontroverso?", "Nos termos do art. 525, § 5º do CPC, se o excesso de execução for o único fundamento, a impugnação será liminarmente rejeitada; se houver outros fundamentos, o juiz não examinará a alegação de excesso."),
            ("Posso usar o mesmo método para manifestação sobre laudo pericial (art. 477, § 1º CPC)?", "Sim. O confronto ponto a ponto entre os comandos da decisão saneadora/sentença e os parâmetros efetivamente adotados no laudo pericial é a forma mais eficaz de formular quesitos suplementares e pedir a retificação do laudo."),
        ],
    ),
    GuideSpec(
        slug="efeito-cascata-seguro-prestamista-tema-972-stj",
        tag="Jurisprudência STJ • Temas 972, 958 e 618",
        title="Efeito Cascata do Seguro Prestamista e Tarifas Bancárias (Temas 972 e 958 STJ) — VERITAXA",
        meta_desc="Entenda matematicamente como o seguro prestamista financiado e tarifas ilegais (Temas 972, 958 e 618 STJ) sofrem efeito cascata nos juros compostos e como calcular o expurgo exato.",
        h1="Efeito Cascata de Seguro Prestamista e Tarifas Embutidas (Temas 972, 958 e 618 do STJ)",
        subtitle="Por que R$ 2.500,00 de seguro prestamista financiado não custam apenas R$ 2.500,00 — e como provar o multiplicador exato dos juros compostos na ação revisional.",
        cta_title="Calcule o Efeito Cascata Exato do Contrato do Seu Cliente",
        cta_desc="O VERITAXA separa automaticamente Seguro Prestamista, Tarifa de Avaliação, Registro, Serviços de Terceiros e TAC/TEC, demonstrando o custo cascata exato no Grafo e na Petição.",
        cta_btn="Auditar Tarifas & Efeito Cascata",
        cta_href="../../veiculos-cdc/",
        cta_plan="pass24h",
        body_html="""
        <p>Nos julgamentos dos <strong>Temas Repetitivos 972, 958 e 618 do STJ</strong>, consolidou-se que o consumidor não pode ser compelido a contratar <strong>seguro prestamista</strong> com a instituição financeira ou seguradora por ela indicada (venda casada), tampouco pagar tarifas de avaliação do bem ou serviços de terceiros sem efetiva comprovação da prestação do serviço.</p>
        <h2>A Matemática Oculta: Como Funciona o Efeito Cascata</h2>
        <p>O erro mais frequente em ações revisionais é pedir apenas a devolução nominal do seguro (ex.: R$ 2.500,00). Quando o banco financia esse seguro dentro do saldo principal, o consumidor paga <strong>juros compostos sobre o seguro mês após mês</strong> durante todo o contrato:</p>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Seguro / Tarifa Financiada</th><th>Taxa Mensal</th><th>Prazo</th><th>Custo Total Pago (Cascata)</th><th>Só de Juros sobre a Tarifa</th><th>Multiplicador</th></tr></thead>
            <tbody>
              <tr><td>R$ 2.500,00</td><td>2,10% a.m.</td><td>48 meses</td><td><strong>R$ 3.991,20</strong></td><td>R$ 1.491,20</td><td>1,60×</td></tr>
              <tr><td>R$ 2.500,00</td><td>2,10% a.m.</td><td>60 meses</td><td><strong>R$ 4.420,94</strong></td><td>R$ 1.920,94</td><td>1,77×</td></tr>
              <tr><td>R$ 2.500,00</td><td>2,30% a.m.</td><td>84 meses</td><td><strong>R$ 5.669,56</strong></td><td>R$ 3.169,56</td><td>2,27×</td></tr>
            </tbody>
          </table>
        </div>
        <div class="guide-callout">
          <strong>Impacto Duplo no Processo:</strong> além de recuperar o custo multiplicado da tarifa em cascata, retirar os encargos indevidos do capital efetivamente liberado <strong>eleva a TIR efetiva apurada sobre o valor líquido recebido</strong>, reforçando a prova da abusividade dos juros frente à Taxa Média do BACEN.
        </div>
        """,
        faqs=[
            ("O que decidiu o Tema 972 do STJ sobre seguro prestamista?", "Fixou a tese de que, nos contratos bancários em geral, o consumidor não pode ser compelido a contratar seguro com a instituição financeira ou com seguradora por ela indicada."),
            ("O que decide o Tema 958 do STJ sobre tarifas em financiamento de veículos?", "Considera abusiva a cobrança de serviços de terceiros sem especificação e da tarifa de avaliação do bem quando não comprovada a efetiva prestação do serviço."),
        ],
    ),
    GuideSpec(
        slug="revisao-rmc-rcc-cartao-consignado-calculo",
        tag="Previdenciário & Bancário • INSS",
        title="Revisão de RMC e RCC (Cartão Consignado INSS): Como Calcular a Conversão e Indébito — VERITAXA",
        meta_desc="Guia completo sobre o cálculo revisional de RMC e RCC (Reserva de Margem Consignável): conversão em empréstimo consignado tradicional à Taxa Média BACEN (SGS 25468) e repetição em dobro.",
        h1="Revisão de RMC e RCC (Cartão de Crédito Consignado): Guia Técnico da Conversão e Restituição",
        subtitle="Entenda por que a dívida da RMC nunca acaba com o desconto mínimo em folha e como estruturar o cálculo de conversão para empréstimo consignado padrão.",
        cta_title="Calcule a Conversão RMC / RCC + Indébito em Dobro Agora",
        cta_desc="Informe saque inicial, desconto mensal e meses descontados para obter parcela justa (SGS 25468), saldo remanescente real, excedente pós-quitação e indébito simples/em dobro.",
        cta_btn="Abrir Módulo RMC / RCC",
        cta_href="../../rmc-rcc/",
        cta_plan="pass24h",
        body_html="""
        <p>Na modalidade de <strong>Cartão de Crédito Consignado (RMC)</strong> e <strong>Cartão Consignado de Benefício (RCC)</strong>, o aposentado ou servidor solicita um empréstimo, mas recebe o valor como <em>saque em cartão</em>. Todo mês o banco desconta automaticamente a margem consignável apenas para pagar o <strong>mínimo da fatura</strong> — o que mal cobre os juros rotativos, tornando a dívida praticamente perpétua.</p>
        <h2>Como Funciona a Metodologia Pericial de Conversão</h2>
        <ol>
          <li><strong>Reconhecimento da operação real:</strong> converte-se o saque líquido efetivamente creditado na conta em um <strong>Empréstimo Consignado Tradicional</strong> de prazo fixo (usualmente 72 ou 84 meses).</li>
          <li><strong>Aplicação da Taxa Média Oficial BACEN (SGS 25468):</strong> substitui-se a taxa de cartão consignado pela taxa média mensal oficial do empréstimo consignado na data da contratação.</li>
          <li><strong>Confronto com o total já descontado no benefício:</strong> soma-se tudo o que já foi retido na folha de pagamento e confronta-se com o total devido na modalidade tradicional.</li>
          <li><strong>Apuração do indébito e eventual quitação integral:</strong> caso o total já descontado supere o valor total do consignado convertido, apura-se saldo zero + restituição integral do excedente (simples ou em dobro conforme art. 42, parágrafo único do CDC e EAREsp 676.608/RS do STJ).</li>
        </ol>
        """,
        faqs=[
            ("Qual a diferença entre RMC e RCC?", "Ambos utilizam margem consignável vinculada a cartão de crédito (RMC de 5% e RCC adicional de 5% criada pela Lei nº 14.431/2022). Quando contratados sem informação clara ao consumidor que desejava empréstimo comum, aplica-se a mesma tese de conversão."),
            ("Qual série do BACEN é aplicada na conversão?", "Para aposentados e pensionistas do INSS utiliza-se a Série Oficial SGS 25468 (Empréstimo Consignado INSS) referente ao mês do saque."),
        ],
    ),
    GuideSpec(
        slug="plano-superendividamento-60-meses-art-104a-cdc",
        tag="Lei nº 14.181/2021 • Art. 104-A CDC",
        title="Plano de Superendividamento em 60 Meses (Art. 104-A CDC): Guia de Cálculo e Audiência — VERITAXA",
        meta_desc="Saiba como elaborar o Plano de Pagamento de Superendividamento (Lei 14.181/2021) preservando o Mínimo Existencial, com carência de até 180 dias, rateio pari passu e Grafo para audiência.",
        h1="Como Montar o Plano de Pagamento do Superendividamento em 60 Meses (Lei nº 14.181/2021)",
        subtitle="Critérios práticos do art. 104-A do CDC: proteção do Mínimo Existencial, teto de comprometimento, rateio proporcional entre bancos e visualização em Grafo para conciliação.",
        cta_title="Gere o Plano de 60 Meses + Excel Aberto + Grafo para Audiência",
        cta_desc="Cadastre a renda, essenciais e credores (ou importe direto do Lote para Escritórios em 1 clique) e saia com o rateio pari passu, minuta pronta e Grafo didático.",
        cta_btn="Abrir Módulo Superendividamento",
        cta_href="../../superendividamento/",
        cta_plan="pass24h",
        body_html="""
        <p>A <strong>Lei nº 14.181/2021 (Lei do Superendividamento)</strong> inseriu os arts. 104-A a 104-C no Código de Defesa do Consumidor, permitindo ao consumidor pessoa natural de boa-fé repactuar em bloco todas as dívidas de consumo em <strong>até 5 anos (60 meses)</strong>, preservando obrigatoriamente o seu <strong>Mínimo Existencial</strong>.</p>
        <h2>Estrutura Matemática de um Plano Homologável</h2>
        <ul>
          <li><strong>1. Apuração da Renda Líquida Real:</strong> rendimentos comprovados após descontos legais obrigatórios.</li>
          <li><strong>2. Blindagem do Mínimo Existencial:</strong> separação prévia das despesas indispensáveis de subsistência (moradia, alimentação, saúde, energia, água e transporte), respeitando o teto sustentável de comprometimento.</li>
          <li><strong>3. Carência Inicial (até 180 dias):</strong> prevista expressamente no art. 104-A, § 1º do CDC, garantindo fôlego imediato para a família se reorganizar.</li>
          <li><strong>4. Rateio Proporcional (Pari Passu):</strong> cada credor recebe exatamente sua fração percentual sobre o passivo consolidado — demonstrando imparcialidade total e facilitando a homologação na audiência global de conciliação.</li>
        </ul>
        <div class="guide-callout">
          <strong>Dica de Audiência:</strong> apresentar um <strong>Grafo Visual do Orçamento Familiar</strong> (Renda → Mínimo Existencial Blindado + Teto Legal → Rateio entre Credores) reduz drasticamente o atrito na audiência de conciliação, pois o conciliador, o juiz e os prepostos dos bancos compreendem a viabilidade do plano em segundos.
        </div>
        """,
        faqs=[
            ("Quais dívidas entram no plano da Lei 14.181/2021?", "Entram dívidas de consumo (empréstimos pessoais, consignados, cartões de crédito, cheque especial, carnês e contas de consumo), excluídas dívidas com garantia real, financiamento imobiliário, crédito rural e dívidas contraídas mediante fraude ou má-fé."),
            ("Posso revisar juros abusivos antes de montar o plano de 60 meses?", "Sim! No VERITAXA, o módulo Lote para Escritórios audita primeiro todos os contratos contra a média do BACEN e envia os saldos já revisados com 1 clique para o Plano de 60 meses."),
        ],
    ),
    GuideSpec(
        slug="tabela-taxa-media-bacen-veiculos-cdc-25471-capital-giro",
        tag="Tabelas Oficiais BACEN • Veículos, PJ & Imobiliário",
        title="Tabela Taxa Média BACEN Veículos CDC (25471), Capital de Giro PJ (25442) e SFH (25498) [2017–2026] — VERITAXA",
        meta_desc="Consulte as séries oficiais do Banco Central para Financiamento de Veículos (SGS 25471), Capital de Giro PJ > 365 dias (SGS 25442) e Imobiliário SFH (SGS 25498) de 2017 a 2026.",
        h1="Tabela Histórica Oficial BACEN — Financiamento de Veículos (CDC), Capital de Giro PJ e Imobiliário SFH",
        subtitle="Séries públicas oficiais 25471, 25442 e 25498 do Banco Central do Brasil (2017–2026) para auditorias revisionais de contratos automotivos, empresariais e habitacionais.",
        cta_title="Audite Vários Contratos de Uma Vez com o Lote para Escritórios",
        cta_desc="Suba múltiplos PDFs de CCBs ou carteira CSV, cruze todos automaticamente com o Banco Central e gere Excel Consolidado, Grafo da Carteira e Petição Inicial Integrada.",
        cta_btn="Conhecer Lote para Escritórios",
        cta_href="../../revisao-em-lote/",
        cta_plan="pro_lote",
        bacen_table_series=(
            ("veiculos_pf", "Aquisição de Veículos Pessoa Física — CDC"),
            ("capital_giro_acima_365", "Capital de Giro Empresarial PJ — Prazo Superior a 365 Dias"),
            ("imobiliario_sfh", "Financiamento Imobiliário com Taxas Reguladas — SFH"),
        ),
        body_html="""
        <p>Além dos empréstimos consignados, grandes teses revisionais envolvem <strong>financiamentos de veículos (CDC)</strong>, <strong>Cédulas de Crédito Bancário (CCBs) de Capital de Giro empresarial</strong> e <strong>contratos imobiliários (SFH/SFI)</strong>. Em todos esses segmentos, o Banco Central publica séries mensais específicas que servem como régua objetiva para apuração de eventual onerosidade excessiva.</p>
        <div class="guide-callout">
          <strong>Estratégia para Escritórios:</strong> empresas e consumidores frequentemente possuem 3 a 8 contratos ativos simultaneamente (veículo + capital de giro + consignado + cartões). Auditar a carteira inteira em lote revela rapidamente quais contratos concentram a maior economia e o maior indébito.
        </div>
        """,
        faqs=[
            ("Qual a série BACEN para financiamento de veículos pessoa física?", "É a Série Oficial SGS 25471 (Taxa média mensal de juros — Pessoas físicas — Aquisição de veículos)."),
            ("Qual a série BACEN para Capital de Giro PJ acima de 365 dias?", "É a Série Oficial SGS 25442 (e para operações até 365 dias utiliza-se a Série SGS 25441)."),
        ],
    ),
]


def render_guides_hub(base_url: str, gsc_token: str, nav_links_html: str, footer_html: str) -> str:
    canonical = f"{base_url}/guias/"
    year = datetime.now(timezone.utc).year
    cards = "\n".join(
        f"""<article class="edu-module-card">
          <div>
            <span class="edu-module-tag {'gold' if 'Impugnação' in g.h1 or 'Consignado' in g.h1 else ''}">{g.tag}</span>
            <h3>{g.h1}</h3>
            <p>{g.subtitle}</p>
          </div>
          <a class="edu-module-link" href="{g.slug}/">Ler guia técnico completo &rarr;</a>
        </article>"""
        for g in GUIDES
    )
    ld = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": "Guias Técnicos & Tabelas Históricas Oficiais do BACEN — VERITAXA",
        "url": canonical,
        "description": "Biblioteca jurídica e pericial com tabelas oficiais do Banco Central (2017–2026) e guias práticos sobre Impugnação de Cálculos, RMC/RCC, Seguro Prestamista e Superendividamento.",
    }
    page_cfg = json.dumps({"lang": "pt", "isEducational": True, "assetBase": "../assets/"})
    return f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="google-site-verification" content="{gsc_token}">
  <title>Guias Técnicos de Perícia Bancária &amp; Tabelas Oficiais BACEN [2017–2026] — VERITAXA</title>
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
  <link rel="stylesheet" href="../assets/style.css">
  <script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand" href="../index.html">
        <div class="brand-mark">V</div>
        <div><span class="brand-name">VERITAXA</span><span class="brand-sub">Suíte Jurídico-Pericial Bancária</span></div>
      </a>
      <nav class="nav-links" aria-label="Navegação principal">
        {nav_links_html}
        <button id="vtxTopLicenseBtn" type="button" class="license-topbar-pill">&#128274; Acesso / Código VTX</button>
      </nav>
    </div>
  </header>

  <section class="edu-hero">
    <div class="edu-hero-inner">
      <div class="hero-badge">Biblioteca Jurídico-Pericial • Séries Oficiais BACEN 2017–2026</div>
      <h1>Guias Técnicos &amp; Tabelas Oficiais do Banco Central</h1>
      <p>Referência prática para advogados, peritos e escritórios bancários: tabelas históricas oficiais da API SGS do BACEN, metodologia do art. 525 do CPC, efeito cascata de tarifas (STJ), RMC/RCC e Lei do Superendividamento.</p>
    </div>
  </section>

  <main class="edu-container">
    <div class="edu-modules-grid">{cards}</div>
    <section class="edu-cta-banner" style="margin-top:46px;">
      <h2>Precisa Auditar um Caso Real Hoje com Precisão Pericial?</h2>
      <p>Acesse a suíte completa do VERITAXA PRO com liberação automática em 2 segundos via Pix ou Cartão — Excel aberto, Grafos Interativos e peças prontas.</p>
      <div class="btn-row" style="justify-content:center;">
        <button id="btnEduOpenPlans" type="button" class="btn btn-gold">Ver Planos &amp; Liberar Acesso</button>
        <a href="../como-funciona/" class="btn btn-outline" style="background:rgba(255,255,255,0.08);color:#fff;border-color:rgba(255,255,255,0.28);text-decoration:none;">Ver Como Funciona (Grafos)</a>
      </div>
      <div class="edu-support-note">Dúvidas? <a href="mailto:peritojudicialfinanceiro@gmail.com">peritojudicialfinanceiro@gmail.com</a> &bull; <a href="https://wa.me/5561983555185?text=Ol%C3%A1%2C%20tenho%20uma%20d%C3%BAvida%20sobre%20o%20VERITAXA." target="_blank" rel="noopener noreferrer">WhatsApp: (61) 98355-5185</a></div>
    </section>
  </main>

  {footer_html}
  <script>window.VERITAXA_PAGE = {page_cfg};</script>
  <script src="../assets/app.js"></script>
</body>
</html>
"""


def render_single_guide(
    spec: GuideSpec,
    root_dir: Path,
    base_url: str,
    gsc_token: str,
    nav_links_html: str,
    footer_html: str,
) -> str:
    canonical = f"{base_url}/guias/{spec.slug}/"
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    series_data = _load_bacen_snapshot(root_dir) if spec.bacen_table_series else {}
    tables_html = _build_bacen_history_tables_html(series_data, spec.bacen_table_series)
    faqs_html = "\n".join(
        f'<div class="faq-item"><div class="faq-q">{q}</div><p class="faq-a">{a}</p></div>'
        for q, a in spec.faqs
    )
    related_links = "".join(
        f'<a href="../{g.slug}/">{g.h1[:54]}{"..." if len(g.h1) > 54 else ""}</a>'
        for g in GUIDES if g.slug != spec.slug
    )
    article_ld = {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": spec.h1,
        "description": spec.meta_desc,
        "url": canonical,
        "datePublished": today,
        "dateModified": today,
        "image": OG_IMAGE_URL,
        "publisher": {"@type": "Organization", "name": "VERITAXA PRO", "url": f"{base_url}/"},
    }
    bread_ld = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Início", "item": f"{base_url}/"},
            {"@type": "ListItem", "position": 2, "name": "Guias Técnicos", "item": f"{base_url}/guias/"},
            {"@type": "ListItem", "position": 3, "name": spec.h1, "item": canonical},
        ],
    }
    faq_ld = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in spec.faqs],
    }
    page_cfg = json.dumps({"lang": "pt", "isEducational": True, "assetBase": "../../assets/"})

    return f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="google-site-verification" content="{gsc_token}">
  <title>{spec.title}</title>
  <meta name="description" content="{spec.meta_desc}">
  <link rel="canonical" href="{canonical}">
  <meta property="og:title" content="{spec.title}">
  <meta property="og:description" content="{spec.meta_desc}">
  <meta property="og:type" content="article">
  <meta property="og:url" content="{canonical}">
  <meta property="og:image" content="{OG_IMAGE_URL}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="{OG_IMAGE_URL}">
  <link rel="stylesheet" href="../../assets/style.css">
  <script type="application/ld+json">{json.dumps(article_ld, ensure_ascii=False)}</script>
  <script type="application/ld+json">{json.dumps(bread_ld, ensure_ascii=False)}</script>
  <script type="application/ld+json">{json.dumps(faq_ld, ensure_ascii=False)}</script>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand" href="../../index.html">
        <div class="brand-mark">V</div>
        <div><span class="brand-name">VERITAXA</span><span class="brand-sub">Suíte Jurídico-Pericial Bancária</span></div>
      </a>
      <nav class="nav-links" aria-label="Navegação principal">
        {nav_links_html}
        <button id="vtxTopLicenseBtn" type="button" class="license-topbar-pill">&#128274; Acesso / Código VTX</button>
      </nav>
    </div>
  </header>

  <section class="hero">
    <div class="hero-inner">
      <div class="hero-badge">{spec.tag}</div>
      <h1>{spec.h1}</h1>
      <p>{spec.subtitle}</p>
    </div>
  </section>

  <main class="edu-container" style="padding-top:32px;">
    <article class="guide-article">
      <nav class="guide-breadcrumb" aria-label="Breadcrumb">
        <a href="../../index.html">Início</a><span>&rsaquo;</span>
        <a href="../index.html">Guias Técnicos</a><span>&rsaquo;</span>
        <span>{spec.tag}</span>
      </nav>

      {spec.body_html}
      {tables_html}

      <div class="guide-cta-inline">
        <div>
          <h3>{spec.cta_title}</h3>
          <p>{spec.cta_desc}</p>
        </div>
        <div class="btn-row">
          <a href="{spec.cta_href}" class="btn btn-gold" style="text-decoration:none;">{spec.cta_btn}</a>
          <button id="btnEduOpenPlans" type="button" class="btn btn-outline" style="background:rgba(255,255,255,0.08);color:#fff;border-color:rgba(255,255,255,0.3);">Ver Planos (Pix 2s)</button>
        </div>
      </div>

      <h2>Perguntas Frequentes</h2>
      {faqs_html}

      <div class="seo-guides-strip">
        <strong style="font-size:12.5px;color:#526377;">Outros Guias &amp; Tabelas:</strong>
        <a href="../index.html">Todos os Guias</a>
        {related_links}
      </div>
    </article>
  </main>

  {footer_html}
  <script>window.VERITAXA_PAGE = {page_cfg};</script>
  <script src="../../assets/app.js"></script>
</body>
</html>
"""
