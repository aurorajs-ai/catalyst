---
scope: project
bounded_contexts: []
last_updated: 2026-07-31
keywords:
  - Obj.diffAtomic
  - Obj.diff
  - update payload
  - persistence delta
  - dataToUpdate
  - diff atómico
  - array sparse
  - jsonb parcial
  - atomic-update-payload-diff
paths:
  - backend/src/@app/**
---

# Cómputo del delta de persistencia (`Obj.diffAtomic` vs `Obj.diff`)

> **Glosario**:
>
> - **`Obj.diff`**: diff estructural/posicional de `@aurorajs.dev/core-back` — recursa en objetos
>   anidados y, en arrays, solo asigna los índices cambiados (array disperso). Pensado para
>   reportes de cambios y comparación, NO para construir un payload de persistencia.
> - **`Obj.diffAtomic`**: diff atómico de `@aurorajs.dev/core-back` — compara cada clave de
>   primer nivel con igualdad profunda y, si difiere, emite el valor COMPLETO del payload sin
>   recursar. Pensado exactamente para construir el delta que se persiste.
> - **Delta de persistencia**: el objeto que un handler `update-by-id` pasa a su
>   `updateByIdService.main(...)`, y que termina como el `SET` de una sentencia SQL `UPDATE`.

---

## HR-PERSISTENCE-001 — El delta de persistencia se computa con `Obj.diffAtomic`, nunca con `Obj.diff`

| Campo     | Valor                                                                                     |
| --------- | ------------------------------------------------------------------------------------------ |
| Estado    | `active`                                                                                    |
| Severidad | `blocking`                                                                                  |
| Origen    | OpenSpec change `atomic-update-payload-diff`, design.md D2/D7 — data loss en producción reproducida dos veces (embedded i18n map 2026-07-19; `entityTypes` GIN array) |

### Enunciado

Un handler que computa el objeto a persistir en una operación de escritura (`update-by-id`,
`update-many`, `upsert`, o cualquier variante que calcule un delta contra el registro existente)
SIEMPRE usa `Obj.diffAtomic(payload, entity)`. `Obj.diff` recursa en objetos anidados y, en
arrays, solo asigna los índices cambiados — un array o un mapa jsonb es una columna ATÓMICA en
Aurora (una propiedad de agregado = una columna), así que un diff parcial reemplaza la columna
completa con el fragmento, en silencio y sin error en ninguna capa. `Obj.diff` NO se modifica por
esta regla: sigue siendo la función correcta para DETECCIÓN DE CAMBIO (¿difiere A de B?) y para
reportes estructurales/posicionales — nunca para construir el objeto que se escribe.

### Casos exhaustivos

<!-- DECISION MATRIX: situación → ¿permitido? → acción correcta -->

| #   | Situación                                                                                          | ¿Permitido? | Acción correcta                                                                                    |
| --- | --------------------------------------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------- |
| 1   | Handler `update-by-id`/`update-many`/`upsert` computa `dataToUpdate`/el objeto pasado al `updateService`/`updateByIdService` | **NO** con `Obj.diff` | Usar `Obj.diffAtomic(payload, entity)`. Es el shape que emite el template desde `atomic-update-payload-diff`. |
| 2   | Se necesita saber SI algo cambió (booleano/rama condicional), sin construir un payload de escritura — p. ej. `BR-IAM-ACCOUNT-001`'s recompute de `dPermissions` | SÍ con `Obj.diff` | `Obj.diff` es correcto: es detección de cambio, no un delta de persistencia. No migrar este call site. |
| 3   | Se necesita un reporte estructural/posicional (auditoría, comparación para logging, UI de "qué cambió campo a campo") | SÍ con `Obj.diff` | `Obj.diff` es el diseño correcto — preserva posiciones e intenta minimizar el reporte, no construye SQL. |
| 4   | Un array o un mapa jsonb (columna atómica) necesita re-emitirse "a mano" con un override local para evitar la corrupción de `Obj.diff` (el patrón `entityTypesUpdate`/`i18nRecomputeIncludeMap` que este change retiró) | **NO** | No reintroducir el escape hatch local. Usar `Obj.diffAtomic` en el diff base; el override manual queda obsoleto. |
| 5   | Un campo del payload debe excluirse del delta por ser sensible/enmascarado (p. ej. `secret` en `BR-OAUTH-APPLICATION-001`) o pertenecer a otro agregado (p. ej. `code`/`applicationId` en `BR-HUB-APP-013`, `password` en `BR-BPP-003`) | SÍ | Seguir excluyendo (`delete payload.<campo>` o no incluirlo) ANTES de llamar a `Obj.diffAtomic` — el comportamiento de "clave ausente ⇒ nunca se emite" es idéntico al de `Obj.diff`. |

### Anchor patterns

<!-- globs / heurísticas que el content-guard o un futuro guard vigila -->

- `Obj.diff(` dentro de un `*-update-*-by-id.handler.ts`, `*-update-*.handler.ts` o
  `*-upsert-*.handler.ts` bajo `backend/src/@app/**` cuyo resultado se spread/pasa directamente al
  `updateService`/`updateByIdService`/`upsertService` — sospechoso por defecto; verificar si es
  realmente detección de cambio (caso 2) antes de aceptarlo.
- Un bloque `// #region customizations` que reconstruye a mano un campo array/jsonb "porque
  `Obj.diff` lo corrompería" — señal de que el escape hatch debería eliminarse a favor de
  `Obj.diffAtomic` en el diff base (caso 4).
- La regla es **advisory** (sin `detect` mecánico): un grep ciego de `Obj.diff(` no puede
  distinguir el caso 1 (prohibido) del caso 2/3 (correcto) sin leer el contexto — el mismo símbolo
  sirve a ambos usos.

### Reglas relacionadas

- **HR-CODEGEN-001** — los handlers de update-by-id llevan cabecera `@aurora-catalyst-generated`;
  esta regla se cumple editándolos en sitio (el fix vive también en la plantilla que los regenera).

### Tests

- `packages/core-back/src/domain/shared/obj.spec.ts` — describe `'diffAtomic'`.
- `packages/cli/test/codegen/backend/i18n-recompute-handlers.test.ts` — asserts `Obj.diffAtomic`
  en la salida del handler `update-by-id`.
- `backend/src/@app/tools/custom-field-group/application/update/tools-update-custom-field-group-by-id.handler.spec.ts`
  — regresión: `'persists the full entityTypes array verbatim when an entity is added — would
  corrupt to a sparse array with a hole if left to Obj.diff'`.
