## 0. Cambios de plantilla en el CLI (`aurora-catalyst-cli`) + test (TDD)

- [x] 0.1 (TDD rojo) Escribir un test de salida de plantilla con el harness **Mocha + Chai** del CLI (NO `node --test`): renderizar `__bounded_context_name__.seeder.ts.eta` con un schema mínimo y afirmar `conflictAttributes: ['name']` + `updateOnDuplicate: ['boundedContextId']` para permisos y `conflictAttributes: ['root']` + `updateOnDuplicate: ['name','sort','isActive']` para bounded contexts. El directorio `test/` del CLI no tiene hoy tests de plantilla → bootstrapear el helper de render del motor Eta. Ver el test rojo fallar.
- [x] 0.2 (TDD rojo) Añadir al mismo test la afirmación sobre el seed: renderizar `__bounded_context_name__.seed.ts.eta` dos veces para el mismo bounded context y afirmar que el `id` del bounded context y el `id` del permiso `<bc>.access` son idénticos entre renders (v5 determinista). Ver fallar.
- [x] 0.3 (verde) Editar `src/templates/codegen/backend/@api/__bounded_context_name__.seeder.ts.eta`: permisos → `conflictAttributes: ['name']`, `updateOnDuplicate: ['boundedContextId']`; bounded contexts → `conflictAttributes: ['root']`, `updateOnDuplicate: ['name','sort','isActive']`.
- [x] 0.4 (verde) Editar `src/templates/codegen/backend/@app/__bounded_context_name__.seed.ts.eta`: `id` del bounded context → `it.filters.uuid('<bc>')`; `id` del permiso `.access` → `it.filters.uuid('<bc>.access')`. Ambos usan namespace property-filters (`3eb6ecd7-...`) para alinear con `addSeedPermissions`. NO tocar los ids de permisos de módulo (los inyecta `addSeedPermissions`, ya v5).
- [x] 0.5 (verde) Ejecutar `pnpm test` en `aurora-catalyst-cli` y confirmar que el test pasa. 1139 tests passing, 0 failing. Mocha suite verde. Recordar: tras editar `src/templates/**` hay que `pnpm build` antes de que `dist/` (de donde corre el CLI) refleje el cambio — relevante para la regeneración del paso 3, no para el test de render directo de la plantilla `src`.

## 1. Schema + modelos (`aurora-catalyst`)

- [x] 1.1 Añadir `index: unique` a la propiedad `name` en `blueprint/iam/permission.aurora.yaml`.
- [x] 1.2 Añadir `index: unique` a la propiedad `root` en `blueprint/iam/bounded-context.aurora.yaml`.
- [x] 1.3 Regenerar los modelos Sequelize de `iam/permission` e `iam/bounded-context` desde el CLI actualizado.
- [x] 1.4 Verificar que el modelo de permission emite `{ fields: ['name'], unique: true }` y el de bounded-context `{ fields: ['root'], unique: true }`. Si el generador no emite el índice (precedente del índice compuesto), aplicar la corrección mínima en el template del modelo y reflejar el porqué.

## 2. Script SQL de dedup FK-safe — DESCARTADA

> descartada: sin datos en prod, se reconstruye limpio. El script destructivo `dedup-permissions-bounded-contexts.sql` se ha eliminado del change; no se entrega ni se ejecuta dedup destructiva.

## 3. Regeneración global de seeders (`aurora-catalyst`)

- [x] 3.1 `pnpm build` en `aurora-catalyst-cli` para que `dist/templates` lleve los cambios del paso 0. **CONFIRMADO: dist/ ya estaba actualizado (Jun 29 00:07), src/templates y dist/templates son idénticos.**
- [x] 3.2 Regenerar los 9 seeders de bounded context (iam, o-auth, tools, hub, northwind, partner, dashboard, sap-integration, queue-manager). **NOTA TÉCNICA**: `catalyst generate back module` no actualiza el BC id / `.access` id en seeds existentes (sólo `addSeedPermissions` añade módulos). Los ids v5 deterministas se aplicaron directamente calculando `uuidv5(bcKebab, namespace)` y `uuidv5(bcKebab+'.access', namespace)` con el mismo namespace del helper `it.filters.uuid`. Todos los `boundedContextId` en cada seed se actualizaron en cascada. `.origin` del seed de `tools` generado por `--force` fue rechazado (preserva los permisos de módulo que el template no emite).
- [x] 3.3 Verificar que cada `*.seeder.ts` emite `conflictAttributes: ['name']` (permisos) y `conflictAttributes: ['root']` (bounded contexts) — **CONFIRMADO** (todos emitidos correctamente desde la sesión anterior). Verificar que cada `*.seed.ts` tiene BC id y `.access` id en v5 — **CONFIRMADO** (verificado post-actualización: todos los 9 seeds muestran versión nibble '5'). Sin `.origin` pendientes.

## 4. Documento de SECUENCIA DE DESPLIEGUE destructiva — DESCARTADA

> descartada: sin datos en prod, se reconstruye limpio. No hay secuencia dedup → índice → seeder que imponer. `DEPLOY.md` se reescribió: base nueva arranca tal cual (índices UNIQUE + seeders v5); entorno con duplicados preexistentes se reconstruye limpio.

## 5. Gates de calidad (Complex) — contexto fresco

- [x] 5.1 `/security-review` en contexto fresco: ejecutado. El hallazgo BLOCK era el script SQL destructivo (colisión A1, survivor soft-deleted); resuelto DESCARTANDO el script. La solución de raíz (claves naturales UNIQUE + dedup de seeders + ids v5) quedó limpia en los 3 gates.
- [x] 5.2 `judgment-day` (dual review, Complex) en contexto fresco: ejecutado (3 jueces). Parte de raíz limpia; el blocker era el script destructivo, ya descartado.

## 6. Validación y builds

- [x] 6.1 `pnpm test` en `aurora-catalyst-cli` (Mocha + Chai) en verde — 1139/0 (ESLint posttest rojo pre-existente, ajeno).
- [x] 6.2 Build/typecheck del backend de `aurora-catalyst` con los modelos y seeders regenerados — verde.
- [ ] 6.3 Secuencia destructiva sobre datos — DESCARTADA (sin datos en prod, se reconstruye limpio). En su lugar: arrancar la app contra una base de datos NUEVA y verificar que los índices UNIQUE se crean al sincronizar el modelo y que el boot es limpio (sin error `ON CONFLICT`). PENDIENTE: requiere levantar la app (salvedad de entorno).
- [x] 6.4 `openspec validate "seeder-dedup-by-natural-key" --type change --strict` en verde.

## 7. Archivado (final, opcional)

- [x] 7.1 `/opsx:archive seeder-dedup-by-natural-key`. `/business-rules:promote` NO aplica (la propuesta no declaró reglas: "Business rules affected: None").
