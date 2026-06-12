# Proposal: add-barrels-lint-guard

## Why

HR-BARRELS-001/002 son hoy reglas advisory cuyo único enforcement es el juicio del agente — y falló: se introdujeron deep-path imports en `@api/o-auth/flows` los días 7–9 de junio, *después* de que la regla existiera (3 de junio). La propia regla anticipa la solución en sus *Anchor patterns*: "un futuro guard (lint) debe vigilar". Este cambio materializa ese guard y barre las violaciones existentes para que aterrice en verde — un guard que nace avisando sobre deuda heredada entrena a todos a ignorarlo.

## What Changes

- **Nuevo script** `scripts/harness-rules/lint-barrels.ts` (+ alias `pnpm hr:lint-barrels`): lint determinista de la disciplina de barrels.
  - Discriminante por **unidad gobernada**: resuelve cada specifier (alias de tsconfig **y relativos**) a path absoluto y compara `unidad(origen)` vs `unidad(destino)`. Unidades: `<bc>/<module>` en `@api|@app|@bridges`, `modules/<module>` en `@aurora`, `bounded-contexts/<bc>/<module>` en frontend. Destino sin unidad (ficheros de raíz de BC/alias: `x.module.ts`, seeds, seeders, `@api/graphql`, `@aurora/services/*`) → legítimo sin whitelist.
  - Escanea imports/exports **y argumentos string de `jest.mock(...)`** (un mock cuyo specifier diverge del import es un bug silencioso).
  - Chequeos estructurales de HR-BARRELS-002: barrel de módulo `@bridges` sin re-exports de adapters; `…/adapters` solo desde composition roots; sin barrels de BC.
  - Exit codes mapeados a la severidad del catálogo: violación de regla `blocking` → exit 1; solo `informational` → exit 2; limpio → 0 (misma semántica que `hr:validate`).
  - Ficheros `@aurora-catalyst-generated` se reportan en sección aparte (informativa, nunca exit 1): si el generador emite deep-paths, el fix pertenece al CLI, no al fichero.
  - Dos modos: lista de ficheros por args (incremental) y sin args (full project, backend + frontend).
- **Tres consumidores** del mismo script:
  - Hook `PostToolUse` (Write|Edit|MultiEdit) en `.claude/settings.json` + `.claude/hooks/`: lint del fichero recién escrito; `decision: "block"` solo ante violación `blocking` (002), `additionalContext` para `informational` (001).
  - `pre-commit` (Husky): lint de los `.ts` staged, siguiendo el patrón existente del hook.
  - Modo full para CI/auditoría manual.
- **Barrido de violaciones existentes** (todas en código manual, cero generados):
  - Backend: 5 specifiers deep-path (~26 sitios de import): 3 services de o-auth (`access-token`/`credential`/`refresh-token` create services), `resolve-authentication-mode` y `mailer-smtp-transport.service` — todos con barrel ya disponible.
  - Frontend: ~10–12 sitios del caso 8 (imports relativos cross-módulo a `data-access/*`, `*.columns`, `*.graphql` en `bounded-contexts/iam|o-auth`) + exposición de esos símbolos en los `index.ts` de módulo que no los exporten (caso 4).
- **Catálogo**: citar el script en `### Implementa` de `cliter/harness-rules/barrels.md` (edición permitida, no semántica) y añadir el alias a la tabla de comandos si procede.

## Capabilities

### New Capabilities

- `barrels-lint-guard`: lint determinista que materializa los anchor patterns de HR-BARRELS-001/002 — discriminante por unidad gobernada sobre imports, exports y `jest.mock`, chequeos estructurales de `@bridges`, severidad leída del catálogo, modos incremental/full y tres superficies de consumo (PostToolUse, pre-commit, CI).

### Modified Capabilities

(ninguna — `harness-rules-catalog` no cambia de requisitos: el formato del catálogo y sus índices quedan intactos; solo se cita el nuevo guard en `### Implementa`, edición no semántica permitida)

## Business rules affected

None — el barrido cambia exclusivamente la *forma* de los imports (specifier barrel vs deep-path); ningún comportamiento de dominio de `o-auth`, `iam` ni `hub` se altera, y el guard es tooling de harness, fuera del alcance del catálogo de negocio.

## Harness rules applicable

| Regla | Severidad | Declaración | Justificación |
| --- | --- | --- | --- |
| HR-BARRELS-001 | informational | **COMPLY** | El cambio implementa su guard y migra todos los deep-paths existentes al barrel (casos 3→1 y 4 de su matriz). |
| HR-BARRELS-002 | blocking | **COMPLY** | El guard codifica sus 3 anchor patterns; el barrido no toca barrels de `@bridges` (censo: sin violaciones allí). |
| HR-CODEGEN-001 | blocking | **COMPLY** | Censo verificado: las violaciones viven solo en código manual. El guard reporta generados en sección aparte sin fallarlos; no se edita ningún `@aurora-catalyst-generated` en el barrido. |
| HR-MODGRAPH-001 | blocking | **COMPLY** | Matiz vigilado en design: el fix de `resolve-authentication-mode` debe elegir la superficie que NO arrastre `AuthenticationModule` al consumidor (sub-barrel si procede, caso 2 de HR-BARRELS-001). |
| HR-MODULES-001 | blocking | **COMPLY** | No cambia ningún registro de módulo; el barrido solo toca specifiers de import. |
| HR-FLOWS-001 | blocking | **COMPLY** | Los ficheros de flows se tocan solo en la forma del import; estructura y dispatch intactos. |
| HR-BRIDGES-001 | blocking | **COMPLY** | No se introduce ningún import cross-BC; la forma barrel nunca legitima cruzar fronteras (la regla lo recalca). |
| HR-PORTS-001 | blocking | **COMPLY** | `@aurora` se toca solo en forma de imports y posibles re-exports de barrel; ningún port/adapter cambia. |
| HR-ACL-001 | blocking | **COMPLY** | Sin double casts; el script es tooling en `scripts/`, fuera de su superficie. |
| HR-MODES-001 | informational | **COMPLY** | Trabajo de framework mode: tooling reusable para desarrolladores + agente. |

## Impact

- **Código nuevo**: `scripts/harness-rules/lint-barrels.ts` (+ tests), `.claude/hooks/lint-barrels.ts` (adaptador PostToolUse fino), entrada en `package.json` raíz.
- **Modificado**: `.husky/pre-commit` (nuevo bloque staged-lint), `.claude/settings.json` (hook PostToolUse adicional), `cliter/harness-rules/barrels.md` (`### Implementa`).
- **Barrido**: ~26 sitios backend en `@app/o-auth/flows/**`, `@api/iam/**`, `@aurora/**` (consumers de los 5 specifiers) + ~10–12 sitios frontend en `bounded-contexts/iam|o-auth/**` + los `index.ts` de módulo que necesiten exponer símbolos (caso 4). Specs afectados migran `jest.mock` junto al import (lección del fix de `o-auth-logout`).
- **Sin dependencias nuevas**: fs + paths de tsconfig bastan (ni ts-morph).
- **Riesgo principal**: specs frontend/backend que carguen más módulos vía barrel (cadenas ESM en ts-jest) — mitigado por la experiencia del fix previo (96/96 verde) y porque los tests son gate de cada task del barrido.
