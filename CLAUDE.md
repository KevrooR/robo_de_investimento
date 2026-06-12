# CLAUDE.md — InvestBot AI

## Visão Geral

Sistema de análise fundamentalista de ações B3 com filtros baseados em estratégias de investidores consagrados e análise por IA local (Ollama).

## Estrutura do Projeto

```
robo_de_investimento/
├── server/          # Backend Node.js + Express + TypeScript
│   └── src/
│       ├── routes/       # Endpoints da API
│       ├── services/     # Lógica de negócio (scraping, news, AI)
│       ├── strategies/   # Filtros fundamentalistas
│       ├── middleware/   # Rate limiting, error handler
│       └── types/        # Interfaces TypeScript
├── client/          # Frontend React + Vite + TypeScript
│   └── src/
│       ├── components/   # Componentes React
│       ├── pages/        # Páginas (Dashboard)
│       ├── services/     # Chamadas à API
│       └── types/        # Interfaces TypeScript
└── *.py             # Scripts Python legados (referência)
```

## Comandos

```bash
# Instalar tudo
npm install

# Desenvolvimento (server + client em paralelo)
npm run dev

# Build de produção
npm run build

# Somente server
npm run dev -w server

# Somente client
npm run dev -w client
```

## Variáveis de Ambiente

Copie `.env.example` para `server/.env` e preencha:

| Variável         | Obrigatória | Descrição                                     |
|------------------|-------------|-----------------------------------------------|
| `PORT`           | Não         | Porta do servidor (padrão: 3001)              |
| `ALLOWED_ORIGINS`| Não         | URL do frontend para CORS                     |
| `OLLAMA_URL`     | Sim         | URL do Ollama (padrão: http://localhost:11434)|
| `OLLAMA_MODEL`   | Não         | Modelo LLM (padrão: llama3:latest)            |
| `BRAPI_TOKEN`    | Não         | Token gratuito do brapi.dev para cotações     |

## API Endpoints

| Método | Rota                              | Descrição                          |
|--------|-----------------------------------|------------------------------------|
| GET    | `/api/stocks`                     | Lista todas as ações do Fundamentus|
| GET    | `/api/stocks/:ticker`             | Detalhes + cotação de uma ação     |
| GET    | `/api/strategies`                 | Lista as 5 estratégias disponíveis |
| GET    | `/api/strategies/:name/filter`    | Filtra ações pela estratégia       |
| GET    | `/api/analysis/status`            | Status do Ollama                   |
| POST   | `/api/analysis`                   | Gera análise AI para uma ação      |
| GET    | `/api/news`                       | Notícias gerais do mercado         |
| GET    | `/api/news/:ticker`               | Notícias específicas de uma ação   |
| GET    | `/api/health`                     | Health check                       |

## Fontes de Dados

- **Fundamentus** (`fundamentus.com.br`) — dados fundamentalistas de todas as ações B3
- **brapi.dev** — cotações em tempo real, logo, dados de mercado
- **Google News RSS** — notícias por ticker e de mercado
- **InfoMoney RSS** — notícias financeiras brasileiras
- **Valor Econômico RSS** — notícias econômicas

## Estratégias Implementadas

| ID           | Investidor           | Filosofia Principal                    |
|--------------|----------------------|----------------------------------------|
| `graham`     | Benjamin Graham      | Margem de segurança — barganhas        |
| `greenblatt` | Joel Greenblatt      | Magic Formula — bom e barato           |
| `buffett`    | Warren Buffett       | Qualidade a preço justo                |
| `lynch`      | Peter Lynch          | GARP — crescimento a preço justo       |
| `fisher`     | Philip Fisher        | Crescimento extraordinário             |

## Segurança

- Todos os tickers são validados com regex `/^[A-Z]{4}\d{1,2}$/` antes de qualquer operação
- Rate limiting global: 60 req/min por IP
- Rate limiting para análise IA: 5 req/min por IP
- CORS restrito à origem configurada em `ALLOWED_ORIGINS`
- Helmet.js para headers de segurança HTTP
- Nenhum segredo commitado — use `.env` (está no .gitignore)
- `express.json({ limit: '512kb' })` previne payload bombing
- Inputs externos (RSS, scraping) não são refletidos sem sanitização

## Regras para Desenvolvimento

- Não adicionar `console.log` de debug em produção — use o logger centralizado
- Nunca expor `.env` ou credenciais no código
- Manter validação Zod em todas as rotas antes de processar dados
- O cache do Fundamentus tem TTL de 10 minutos — não aumentar sem motivo
- Análises de IA são limitadas a 5/min por IP — não remover esse rate limit
- O Python legado (`*.py`) é mantido apenas como referência, não usar em prod

## Pré-requisitos

- Node.js >= 20
- Ollama instalado e rodando com `llama3:latest` (ou outro modelo configurado)
- (Opcional) Token gratuito do brapi.dev
