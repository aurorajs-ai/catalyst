---
id: T-427
title: Simplificar los avisos de duda de la factura de compra
status: Done
assignee: []
created_date: '2026-11-19T20:27:00Z'
updated_date: '2026-11-20T00:19:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-21
dependencies: []
priority: medium
type: enhancement
ordinal: 299001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Experimento T-351: sigue doc-14.

Problema: en la factura dudosa, la pantalla muestra un aviso por cada acción del paso 2, también las que solo confirman un valor («de 85.01 a 85.01»), con su operación, su evidencia y la explicación del modelo en inglés. En campos de texto o fecha sale «Cifra impresa copiada: 0,00». El motivo sin resolver repite en otra tarjeta el motivo de la duda. El revisor no entiende los avisos y no ve el único que importa.

Evidencia: factura f22b8692-c9ba-49ee-be16-05e9420c77c7 — cinco tarjetas, tres son confirmaciones; `extractedData.doubt.review.actions` lleva `operands: [0], result: 0` en `supplierInvoiceNumber` e `invoiceDate`. La revisión completa ya está en la traza `EXTRACTION_STEP_TWO_FIELDS_READ` (bloque `review`).

Hecho cuando: la pantalla muestra solo los motivos de la duda (con su resolución en el mismo aviso) y las acciones que cambian un valor, en una línea: campo, valor anterior y valor nuevo. Sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-073 con una regla nueva.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/purchase-invoice-header/shared/functions/

Files to touch:
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-form.component.ts
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.ts
- frontend/public/i18n/business-partner-portal/es.json
- frontend/public/i18n/business-partner-portal/en.json
- blueprint/business-partner-portal/business-rules/purchase-invoice-header.md
- blueprint/business-rules-index.json
- blueprint/business-partner-portal/manual/
- backend/src/assets/manual/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La previsualización no devuelve las acciones del paso 2 que confirman un valor (from igual a to); sí las que lo cambian
- [x] #2 Cada acción que cambia un valor se muestra en una línea: campo traducido, valor anterior y valor nuevo, sin operación, evidencia ni explicación
- [x] #3 Un motivo REASON_UNANSWERED se muestra dentro del aviso del motivo que no resolvió, no como aviso aparte
- [x] #4 Ningún aviso muestra «Cifra impresa copiada» para un campo que no es un importe
- [x] #5 Regla nueva que sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-073, con -073 derogada, y citas @rule actualizadas
- [x] #6 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #7 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #8 Revisión visual en el navegador de la factura f22b8692-c9ba-49ee-be16-05e9420c77c7
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
## 1. Catálogos consultados
- Reglas de negocio: cambia -073 (activa). Se mantienen -018 (derivación), -069 (`doubt.reasons/review`), -080 (origen de `REASON_UNANSWERED`) y -081 (contrato de las acciones). Siguiente id libre: -082.
- Citas a -073 fuera del catálogo: `processes.yaml:51`, `CONTEXT.md:557`, `@rule` en los 3 ficheros de código, comentarios de los specs y `blueprint/business-rules-index.json`.
- Harness (byPath): HR-BARRELS-005, HR-BARRELS-002, HR-CODEGEN-001, HR-PERSISTENCE-001, HR-FLOWS-001 y HR-ACL-001. Sin contradicciones ni VIOLATE.

## 2. Declaraciones
- Procesos afectados: None. En `processes.yaml:51` solo cambia la cita de -073 a -082.
- Reglas de negocio: deroga -073; Nuevas: -082 («Sustituye a -073»); mantiene -018, -069, -080 y -081.
- Reglas del harness: todas COMPLY. La derivación es una función pura, sin imports nuevos, sin persistencia y sin ficheros generados.

