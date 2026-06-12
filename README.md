# InvestBot AI

Sistema de análise fundamentalista de ações B3 com filtros baseados em estratégias de investidores consagrados e análise por IA local via **Ollama**.

## Funcionalidades

- **5 estratégias de filtro** baseadas em Benjamin Graham, Joel Greenblatt, Warren Buffett/Charlie Munger, Peter Lynch e Philip Fisher
- **Dados fundamentalistas** atualizados diretamente do Fundamentus
- **Cotações em tempo real** via brapi.dev
- **Análise por IA local** — usa Ollama (LLaMA 3, Mistral, etc.) rodando na sua máquina, sem custo e sem enviar dados para nuvem
- **Painel de notícias** com feeds de InfoMoney, Valor Econômico e Google News em tempo real
- **Interface web moderna** com tabela ordenável, filtro por ticker e modal de análise

## Stack

| Camada    | Tecnologias                                           |
|-----------|-------------------------------------------------------|
| Frontend  | React 18, TypeScript, Vite, Tailwind CSS, React Query |
| Backend   | Node.js, Express, TypeScript                          |
| IA        | Ollama (LLM local)                                    |
| Dados     | Fundamentus (scraping), brapi.dev (API)               |
| Notícias  | RSS — Google News, InfoMoney, Valor Econômico         |

## Pré-requisitos

- **Node.js** >= 20 — [nodejs.org](https://nodejs.org)
- **Ollama** — [ollama.ai](https://ollama.ai)

## Instalação

```bash
# 1. Clone o repositório
git clone <url-do-repo>
cd robo_de_investimento

# 2. Instale as dependências
npm install

# 3. Configure as variáveis de ambiente
cp .env.example server/.env
# Edite server/.env conforme necessário

# 4. Instale um modelo no Ollama (se ainda não tiver)
ollama pull llama3

# 5. Inicie em modo desenvolvimento
npm run dev
```

Acesse **http://localhost:5173** no navegador.

## Uso

1. **Selecione uma estratégia** clicando em um dos 5 cartões
2. A tabela exibe as ações que passaram nos critérios fundamentalistas
3. Clique em **"Analisar"** para gerar uma análise com IA para a ação escolhida
4. O painel de **notícias** atualiza automaticamente com as últimas notícias do mercado e da ação analisada

## Estratégias

### Benjamin Graham — Margem de Segurança
Busca barganhas: empresas sólidas negociadas bem abaixo do valor intrínseco.
- P/L < 15 e P/VP < 1,5
- Produto P/L × P/VP < 22,5
- Dívida < Patrimônio e Liquidez Corrente > 1,5

### Joel Greenblatt — Magic Formula
Combina qualidade (ROIC alto) com preço atrativo (EV/EBITDA baixo).
- ROIC > 15%
- EV/EBITDA entre 0 e 10

### Warren Buffett / Charlie Munger
Foco em qualidade: empresas excelentes com vantagem competitiva duradoura.
- ROE > 15% e ROIC > 12%
- Margem Líquida > 10%
- Crescimento de receita em 5 anos > 5%

### Peter Lynch — GARP
Growth at a Reasonable Price: alto crescimento com preço justo (PEG < 1).
- Crescimento 5 anos > 10%
- PEG Ratio < 1

### Philip Fisher — Crescimento
Empresas com crescimento extraordinário de receita e margens altas.
- Crescimento de receita 5 anos > 15%
- Margem Líquida > 10%

## Estrutura de Pastas

```
├── server/         # API Node.js + Express
│   └── src/
│       ├── routes/       # Endpoints REST
│       ├── services/     # Scraping, notícias, IA
│       ├── strategies/   # Filtros fundamentalistas
│       └── middleware/   # Segurança, rate limit
├── client/         # Frontend React
│   └── src/
│       ├── components/   # UI components
│       ├── pages/        # Dashboard
│       └── services/     # Chamadas à API
└── *.py            # Scripts Python (versão legada, referência)
```

## Aviso Legal

As informações apresentadas têm fins educacionais e de estudo. **Não constituem recomendação de investimento.** Consulte sempre um assessor financeiro habilitado antes de tomar decisões de investimento.
