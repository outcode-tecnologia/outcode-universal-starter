---

name: deploy-swarm
description: Padrão OutCode para empacotamento Docker multi-stage com oven/bun:1-alpine, gerenciamento seguro de secrets/environment, stack Docker Swarm com Traefik v3 (SSL Let's Encrypt) e validação por GET /health.
---

# Skill: Deploy Docker Swarm + Traefik v3

Use esta skill para configurar, revisar ou publicar serviços do monorepo em Docker Swarm seguindo o padrão de produção da OutCode.

---

## 1. Dockerfile Multi-Stage (`oven/bun:1-alpine`)

Todo serviço Bun empacotado para produção deve usar build **multi-stage** baseado exclusivamente em `oven/bun:1-alpine`:

1. **Stage `base` / `deps`:**
   - Base: `FROM oven/bun:1-alpine AS deps`
   - Copia `package.json`, `bun.lock` (ou `bun.lockb`) e os `package.json` dos workspaces necessários (`apps/<app>/package.json`, `packages/*/package.json`).
   - Instala dependências de forma determinística: `RUN bun install --frozen-lockfile --production` (ou instala tudo no stage de `build` e apenas produção no final).
2. **Stage `build`:**
   - Copia o código-fonte necessário e compila/empacota o app alvo via Bun (`bun run build` ou `bun build ... --target=bun`).
3. **Stage `runner` (Imagem final enxuta):**
   - Base: `FROM oven/bun:1-alpine AS runner`
   - Executa com usuário não-root (`USER bun`).
   - Copia apenas artefatos compilados, `node_modules` de produção e arquivos estritamente necessários.
   - Define `NODE_ENV=production` e expõe apenas a porta interna da aplicação (ex.: `3000`).
   - Inclui `HEALTHCHECK` apontando para `GET /health`.

---

## 2. Variáveis de Ambiente e Secrets (Proibido Hardcode)

- **Nunca** commite `.env`, tokens, chaves de banco (`DATABASE_URL`), chaves JWT ou `AI_API_KEY` na imagem Docker ou no `docker-stack.yml`.
- **Variáveis não sensíveis** (ex.: `NODE_ENV`, `PORT`, `AI_BASE_URL`, `AI_DEFAULT_MODEL`, `LOG_LEVEL`) vão em `environment:` no stack file.
- **Credenciais sensíveis** (ex.: `DATABASE_URL`, `JWT_SECRET`, `AI_API_KEY`) devem usar **Docker Secrets** (`secrets:` montados em `/run/secrets/<nome>` ou variáveis injetadas pelo orquestrador de deploy em tempo de execução, nunca hardcoded no Git).

---

## 3. Labels do Traefik v3 com SSL Let's Encrypt

No `docker-stack.yml` (seção `deploy.labels` do serviço exposto):

- Rede overlay externa compartilhada com o proxy reverso (ex.: `traefik-public`, `external: true`).
- Labels obrigatórias do **Traefik v3**:
  - `traefik.enable=true`
  - `traefik.swarm.network=traefik-public`
  - `traefik.http.routers.<servico>.rule=Host(\`api.seudominio.com\`)`
  - `traefik.http.routers.<servico>.entrypoints=websecure`
  - `traefik.http.routers.<servico>.tls=true`
  - `traefik.http.routers.<servico>.tls.certresolver=letsencrypt`
  - `traefik.http.services.<servico>.loadbalancer.server.port=3000`
- Para políticas de rolling update sem downtime:
  - `update_config.order: start-first`
  - `update_config.failure_action: rollback`

---

## 4. Validação Obrigatória via `GET /health`

Toda aplicação HTTP em `apps/api` (ou serviço web/worker com probe HTTP) deve expor `GET /health`:

- Retorna HTTP `200 OK` com payload JSON estruturado (ex.: `{ "status": "ok", "timestamp": "..." }`).
- Deve verificar dependências críticas (ex.: ping leve no banco via `checkDatabaseHealth()` em `apps/api/src/shared/db/`) quando aplicável, retornando `503` se indisponível.
- Configure no `docker-stack.yml` o `healthcheck` do serviço consultando `http://127.0.0.1:3000/health` (via `wget -qO-` ou `bun -e "fetch('http://127.0.0.1:3000/health').then(r=>process.exit(r.ok?0:1))"`), garantindo que o Swarm só direcione tráfego após o container responder `200 OK`.
- Após o deploy, valide externamente via HTTPS:

  ```bash
  curl -fsS https://api.seudominio.com/health
  ```
