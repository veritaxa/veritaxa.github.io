# VERITAXA PRO — Suíte Jurídico-Pericial Bancária, Impugnação de Cálculos (IA) & Grafos Forenses

Plataforma oficial ao vivo em **[https://veritaxa.pages.dev/](https://veritaxa.pages.dev/)** — 100% bilíngue (`PT-BR` / `EN`), matemática financeira determinística (zero alucinação), séries públicas oficiais do **Banco Central do Brasil (API SGS)**, visualização em **Grafos Forenses Interativos** e liberação self-service instantânea via Pix/Cartão.

## Módulos Principais da Suíte (6 Ferramentas + Guia Educacional + Biblioteca BACEN)
1. **[Impugnação Automática de Cálculos (IA Híbrida)](https://veritaxa.pages.dev/impugnacao-de-calculos/):** confronta Sentença × Laudo/Planilha Contrária (PDF local — LGPD), apura o **Excesso de Execução (art. 525, § 4º do CPC)** rubrica por rubrica e redige os tópicos da impugnação com rigor matemático + Excel aberto + Grafo de Divergências.
2. **[Revisão Bancária & Superendividamento em Lote para Escritórios](https://veritaxa.pages.dev/revisao-em-lote/):** auditoria simultânea de múltiplos PDFs de CCBs ou CSV contra as séries oficiais do BACEN, com Petição Inicial integrada ao lote, Grafo da Carteira e envio em 1 clique para o Plano de 60 meses.
3. **[Auditoria de Contratos Bancários & Séries Oficiais BACEN](https://veritaxa.pages.dev/consignado/):** TIR efetiva real sobre o líquido liberado, efeito cascata de Seguro Prestamista e tarifas (STJ Temas 972, 958 e 618), comparativo **Price × SAC × Gauss (MAJS)**, Excel de fórmulas abertas e Minuta + 8 Quesitos.
   - Páginas dedicadas: [Consignado INSS/Público/Privado](https://veritaxa.pages.dev/consignado/) • [Conversão RMC/RCC](https://veritaxa.pages.dev/rmc-rcc/) • [Financiamento de Veículos CDC](https://veritaxa.pages.dev/veiculos-cdc/) • [Capital de Giro PJ](https://veritaxa.pages.dev/capital-de-giro/) • [Imobiliário SFH/SFI](https://veritaxa.pages.dev/imobiliario/) • [Superendividamento 60m](https://veritaxa.pages.dev/superendividamento/).
4. **[Como Funciona (Guia Visual Educacional em Grafo)](https://veritaxa.pages.dev/como-funciona/):** explicação didática e interativa (PT-BR e [English](https://veritaxa.pages.dev/en/how-it-works/)) do ecossistema VERITAXA sem poluição visual.
5. **[Guias Técnicos & Tabelas Históricas Oficiais do BACEN (2017–2026)](https://veritaxa.pages.dev/guias/):**
   - [Tabela Taxa Média BACEN — Consignado INSS (25468), Público (25467) e Privado (25466)](https://veritaxa.pages.dev/guias/tabela-taxa-media-bacen-consignado-inss-25468/)
   - [Guia de Impugnação de Excesso de Execução (Art. 525, § 4º CPC)](https://veritaxa.pages.dev/guias/impugnacao-excesso-execucao-art-525-cpc/)
   - [Efeito Cascata do Seguro Prestamista (Tema 972 STJ) e Tarifas](https://veritaxa.pages.dev/guias/efeito-cascata-seguro-prestamista-tema-972-stj/)
   - [Revisão de RMC e RCC: Conversão em Consignado Tradicional](https://veritaxa.pages.dev/guias/revisao-rmc-rcc-cartao-consignado-calculo/)
   - [Plano de Superendividamento em 60 Meses (Art. 104-A CDC — Lei 14.181/2021)](https://veritaxa.pages.dev/guias/plano-superendividamento-60-meses-art-104a-cdc/)
   - [Tabela Taxa Média BACEN — Veículos CDC (25471), Capital de Giro PJ (25442) e SFH (25498)](https://veritaxa.pages.dev/guias/tabela-taxa-media-bacen-veiculos-cdc-25471-capital-giro/)

## Arquitetura & Qualidade
- **Frontend Estático Global (Cloudflare Pages):** 19 páginas HTML indexáveis, JSON-LD (`SoftwareApplication`, `Article`, `BreadcrumbList`, `FAQPage`), `og:image`, `sitemap.xml` e processamento de PDFs 100% client-side (LGPD).
- **Backend Serverless (Cloudflare Workers + KV):** checkout automático via Mercado Pago (Pix/Cartão), validação de licenças `VTX-...` assinadas em HMAC-SHA256 e redação jurídica híbrida com IA.
- **Dúvidas & Suporte:** `peritojudicialfinanceiro@gmail.com` • WhatsApp `(61) 98355-5185`.

## Comandos Locais
```powershell
# Reconstruir todas as 19 páginas SEO e tabelas oficiais do BACEN
.\.venv\Scripts\python.exe -m engine.build_site

# Rodar todos os testes automatizados (matemática, Excel com fórmulas, SEO, bilíngue e guias)
.\.venv\Scripts\python.exe -m pytest -v
```
