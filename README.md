# gambit.gg ♟️

**O "OP.GG" para jogadores do Chess.com** — uma plataforma de Data Science e análise de partidas focada em transformar seu histórico do Chess.com em insights acionáveis sobre seus erros, padrões de jogo e evolução de Elo.

## Visão Geral

O **gambit.gg** consome a API pública do Chess.com, armazena suas partidas localmente em DuckDB, avalia posições com Stockfish e aplica modelos de Machine Learning (supervisionado e não supervisionado) para responder **por que** você ganha ou perde partidas.

### Principais Funcionalidades (MVP)
- **Ingestão via API Pública do Chess.com:** coleta automática do histórico mensal (PGNs, tempo por lance, aberturas ECO, rating e resultado) com cache local em DuckDB.
- **Raio-X por Fase do Jogo:** identifica onde você mais perde vantagem (*Abertura*, *Meio-jogo* ou *Final*).
- **Anatomia de Erros (*Blunders*):** classifica erros por apuro de tempo, falhas táticas imediatas ou desvios de abertura.
- **Detector de *Tilt* e Desempenho por Abertura:** analisa quedas de performance após sequências de derrotas e winrate por abertura (Brancas vs. Pretas).
- **Machine Learning + Explicabilidade:**
  - *Clustering* para agrupar padrões de erro e gerar **tags de perfil estilo OP.GG**.
  - Modelo supervisionado (**LightGBM + SHAP**) para prever probabilidade de *blunder* e explicar os principais fatores de risco no seu jogo.
- **Dashboard Interativo:** interface em Streamlit para explorar seu perfil e os 3 principais gargalos de estudo.

## Arquitetura

```mermaid
flowchart LR
    A["API Pública do Chess.com"] --> B["Cache Local (DuckDB)"]
    B --> C["Stockfish Local (Depth 10-12)"]
    C --> D["Feature Engineering + ML"]
    D --> E["Dashboard Estilo OP.GG (Streamlit)"]
```

## Estrutura do Projeto

```text
gambit-gg/
├── data/
│   ├── raw/                  # Dados brutos da API do Chess.com
│   └── processed/            # Banco DuckDB e datasets processados
├── notebooks/                # Exploração de dados (EDA) e experimentos de ML
├── src/
│   └── gambit_gg/
│       ├── config.py         # Configurações e caminhos do projeto
│       ├── ingestion/        # Cliente da API pública do Chess.com
│       ├── analysis/         # Avaliação com Stockfish, fases e detecção de blunders
│       ├── ml/               # Clustering de erros e modelo supervisionado + SHAP
│       └── app/              # Dashboard interativo em Streamlit
├── tests/                    # Testes automatizados
├── pyproject.toml            # Dependências e configuração do pacote Python
└── .env.example              # Variáveis de ambiente de exemplo
```

## Começando

```bash
# 1. Crie e ative um ambiente virtual
python -m venv .venv
.venv\Scripts\activate  # Windows

# 2. Instale o projeto em modo editável com dependências de desenvolvimento
pip install -e ".[dev]"

# 3. Configure suas variáveis de ambiente
copy .env.example .env

# 4. Sincronize suas partidas do Chess.com para o DuckDB local
python -m gambit_gg.ingestion.pipeline seu_usuario --max-games 100

# 5. Avalie suas partidas com Stockfish local
python -m gambit_gg.analysis.stockfish_eval seu_usuario --max-games 25 --depth 10

# 6. Rode a interface web estilo OP.GG (FastAPI + UI customizada)
uvicorn gambit_gg.web.server:app --reload
# Abra http://127.0.0.1:8000 no navegador
```

## Roadmap do MVP
- [x] Estrutura inicial do repositório e arquitetura
- [x] Pipeline de ingestão da API do Chess.com + cache em DuckDB
- [x] Motor de análise com Stockfish (fases do jogo, centipawn loss e apuro de tempo)
- [x] Métricas de abertura e detector de *tilt*
- [x] Modelos de ML (clustering de erros KMeans + LightGBM com SHAP)
- [x] Interface web customizada inspirada no OP.GG (FastAPI + HTML/CSS/Chart.js)
