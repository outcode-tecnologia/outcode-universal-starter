# Handoff Protocol — Memória Viva do Projeto

> **Regra obrigatória (`AGENTS.md`):** Leia este arquivo integralmente ao iniciar qualquer sessão. Ao encerrar, atualize `CHANGELOG.md`, execute `./scripts/verify.sh` após sua última alteração e atualize este documento antes de commitar/versionar.

---

## Fase Atual

- **Projeto:** `outcode-universal-starter` (**v1.0.0** — Release Estável Publicada)
- **Perfil ativo:** `template-full` (workspaces `apps/api`, `apps/web`, `apps/mobile`, `packages/shared`, `packages/ai`)
- **Objetivo corrente:** Template documentado, versionado (`v1.0.0`), validado com `./scripts/verify.sh` e publicado com tag e release em `outcode-tecnologia/outcode-universal-starter`.

---

## Último Agente / Modelo

- **Agente:** Antigravity
- **Data / Hora:** 2026-11-26 20:44 (-03:00)

---

## Status do `./scripts/verify.sh`

- **Status:** `PASSOU (100% VERDE)`
- **Última execução:** `./scripts/verify.sh` validado na versão `1.0.0`.

---

## Últimas Alterações Realizadas

- Criado `CHANGELOG.md` documentando integralmente a versão `[1.0.0]` no padrão Keep a Changelog + SemVer.
- Atualizado `package.json` raiz para `"version": "1.0.0"`.
- Atualizada a Seção 10 do `AGENTS.md` tornando obrigatório o versionamento SemVer (`package.json` + `CHANGELOG.md` + tag `vX.Y.Z`), documentação completa e push no GitHub em toda entrega.
- Mantidas todas as correções de segurança P0/P1 (`requireTenantAuth` via HMAC-SHA256, `DrizzleExampleRepository`, `--dry-run`/`--force` no `scripts/init.ts`, e bloqueio sem fallback silencioso no `scripts/setup-env.sh`).

---

## Próximos Passos Recomendados

1. Para novos produtos, clonar `outcode-tecnologia/outcode-universal-starter` (`git clone --depth=1`), rodar `./scripts/setup-env.sh` e usar `.agents/skills/project-discovery/SKILL.md` + `bun run init`.
2. Para evoluções do próprio starter, sempre atualizar `CHANGELOG.md`, incrementar a versão SemVer em `package.json`, validar com `./scripts/verify.sh` e publicar nova tag `vX.Y.Z` no GitHub.