## 3. Diseño
- «No cambia un valor»: `kind === 'confirm'`, o `from` y `to` iguales tras `trim` (también si los dos son nulos). `correct`, `discard` y `reclassify` con valores distintos se muestran.
- A (elegida): filtrar y fusionar en el backend (`derive-purchase-invoice-review`). Se arregla donde nace el aviso. El `detail` de `DOUBT_ACTION` queda `{ field, kind, from, to }`, y el texto en inglés del modelo, la evidencia y la operación no viajan. Coste: cambia la forma del `detail`; la pantalla es su único consumidor.
- B (descartada): filtrar en el frontend. El aviso nace mal y se esconde en la pantalla, y cada consumidor futuro repite el filtro.
- `REASON_UNANSWERED`: no se emite como `DOUBT_REASON` propio. Si `reasonIndex` apunta a un motivo de `doubt.reasons`, ese motivo lleva `detail.unanswered: true`. Si no apunta a ninguno, conserva su aviso propio. Un test fija que `reasonIndex` es la posición en `doubt.reasons`.
- Etiqueta del campo: claves existentes `purchase-invoice-header.<PascalCase>`. Sin clave (líneas, desglose, campos personalizados), el código tal cual.
- La traza `EXTRACTION_STEP_TWO_FIELDS_READ` conserva `detail.review` completo.
- Runners: `pnpm --filter aurora-back test <spec>`; `pnpm --filter aurora-front test --include=<glob> --watch=false`.

## 4. Pasos (test en rojo antes de cada implementación)
1. Backend, spec de la derivación, bloque 'the doubt': `confirm` y `from === to` no emiten `DOUBT_ACTION`; `correct` emite `{ field, kind, from, to }` exacto; `REASON_UNANSWERED` con índice válido marca `unanswered` en su motivo y no emite aviso propio; índice fuera de rango conserva su aviso; los totales no cambian. Implementar y citar `@rule` -082.
2. Frontend, spec del formulario: una línea por acción (etiqueta, anterior, nuevo), sin operación, evidencia ni explicación; el motivo con `unanswered` muestra «La segunda lectura no lo resolvió» en su misma tarjeta; un campo sin clave muestra el código. Implementar en `purchase-invoice-header-form.component.ts`.
3. `purchase-invoice-review.derive.ts`: quitar la rama `isPrintedFigure` si nadie la usa (`describeDoubtOperation` sigue para `OPERATION_INVALID`); `@rule` a -082.
4. i18n es/en: `DoubtAction` = «{{field}}: de {{from}} a {{to}}»; añadir `DoubtReasonUnanswered`; quitar las claves sin uso tras `grep`.
5. Reglas: -073 a `derogated` con su sección de derogación; -082 nueva con enunciado, casos, Implementa y Tests; actualizar `processes.yaml` y `CONTEXT.md`; `pnpm br:generate`, `pnpm br:validate`, `pnpm br:validate:citations`.
6. Manual es/en, sección «Revisar los motivos de la duda» y la tabla de estados; `pnpm manual:compile`; comprobar tours y `pnpm test:manual`.
7. Verificación: specs acotados, `pnpm br:validate`, y `grep HEADER-073` solo en el catálogo y el índice.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Evidencia de los criterios

1. `doubtWarnings` + `isDoubtActionShown` en business-partner-portal-derive-purchase-invoice-review.function.ts; tests del bloque 'the doubt' (119/119).
2. `doubtActions` + plantilla en purchase-invoice-header-form.component.ts: una línea «campo: de X a Y»; tests del formulario (390/390).
3. `isFolded` + `unanswered: true` en la derivación; línea «La segunda lectura no lo resolvió» en la tarjeta del motivo.
4. `DOUBT_ACTION` ya no lleva operación; `describeDoubtOperation` sin rama de cifra impresa y solo para OPERATION_INVALID.
5. -073 derogada, -082 nueva; @rule actualizados; br:validate 0 errores 0 warnings.
6. Procesos: `processes.yaml` solo cambia la cita de -073 a -082 (processes:validate OK, ningún proceso cambia). Reglas: actualizadas BR-BPP-PURCHASE-INVOICE-HEADER-073 (derogada) y -082 (nueva).
7. Manual: actualizado `blueprint/business-partner-portal/manual/{es,en}/purchase-invoice-header.md` (revisar los motivos de la duda y tabla de estados).
8. Revisión visual de la factura f22b8692-c9ba-49ee-be16-05e9420c77c7 aprobada por el usuario el 2026-11-20.

## Rondas de judgment-day (experimento T-351)

- Ronda 1: un juez + /code-review medium. 10 hallazgos; 4 graves verificados (acción rechazada mostrada como cambio, valor nulo incompleto, extracción de doubtWarnings, clave de etiqueta duplicada), 6 sin incidente como INFO.
- Ronda 2 (re-juicio acotado): 0 graves; 1 teórico (valor solo con espacios) como INFO.

## Registro de ejecución

- **Modo:** supervisada — criterio de revisión visual y trabajo en sesión interactiva
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #748
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-20T00:19:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
