# Design: add-barrels-lint-guard

## Context

HR-BARRELS-001 (informational) y HR-BARRELS-002 (blocking) gobiernan la forma de los imports (barrel vs deep-path) y el contenido de los barrels de `@bridges`. Hoy son advisory: sin campo `detect`, su único enforcement es el juicio del agente, que ya falló (deep-paths del 7–9 jun, posteriores a la regla). Los *Anchor patterns* de ambas reglas especifican el lint que falta.

Estado medido (censo con prototipo, sesión 2026-06-11):

- Backend: 105 specifiers gobernados; 5 en violación real → 3 services de o-auth token (~18 sitios, todos en `@app/o-auth/flows`), `resolve-authentication-mode` (1 sitio: `get-jwks.handler`) y `mailer-smtp-transport.service` (1 sitio: `@config/mailer/mailer-transport.module`).
- Frontend: 21 imports relativos que escapan de su módulo; ~10–12 son violaciones reales del caso 8; el resto apunta a `layout/` (sin unidad) o vuelve al mismo módulo.
- Cero violaciones en ficheros generados; el CLI no emite deep-paths.
- Verificado: el barrel raíz de `@aurora/modules/authentication` re-exporta `authentication.module` y `infrastructure/guards` → importarlo desde `@app` arrastraría el módulo (riesgo HR-MODGRAPH-001). El barrel de `mailer` no expone el transport service.

Infra existente que condiciona el diseño: patrón de scripts `scripts/harness-rules/*` con `_catalog-runtime` compartido y exit codes 0/1/2; pre-commit Husky con función `run_catalog` por catálogo; hooks Claude en `.claude/hooks/*.ts` vía `npx tsx`; índice `cliter/harness-rules-index.json` con `byId[id].severity`; frontend sin ESLint; alias frontend `@aurora` exacto (caso 9 se autovigila por compilación).

## Goals / Non-Goals

**Goals:**

- Lint determinista que materializa los anchor patterns de HR-BARRELS-001/002, con cero falsos positivos sobre el censo actual (los 12 "falsos deep" del prototipo plano deben clasificarse legítimos sin whitelist).
- Un único discriminante consumido por tres superficies: PostToolUse (por-fichero), pre-commit (staged), full (CI/auditoría).
- Severidad y estado leídos del catálogo (índice), nunca hardcodeados: si mañana la 001 pasa a blocking, el guard cambia de comportamiento sin tocar código.
- Barrido completo: el guard aterriza con exit 0 en `main`.

**Non-Goals:**

- Regla ESLint custom (futuro consumidor posible del mismo core; frontend ni siquiera tiene ESLint hoy).
- Modo auto-fix (el guard reporta; corregir es decisión humana/del agente).
- Análisis del grafo de módulos NestJS (eso es HR-MODGRAPH-001; este guard mira specifiers, no providers).
- Cambios en `aurora-catalyst-cli` (censo: no emite deep-paths).
- Política general de contenido de barrels más allá de los 3 anchor patterns de la 002.

## Decisions

### D1 — Script tsx standalone como única fuente de verdad (vs ESLint custom vs extender el content-guard HR)

`scripts/harness-rules/lint-barrels.ts` + alias `pnpm hr:lint-barrels`. Razones: sigue el patrón `hr:*` ya establecido; cubre backend y frontend sin bootstrap de ESLint en frontend; cero dependencias nuevas (fs + `tsconfig paths`); los otros candidatos quedan como futuros consumidores del mismo core, no como dueños del discriminante. Extender el `detect` del content-guard se descartó: es regex puro y el discriminante necesita filesystem; además bloquear en PreToolUse una regla `informational` contradiría su severidad.

### D2 — Discriminante por unidad gobernada (vs fichero-vs-carpeta plano vs heurística de profundidad)

```
unidad(path):
  backend  @api|@app|@bridges / <bc> / <module> / **  → "<alias>/<bc>/<module>"
  backend  @aurora/modules/<module>/**                 → "@aurora/modules/<module>"
  frontend bounded-contexts/<bc>/<module>/**           → "<bc>/<module>"
  resto (raíz de BC/alias, layout/, @config, seeds…)   → SIN unidad

violación(F importa S):
  T = resolver(S)            # alias por tsconfig paths O relativo desde F
  unidad(T) = nada           → OK   (graphql.ts, x.module.ts, seeds, @aurora/services/*)
  unidad(T) = unidad(F)      → OK   (interno al módulo; la forma es estilo, no fuga)
  distinto                   → T debe ser raíz de unidad con index.ts
                               o sub-barrel público (carpeta con index.ts)
                               si T es fichero de implementación → VIOLACIÓN 001
```

La heurística de profundidad la rechaza la propia regla (falsos positivos en sub-barrels). El modelo plano fichero-vs-carpeta produjo 12 falsos positivos en el censo; el de unidad, cero, sin lista de excepciones que mantener.

### D3 — Los imports internos a la propia unidad son siempre OK, sea cual sea su forma

Un alias-deep dentro del propio módulo es estilo mejorable, no fuga de encapsulamiento. El guard vigila fronteras entre unidades; meterse en estilo interno multiplicaría el ruido y excede el enunciado de la regla (caso 6).

### D4 — Los specifiers relativos SE RESUELVEN y se comparan unidades (no se ignoran)

En frontend, el 100 % de las violaciones del caso 8 son relativas (`../../permission/data-access/…`). "Relativo → ignorar" produciría falsos negativos masivos. Resolver y comparar unidades unifica backend/frontend en un solo algoritmo y clasifica gratis el caso "vuelta al propio módulo por ruta enrevesada" como OK.

