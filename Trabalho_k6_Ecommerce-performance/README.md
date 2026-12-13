# Testes K6 — E-commerce Performance Lab

Projeto de testes de performance para a [E-commerce Performance Lab API](https://github.com/tiagotaq/ecommerce_performance_lab_api). Os cenários exercitam catálogo, busca, estoque, autenticação e cadastro de usuários.

## Pré-requisitos

- K6 instalado ([guia oficial](https://grafana.com/docs/k6/latest/set-up/install-k6/)).
- API em execução em `http://localhost:3000` ou URL fornecida em `BASE_URL`.

A API de laboratório usa armazenamento em memória e fornece o usuário de demonstração `admin@ecommerce.local` / `123456`. Se ainda não estiver iniciada, siga as instruções do repositório da API. Verifique a disponibilidade antes do teste:

```bash
curl http://localhost:3000/status
```

## Executar

Na raiz deste projeto:

```bash
# Modelo fechado: quantidade de VUs sobe, permanece e desce (stages)
k6 run tests/closed-model.js

# Modelo aberto: taxa de chegada de iterações sobe, permanece e desce
k6 run tests/open-model.js
```

Exemplo com configurações próprias:

```bash
k6 run -e BASE_URL=http://localhost:3000 \
  -e LOGIN_EMAIL=admin@ecommerce.local -e LOGIN_PASSWORD=123456 \
  -e THINK_TIME=1 -e VUS=5 -e RAMP_UP=30s -e HOLD=1m -e RAMP_DOWN=30s \
  tests/closed-model.js

k6 run -e BASE_URL=http://localhost:3000 \
  -e START_RATE=1 -e TARGET_RATE=5 -e TIME_UNIT=1s \
  -e PRE_ALLOCATED_VUS=5 -e MAX_VUS=20 \
  tests/open-model.js
```

As durações aceitam unidades do K6 (`s`, `m`). Execute os comandos a partir da raiz do projeto, pois `src/data.js` abre o arquivo de massa em `data/search-cases.json`. Variáveis omitidas usam os padrões documentados nos scripts. Ajuste a carga ao ambiente: cadastro cria dados novos e a API é intencionalmente mantida em memória.

| Variável | Cenário | Padrão | Uso |
|---|---|---:|---|
| `BASE_URL` | Ambos | `http://localhost:3000` | URL base da API |
| `LOGIN_EMAIL` / `LOGIN_PASSWORD` | Ambos | credenciais de demonstração | Login executado no `setup()` |
| `THINK_TIME` | Ambos | `1` | Pausa em segundos entre etapas; `0` desativa |
| `HTTP_TIMEOUT` | Ambos | `30s` | Timeout das requests |
| `VUS` | Fechado | `5` | VUs simultâneos no pico |
| `RAMP_UP` / `HOLD` / `RAMP_DOWN` | Ambos | `30s` / `1m` / `30s` | Duração das etapas dos stages |
| `START_RATE` / `TARGET_RATE` | Aberto | `1` / `2` | Iterações iniciadas por `TIME_UNIT` |
| `TIME_UNIT` | Aberto | `1s` | Unidade da taxa de chegada |
| `PRE_ALLOCATED_VUS` / `MAX_VUS` | Aberto | `10` / `30` | Capacidade de VUs do executor de taxa |

Os mesmos scripts podem ser chamados via `npm run test:closed` e `npm run test:open` (a partir da raiz).

## Estrutura

```text
.
├── data/search-cases.json       # Massa externa para busca
├── src/
│   ├── client.js                # Login do setup e chamadas HTTP comuns
│   ├── config.js                # Variáveis de ambiente e thresholds
│   ├── data.js                  # SharedArray (data-driven)
│   ├── flow.js                  # Fluxo modular compartilhado pelos cenários
│   └── metrics.js               # Métricas customizadas
└── tests/
    ├── closed-model.js          # Carga baseada em VUs
    └── open-model.js            # Carga baseada em throughput
```

## Onde cada conceito foi aplicado

1. **Ramp-up e ramp-down (stages):** `tests/closed-model.js` usa `stages` para começar com zero VUs, aumentar até a carga-alvo, mantê-la e reduzir até zero. `tests/open-model.js` aplica o mesmo perfil de subida/manutenção/descida com `ramping-arrival-rate`.
2. **Think time (`sleep`):** `src/flow.js` pausa entre as etapas do fluxo. O tempo é controlado por `THINK_TIME` (segundos; padrão `1`) e pode ser zerado para uma execução sem pausa.
3. **Checks:** os módulos verificam códigos HTTP, token, estrutura das respostas, paginação e sucesso do cadastro com `check()`. Falhas incrementam também a métrica de negócio.
4. **Thresholds:** `src/config.js` declara limites de latência (`http_req_duration`), falhas HTTP e sucesso de negócio. O K6 marca a execução como falha se eles não forem atendidos.
5. **Geração dinâmica de dados únicos:** `src/flow.js` monta nome e e-mail de cada cadastro com timestamp, VU, iteração e componente aleatório; a API recebe `POST /auth/register`. Assim não há reutilização intencional do mesmo e-mail entre iterações.
6. **Reaproveitamento de dados de outra request:** `src/client.js` faz login e extrai `token` da resposta. `setup()` retorna esse token aos VUs e `src/flow.js` o envia no header `Authorization: Bearer ...` em `/auth/me` e `/cart`.
7. **Variáveis de ambiente:** URL, credenciais, tempo de think time e parâmetros de carga podem ser passados com `-e NOME=valor` ao K6. Defaults e validações estão em `src/config.js` e nos scripts de cenário.
8. **Massa de dados externa com SharedArray (Data Driven Test):** `data/search-cases.json` contém os termos consultados. `src/data.js` carrega o JSON em `SharedArray` no contexto de inicialização; cada iteração seleciona um caso e consulta `/search/products`.
9. **Função `setup`:** ambos os scripts exportam `setup()`. Ela testa a API, autentica uma vez antes das iterações e disponibiliza token e ID de produto ao fluxo.
10. **Métricas customizadas:** `src/metrics.js` cria `Trend` de duração do fluxo, `Rate` de sucesso de negócio e `Counter` de cadastros criados. O fluxo registra amostras e `src/config.js` define threshold para a taxa de sucesso.
11. **Modelo fechado (quantidade de VUs):** `tests/closed-model.js` usa o executor `ramping-vus`; o número de usuários virtuais simultâneos é a variável `VUS`.
12. **Modelo aberto (throughput):** `tests/open-model.js` usa `ramping-arrival-rate`, controlando iterações iniciadas por unidade de tempo (`START_RATE`, `TARGET_RATE`, `TIME_UNIT`) e capacidade de VUs pré-alocada.
13. **Modularização:** responsabilidades são separadas entre configuração, dados, cliente HTTP, métricas e fluxo funcional. Os dois modelos importam e executam o mesmo fluxo em `src/flow.js`, permitindo comparar modelos com a mesma carga funcional.

## Observações

- Execute apenas um modelo por vez para facilitar a comparação dos resultados.
- A API aplica latências e erros artificiais em alguns endpoints; thresholds podem precisar ser calibrados ao perfil/ambiente avaliado, mas não são removidos silenciosamente.
- Os cadastros são persistidos apenas na memória da API em execução. Reinicie a API para voltar ao estado inicial.
- O projeto de testes não altera o código da API.
