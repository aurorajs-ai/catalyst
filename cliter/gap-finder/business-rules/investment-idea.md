---
bounded_contexts:
  - gap-finder
aggregates:
  - gap-finder/investment-idea
last_updated: 2026-07-12
keywords:
  - bandeja de triaje
  - triage inbox
  - descarte de idea
  - idea discard
  - coste de omisión
  - omission cost
  - pre-screen
  - investment idea
paths:
  - cliter/gap-finder/investment-idea.aurora.yaml
  - frontend/src/app/domains/admin/apps/gap-finder/workbench/features/triage/
---

# Reglas de negocio — gap-finder/investment-idea

Bandeja de triaje de ideas de inversión (change `add-gap-finder-triage-view`).
Una idea es una candidata pre-estudio; su descarte es un juicio ligero del
analista, distinto de una `decision` (que exige estudio previo).

---

## BR-GAPFINDER-019 — El descarte de una idea es una anotación a nivel de idea, NO una `decision`

| Campo     | Valor                                                                          |
| --------- | ------------------------------------------------------------------------------ |
| Estado    | `active`                                                                       |
| Severidad | `blocking`                                                                     |
| Origen    | `openspec/changes/archive/2026-07-12-add-gap-finder-triage-view/proposal.md`  |

### Enunciado

Descartar una idea escribe `discardCategory` (taxonomía cerrada: TOO_EXPENSIVE,
DONT_UNDERSTAND_BUSINESS, WEAK_MOAT, EXCESSIVE_DEBT, MACRO_TIMING) +
`discardComment` (obligatorio, nunca solo espacios) + `discardedAt` **en la propia
`investment-idea`** — no crea fila en `decision`, no exige `study` previo, y NO invoca
BR-GAPFINDER-001 (que sigue gobernando las decisiones ancladas a estudio). La idea
descartada **se conserva** (se muestra atenuada con chip de categoría; el borrado lógico
queda reservado a `deletedAt`) como insumo futuro del coste de omisión (V6). Restaurar
limpia los tres campos con **nulls explícitos** (no `undefined`, que el update generado
ignoraría).

### Casos exhaustivos

| #   | Acción                                                | Resultado                                                       |
| --- | ------------------------------------------------------ | ---------------------------------------------------------------- |
| 1   | Descartar sin categoría o con comentario vacío/espacios | Confirmar deshabilitado; no se emite ninguna mutación            |
| 2   | Descartar con categoría + comentario                    | Los 3 campos escritos en la idea; CERO filas nuevas en `decision` |
| 3   | Restaurar una idea descartada                           | Los 3 campos a `NULL` explícito; la idea vuelve a pendiente      |
| 4   | Idea descartada en la bandeja                           | Fila atenuada + chip «Descartada · categoría»; solo acción «Restaurar» (no «Estudiar») |

### Implementa

- `cliter/gap-finder/investment-idea.aurora.yaml` — los 3 campos nullable (`discardCategory`, `discardComment`, `discardedAt`)
- `frontend/src/app/domains/admin/apps/gap-finder/workbench/features/triage/triage.page.ts:249` — descarte (`discardedAt: new Date().toISOString()` + categoría + comentario vía el update generado)
- `frontend/src/app/domains/admin/apps/gap-finder/workbench/features/triage/triage.page.ts:267-274` — restore con nulls explícitos
- `frontend/src/app/domains/admin/apps/gap-finder/workbench/features/triage/triage-discard-dialog.component.ts` — gate de Confirmar (categoría + comentario no vacío)

### Tests

- `triage-discard-dialog.component.spec.ts` — 8 tests: Confirmar bloqueado (vacío / solo categoría / comentario whitespace), payload recortado, sin emit con gate incumplido, reset en confirm/cancel
- `triage.page.spec.ts` — restore con `.toBeNull()` en los 3 campos (deliberadamente no `toEqual`, que ignoraría `undefined`); payload exacto de `onStudy`

### Reglas relacionadas

- **BR-GAPFINDER-001** — las decisiones (DISCARD/WAIT/ENTER) siguen exigiendo `studyId`; esta regla cubre el descarte pre-estudio, que es otra cosa.

---

## BR-GAPFINDER-020 — El pre-screen del triaje se deriva SOLO de datos ya ingeridos

| Campo     | Valor                                                                          |
| --------- | ------------------------------------------------------------------------------ |
| Estado    | `active`                                                                       |
| Severidad | `informational`                                                                |
| Origen    | `openspec/changes/archive/2026-07-12-add-gap-finder-triage-view/proposal.md`  |

### Enunciado

Las columnas de pre-screen de la bandeja (PER, FCF yield, semáforo de deuda) se derivan
exclusivamente del **último `study`** del ticker (resuelto vía la tabla local `company`);
capturar o listar ideas **jamás dispara ingesta ni fetch a fuentes externas**. Un ticker
sin `company` o sin estudio previo se muestra con el chip «— sin dato» de primera clase —
nunca un valor fabricado ni un cero. La clasificación del semáforo delega en la
implementación canónica de V3 (`deriveDebtTrafficLight`), sin duplicarla.

### Casos exhaustivos

| #   | Situación del ticker                       | Pre-screen mostrado                                  |
| --- | ------------------------------------------- | ----------------------------------------------------- |
| 1   | Con estudio previo                          | PER / FCF yield / semáforo del último estudio         |
| 2   | Ingerido (company existe) pero sin estudio  | «— sin dato»                                          |
| 3   | Desconocido (sin fila en company)           | «— sin dato»                                          |
| 4   | Estudio con una métrica individual NULL     | Em-dash en esa métrica; el resto se muestra           |

### Implementa

- `frontend/src/app/domains/admin/apps/gap-finder/workbench/features/triage/triage.graphql.ts` — 3 queries generadas batched (ideas → companies por ticker IN → studies por companyId IN, studyDate DESC); solo lectura local
- `frontend/src/app/domains/admin/apps/gap-finder/workbench/features/triage/triage.derive.ts:6,45,90` — `{ status: 'no-data' }` de primera clase; selección del último estudio independiente del orden de entrada
- `frontend/src/app/domains/admin/apps/gap-finder/workbench/features/triage/triage.derive.ts:13` — delegación del semáforo en `deriveDebtTrafficLight`

### Tests

- `triage.derive.spec.ts` — 9 tests: join idea×company×study, último-estudio con entrada desordenada, sin company / sin study → `no-data`, delegación de deuda con bandas concretas, redondeo del contador de pendientes