### D5 — Se escanean imports estáticos, re-exports, `import(...)` dinámicos con literal y `jest.mock('...')`

Lección del fix de `o-auth-logout` (2026-06-11): el specifier del mock debe viajar con el del import; un mock que no intercepta nada es un bug silencioso. Coste: una alternativa más en la regex de extracción.

### D6 — Severidad/estado dinámicos desde `cliter/harness-rules-index.json`

El guard lee `byId["HR-BARRELS-001"].severity|state` (y 002) al arrancar: violaciones de regla `blocking` → exit 1; solo `informational` → exit 2; limpio → 0. Misma semántica que `hr:validate`, que el pre-commit ya interpreta. Regla derogada (`state != active`) → sus chequeos se apagan solos.

### D7 — Ficheros `@aurora-catalyst-generated`: sección informativa aparte, nunca exit 1

Si el generador emitiera deep-paths, el fix pertenece al template del CLI (framework mode), no al fichero — flaggearlo como error daría una alarma que el desarrollador en solution mode no puede apagar. Detección: header en las 3 primeras líneas.

### D8 — Adaptador PostToolUse fino que delega en el script

`.claude/hooks/lint-barrels.ts`: lee el evento, extrae `file_path`, filtra `.ts` bajo raíces gobernadas, invoca el core y traduce el resultado a la respuesta JSON del hook: violación `blocking` → `decision: "block"` + razón accionable (regla, línea, barrel sugerido); `informational` → `hookSpecificOutput.additionalContext`. No bloquea jamás por generados ni por errores del propio script (fail-open, igual que el hook de Prettier).

### D9 — Estructura del script: core puro + envoltorios de E/S

Funciones puras exportadas (`unitOf`, `resolveSpecifier`, `extractSpecifiers`, `classifyImport`, chequeos 002) + un `main` que orquesta modos (args = lista de ficheros; sin args = full). Tests con `node --import tsx --test` sobre el core puro (mismo espíritu que `test:packager`). TDD: los casos de la matriz de la regla (1–9 de 001, 1–8 de 002) son la suite — la matriz ES el contrato.

### D10 — Resolución del barrido (los 3 casos no mecánicos, verificados en explore)

| Caso | Fix | Por qué |
| --- | --- | --- |
| `get-jwks.handler` → `resolve-authentication-mode` | Crear sub-barrel `domain/index.ts` en authentication y importar `@aurora/modules/authentication/domain` | El barrel raíz arrastra `authentication.module` + guards → HR-MODGRAPH-001. Mismo patrón sancionado que `domain/ports` (caso 2 de 001: sub-barrel obligatorio) |
| `mailer-transport.module` → `MailerSMTPTransportService` | Caso 4: exponer el service en `modules/mailer/index.ts` | El barrel existe pero no lo exporta; añadir es la vía canónica de la regla |
| `@app/o-auth/flows/**` → 3 create-services de token | Migrar al barrel de cada módulo (`@app/o-auth/access-token`, etc.), verificando primero que exportan el service (caso 4 si no) | Cross-módulo dentro del mismo BC; barrels disponibles |

Frontend: migrar los sitios del caso 8 al barrel del módulo destino, añadiendo al `index.ts` los símbolos no expuestos (list-configs, columns, graphql). Los `jest.mock`/`import type` de specs migran con su import en el mismo task.

## Risks / Trade-offs

- [Specs que cargan más código vía barrel rompen por cadenas ESM en ts-jest] → Cada task del barrido cierra con su suite scoped en verde; precedente: fix de `o-auth/flows` (96/96). Si un spec rompe, el patrón validado es mockear el barrel entero (corta la cadena mejor que el deep-mock).
- [Latencia del hook PostToolUse (arranque tsx ~centenas de ms)] → Solo analiza 1 fichero; timeout 30 s sobra; fail-open si el script casca.
- [Falsos negativos: specifier construido dinámicamente, re-export encadenado que blanquea un deep-path] → Asumido y documentado: el guard es estático sobre literales; el modo full de CI es la red para drift estructural.
- [Doble mantenimiento regla↔guard: si la matriz de la regla cambia, el guard queda viejo] → El guard cita los ids y lee severidad/estado del índice; la suite de tests nombra cada caso de la matriz, haciendo visible cualquier divergencia.
- [`pre-commit` más lento] → Solo staged `.ts`; coste milisegundos; full nunca corre en commit.
- [El sub-barrel `domain/index.ts` de authentication amplía superficie pública] → Deliberado y mínimo (solo `resolve-authentication-mode`); sigue el patrón ya sancionado de `domain/ports` y lo cubre el caso 2 de la regla.

## Migration Plan

1. Core + tests (TDD sobre la matriz) → 2. CLI del script + alias pnpm → 3. Barrido backend (tests scoped por task) → 4. Barrido frontend (ídem) → 5. `hr:lint-barrels` full en verde → 6. Conectar pre-commit y PostToolUse → 7. Citar en `### Implementa` de `barrels.md` (+ `pnpm hr:generate && hr:validate`).

Rollback: quitar el bloque del pre-commit y el hook de settings desactiva el enforcement sin tocar el barrido (los imports por barrel son válidos por sí mismos).

## Open Questions

(ninguna — los tres casos no mecánicos del barrido quedaron resueltos con verificación en codebase durante explore/propose)
