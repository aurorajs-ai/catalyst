---
bounded_contexts:
  - gap-finder
aggregates:
  - gap-finder/ingestion-quarantine
last_updated: 2026-07-05
keywords:
  - cuarentena de ingesta
  - ingestion quarantine
  - cuarentena ruidosa
  - noisy quarantine
  - descarte silencioso prohibido
  - no silent discard
  - reglas de plausibilidad
  - plausibility rules
  - ruleViolated
  - payload íntegro
  - full payload
  - años contiguos
  - contiguous fiscal years
  - salto de magnitud
  - magnitude jump
  - first match wins
paths:
  - cliter/gap-finder/ingestion-quarantine.aurora.yaml
  - backend/src/@app/gap-finder/ingestion-quarantine/**
  - backend/src/@app/gap-finder/ingestion/application/quarantine-rules.ts
  - backend/src/@app/gap-finder/ingestion/application/ingestion.service.ts
---

# Reglas de GapFinderIngestionQuarantine

> **Glosario**:
>
> - **Violación excluyente**: la que retira su fila de las tablas analíticas (lleva `excludedFiscalYear`).
> - **Aviso de serie**: entrada informativa a nivel de serie (hueco de años) que NO excluye filas.

---

## BR-GAPFINDER-005 — Todo dato rechazado en la frontera de ingesta se cuarentena con su regla violada y payload íntegro; el descarte silencioso está prohibido (G3)

| Campo      | Valor                                                                              |
| ---------- | ----------------------------------------------------------------------------------- |
| Estado     | `active`                                                                            |
| Severidad  | `blocking`                                                                          |
| Origen     | `openspec/changes/archive/2026-07-05-add-gap-finder-source-ingestion/proposal.md`   |
| Trigger en | gap-finder/annual-financial (datos canónicos leídos de la fuente, pre-persistencia) |
| Efecto en  | gap-finder/ingestion-quarantine (filas source + payload + ruleViolated)             |

### Enunciado

La ingesta valida cada serie canónica ANTES de persistir; toda violación genera una fila en `ingestionQuarantine` con la fuente, la regla violada y el payload ÍNTEGRO (nunca un resumen del dato rechazado), y solo las violaciones excluyentes retiran su fila de las tablas analíticas. Nada corrupto entra en silencio y nada se descarta sin rastro.

### Casos exhaustivos

| #   | Regla                             | Condición                                                        | ¿Excluye la fila?                    | Entrada en cuarentena                                          |
| --- | ---------------------------------- | ----------------------------------------------------------------- | ------------------------------------ | --------------------------------------------------------------- |
| 1   | `MISSING_CRITICAL_FIELD`           | `revenue` ausente o `null`                                        | Sí (`excludedFiscalYear`)            | Fila canónica completa                                           |
| 2   | `IMPLAUSIBLE_MAGNITUDE`            | `revenue` ≤ 0                                                     | Sí                                   | Fila canónica completa                                           |
| 3   | `MAGNITUDE_JUMP`                   | Ratio >10x (en cualquier dirección) vs la última fila NO excluida | Sí                                   | Fila canónica completa                                           |
| 4   | `NON_CONTIGUOUS_SERIES`            | Hueco en la serie de fiscalYears                                  | NO — informativa (F5)                | UNA entrada con resumen de serie: ticker, fiscalYears, gaps       |
| 5   | Una fila viola DOS reglas          | p. ej. implausible Y salto >10x                                   | Sí, UNA sola vez                     | UNA entrada — first match wins (crítico → magnitud → salto) (F1) |
| 6   | Pico excluido seguido de fila a nivel de pico | El salto se compara contra la última fila LIMPIA, no la excluida | Sí — la sucesora también cae (G4b)  | Entrada propia por cada fila excluida                             |
| 7   | Serie limpia y contigua            | Ninguna condición se cumple                                        | n/a                                  | Cero entradas; todas las filas persisten                          |

Los contadores del resumen del endpoint distinguen `quarantinedRows` (filas excluidas) de `quarantineEntries` (entradas escritas, incluidas las informativas).

### Implementa

- `backend/src/@app/gap-finder/ingestion/application/quarantine-rules.ts:7-14` — catálogo `QUARANTINE_RULE`; `:51,59,67,86` — las cuatro reglas puras; `:120-141` — `findQuarantineViolations` con first-match por fila y `lastCleanRow` como base del salto.
- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.ts:214` — `quarantineAndFilter`: escribe TODAS las violaciones en `ingestionQuarantine` (source + payload íntegro + ruleViolated, `isResolved: false`) y excluye solo por `excludedFiscalYear`.
- `cliter/gap-finder/ingestion-quarantine.aurora.yaml` — esquema del agregado (`payload` jsonb NOT NULL, `ruleViolated` NOT NULL).

### Tests

- `backend/src/@app/gap-finder/ingestion/application/quarantine-rules.spec.ts` — tabla completa: `'flags no violation for a clean, contiguous, plausibly-growing series'`, `'a fiscal-year gap yields ONE informational NON_CONTIGUOUS_SERIES violation that excludes NO row'`, `'flags MAGNITUDE_JUMP on a >10x year-over-year revenue jump, excluding that year'`, `'flags MISSING_CRITICAL_FIELD when revenue is absent, excluding that year'`, `'flags IMPLAUSIBLE_MAGNITUDE when revenue is not a valid economic value (negative)'`, `'a year violating BOTH a row rule and the jump rule surfaces exactly ONE violation — first match wins (F1)'`, `'the jump check compares against the last NON-excluded row — a persisted spike does not launder its successors (G4b)'`.
- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.spec.ts:'quarantines a violating row (full payload + rule) and persists only the clean rows (G3)'` y `:'a fiscal-year gap is recorded as ONE informational quarantine entry while ALL present rows persist (F5)'`.

### Reglas relacionadas

- **BR-GAPFINDER-007** — la cuarentena filtra QUÉ filas entran; la idempotencia decide CÓMO se persisten las limpias.
