---
bounded_contexts:
  - gap-finder
aggregates:
  - gap-finder/study
last_updated: 2026-07-05
keywords:
  - estudio
  - study
  - snapshot inmutable
  - immutable snapshot
  - histórico de evolución
  - evolution history
  - comparar estudios
  - compare studies
  - studyDate
  - fullReport
paths:
  - cliter/gap-finder/study.aurora.yaml
  - backend/src/@app/gap-finder/study/**
---

# Reglas de GapFinderStudy

> **Glosario**:
>
> - **Estudio**: snapshot completo de un análisis de valoración de una empresa en una fecha (`studyDate`): foto de mercado, referencias comparativas, baremo y `fullReport`.

---

## BR-GAPFINDER-004 — Cada estudio es un snapshot inmutable; la evolución se lee comparando estudios, no editándolos

| Campo     | Valor                                                               |
| --------- | ------------------------------------------------------------------- |
| Estado    | `active`                                                            |
| Severidad | `informational`                                                     |
| Origen    | `openspec/changes/archive/2026-07-05-add-gap-finder-bc/proposal.md` |

### Enunciado

Un estudio, una vez persistido por el pipeline, no se modifica: la evolución del gap de una empresa se lee comparando snapshots sucesivos (`SELECT ... ORDER BY studyDate`), nunca editando uno existente. Editar un estudio destruiría la comparabilidad histórica que es la razón de ser del BC.

### Casos exhaustivos

| #   | Escenario                                            | Comportamiento esperado                                            | Resultado                                                                    |
| --- | ----------------------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| 1   | El pipeline vuelve a analizar la misma empresa         | Se crea un estudio NUEVO con su `studyDate`                        | Dos snapshots comparables; el anterior intacto                                 |
| 2   | Una fuente falló durante el estudio (FR-18)            | El estudio se persiste degradado (múltiplos/sentimiento nullable)  | Snapshot válido con lo disponible; NO se "completa" editándolo a posteriori    |
| 3   | Se detecta un error en un estudio persistido           | Se genera un estudio nuevo corregido                               | El erróneo permanece como registro histórico (o se elimina; nunca se edita)    |
| 4   | Mutación de un estudio vía API generada (`updateById`) | Técnicamente posible: el CRUD generado de Fase 1 no lo bloquea     | Convención de datos; enforcement con el motor de cálculo (Fase 3)              |

### Implementa

- `cliter/gap-finder/study.aurora.yaml:13-14` — la descripción del módulo declara la regla (snapshot inmutable, evolución por comparación) y que en Fase 1 es convención de datos con enforcement diferido al motor de cálculo.

Sin código de enforcement runtime aún: el único productor de estudios será el motor de cálculo (Fase 3), que llegará con el guard y sus tests. Hoy nada del backend hand-written escribe en este agregado.

### Tests

No hay tests: no existe todavía código productor ni guard de inmutabilidad (llegan con el motor de cálculo, Fase 3).

### Reglas relacionadas

- **BR-GAPFINDER-001** — las decisiones se anclan a estudios; el ancla solo tiene valor probatorio si el estudio no cambia después.

---

## BR-GAPFINDER-010 — El veredicto y el score de un estudio son deterministas y reproducibles: mismo EngineInput + misma engineVersion ⇒ mismo resultado; los parámetros del baremo forman parte de la versión

| Campo     | Valor                                                                   |
| --------- | ----------------------------------------------------------------------- |
| Estado    | `active`                                                                |
| Severidad | `informational`                                                        |
| Origen    | `openspec/changes/archive/2026-07-06-add-gap-finder-engine/proposal.md` |

### Enunciado

Dado el mismo `EngineInput` y la misma `engineVersion`, el motor produce siempre el mismo `EngineResult` (mismo `compositeScore`, `verdict` y cada sub-resultado). Todos los parámetros del baremo (pesos, umbrales, factor de crecimiento, penalización por deuda, constantes del DCF) viven junto a `ENGINE_VERSION` en una única unidad versionada — nunca son configuración modificable en runtime — y cambiar cualquiera de ellos exige subir la versión en el mismo commit.

### Casos exhaustivos

| #   | Escenario                                                                     | Comportamiento esperado                                                                 | Resultado                                                                                     |
| --- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| 1   | Se computa el mismo `EngineInput` congelado (golden dataset) con la misma versión | El resultado coincide exactamente con el valor esperado fijado a mano                    | Reproducibilidad total, verificada en CI (goldens a/b/c)                                        |
| 2   | Se intenta mutar `ENGINE_PARAMETERS` en runtime                               | `Object.freeze` lo impide                                                                | Los parámetros nunca son config runtime, solo código versionado                                 |
| 3   | Se cambia un parámetro del baremo sin subir `ENGINE_VERSION`                  | Los goldens fallan visiblemente al recomputar con el valor nuevo                          | El drift silencioso queda imposible de colar sin que rompa CI                                   |
| 4   | Se cambia un parámetro Y se sube `ENGINE_VERSION` en el mismo commit          | Los goldens se regeneran con los nuevos valores esperados                                | Dos estudios con `engineVersion` distinta declaran explícitamente que no comparten fórmula/parámetros |
| 5   | `engine/domain/` importa NestJS, Drizzle o HTTP                              | `domain-purity.spec.ts` detecta el import prohibido y falla                              | El núcleo se mantiene puro; es la precondición para que "mismo input ⇒ mismo output" sea siquiera verificable sin un runtime completo |
| 6   | Se persiste un estudio                                                       | `engineVersion` se escribe únicamente en `fullReport.appendix.engine_version`            | No existe columna dedicada en `study`; la trazabilidad de versión vive en el propio informe     |

### Implementa

- `backend/src/@app/gap-finder/engine/domain/engine-parameters.ts:1-11` — doc del módulo + declaración de `ENGINE_VERSION`: exige bump de versión en el mismo commit que cualquier cambio de parámetro.
- `backend/src/@app/gap-finder/engine/domain/engine-parameters.ts:13-116` — `ENGINE_PARAMETERS` congelado (`Object.freeze`) como única unidad versionada que agrupa versión + todos los parámetros del baremo/DCF/market-share/rounding.
- `backend/src/@app/gap-finder/engine/domain/compute-engine-result.ts:40-85` — `computeEngineResult`, orquestador puro; línea 72 (`engineVersion: parameters.version`) estampa la versión desde la única fuente de parámetros.
- `backend/src/@app/gap-finder/engine/domain/domain-purity.spec.ts:31` — `FORBIDDEN_IMPORT_PATTERNS`: pin estructural de cero imports NestJS/DB/HTTP bajo `engine/domain/`.
- `backend/src/@app/gap-finder/engine/application/compute-study.handler.ts:281,344` — `buildFullReport` persiste `engine_version: result.engineVersion` en `fullReport.appendix`; comentario en línea 281 aclara que es el ÚNICO lugar donde se guarda (no hay columna en `study`).
- `backend/src/@app/gap-finder/engine/README.md:81-93` — sección "Versioning discipline (D3 — MANDATORY)": procedimiento obligatorio (bump + regenerar goldens + motivo de recalibración en el mismo commit).

### Tests

- `backend/src/@app/gap-finder/engine/domain/engine-parameters.spec.ts:4-7` — `'exports a semver-shaped ENGINE_VERSION'`.
- `backend/src/@app/gap-finder/engine/domain/engine-parameters.spec.ts:68-70` — `'is a frozen object — parameters cannot mutate at runtime (D3)'`.
- `backend/src/@app/gap-finder/engine/domain/__fixtures__/golden-datasets.spec.ts:22-24` — `'stamps the engine version'`.
- `backend/src/@app/gap-finder/engine/domain/__fixtures__/golden-datasets.spec.ts:26-30` — `'rates the composite score and verdict (hand-verified: 0.5294, HIGHLY_OVERVALUED)'` (golden a).
- `backend/src/@app/gap-finder/engine/domain/__fixtures__/golden-datasets.spec.ts:117-130` y `:160-172` — goldens (b) y (c), mismo contrato de reproducibilidad sobre perfiles independientes (no-earnings, micro-cap sin estimaciones).
- `backend/src/@app/gap-finder/engine/domain/domain-purity.spec.ts:41` — `'%s has zero NestJS/database/HTTP imports'`.

### Reglas relacionadas

- **BR-GAPFINDER-004** — un estudio es un snapshot inmutable; el determinismo del motor es lo que hace que "recomputar con la misma versión" sea una operación con sentido para auditar ese snapshot.
- **BR-GAPFINDER-011** — `engineVersion` (parámetros del baremo) y `peerGroupHash` (composición del peer group) son los dos ejes independientes de comparabilidad entre dos estudios.

---

## BR-GAPFINDER-012 — El sentimiento nunca modifica el valor justo ni el score del baremo (ADR-005): es contexto ortogonal que fases posteriores anotan sobre el estudio

| Campo     | Valor                                                                   |
| --------- | ----------------------------------------------------------------------- |
| Estado    | `active`                                                                |
| Severidad | `informational`                                                        |
| Origen    | `openspec/changes/archive/2026-07-06-add-gap-finder-engine/proposal.md` |

### Enunciado

El motor de cálculo nunca lee ni acepta sentimiento en ningún camino de scoring o de valor justo (ADR-005): el contrato `EngineInput` no declara ningún campo de sentimiento, por lo que la contaminación del score es estructuralmente imposible, no solo evitada por convención. El sentimiento vive como contexto que fases posteriores anotan sobre el estudio ya calculado, nunca como insumo del cálculo.

### Casos exhaustivos

| #   | Escenario                                                                          | Resultado                                                                                       |
| --- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| 1   | Se inspecciona el `EngineInput` completo (`JSON.stringify`)                        | No contiene ninguna subcadena `sentiment` en ningún nivel del shape                                |
| 2   | La tabla `study` sí tiene columnas de sentimiento (`marketSentimentPct`, `sectorSentimentPct`, `assetSentimentPct`, `sentimentContext`) | En Fase 3 el motor las persiste siempre a `null`: existen en el schema para fases posteriores, pero el motor nunca las lee ni las calcula |
| 3   | Se construye el `fullReport` JSONB de un estudio                                  | La clave `sentiment` se persiste como `null` (bloque reservado, no calculado)                     |
| 4   | Se busca un parámetro de sentimiento en la firma de cualquier calculator (`baremo`, `fair-value`, `inverse-dcf`, `market-share`, `relative-debt`, `estimates-track-record`) | Ninguno lo recibe: la única puerta de entrada de datos al núcleo es `EngineInput`, que no lo declara |

### Implementa

- `backend/src/@app/gap-finder/engine/domain/models/engine-input.model.ts:1-17` — el contrato `EngineInput` (comentario en líneas 6-9): "Deliberately contains NO sentiment field anywhere in its shape (ADR-005): contamination... is structurally impossible".
- `backend/src/@app/gap-finder/engine/application/compute-study.handler.ts:259-262` — `marketSentimentPct`/`sectorSentimentPct`/`assetSentimentPct`/`sentimentContext` se asignan siempre a `null` al construir el payload de `study` en Fase 3.
- `backend/src/@app/gap-finder/engine/application/compute-study.handler.ts:338` — `sentiment: null` dentro de `fullReport`, bloque reservado para fases posteriores.
- `cliter/gap-finder/study.aurora.yaml:197-221` — las descripciones de `marketSentimentPct`/`sectorSentimentPct`/`assetSentimentPct`/`sentimentContext` citan ADR-005 explícitamente: "Contexto y timing, nunca ajusta el rango de valoración".

### Tests

- `backend/src/@app/gap-finder/engine/domain/models/engine-contracts.spec.ts:32-46` — `'EngineInput carries no sentiment fields anywhere in its shape (ADR-005 / structural)'`: construye un `EngineInput` completo y afirma `JSON.stringify(input).toLowerCase()` no contiene `'sentiment'`.

### Reglas relacionadas

- **BR-GAPFINDER-004** — la inmutabilidad del estudio es lo que permite que el sentimiento se anote como contexto posterior sin reabrir ni recalcular el snapshot original.

