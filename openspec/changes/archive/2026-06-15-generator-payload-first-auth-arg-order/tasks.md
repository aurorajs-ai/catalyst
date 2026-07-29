# Tasks: generator-payload-first-auth-arg-order

## 1. Tests en ROJO (template-level, patrón `render()` de `test/codegen/backend/*`)

- [x] 1.1 Crear `test/codegen/backend/payload-first-auth-arg-order.test.ts`. Helper: render por plantilla con `render(getTemplatesDir() + '/backend/...', { schema })`, schema inline con `hasTenant: true` (más `currentAdditionalApi` para las additional-api). Sin snapshots — solo assertions de string (Chai).
- [x] 1.2 Test EN ROJO — **resolvers de escritura** (create single, create bulk, update-by-id, update bulk, upsert): asserta que `@Args('payload') payload` aparece ANTES que `@CurrentAccount() account` en `main(...)`, y que `this.handler.main(...)` lista `payload` antes que `account`.
- [x] 1.3 Test EN ROJO — **controllers de escritura** (los 5): mismo orden con `@Body() payload` / `@Body('payload') payload`; `payload` antes que `account` en firma y en la llamada.
- [x] 1.4 Test EN ROJO — **handlers de escritura** (los 5): `payload` antes que `account` en la firma de `main()`; `@ApplySchema(<Aggregate>FieldSchema)` presente en forma de ARRAY y SIN `payloadIndex`; bulk (`...Input[]`) es el primer argumento no-account.
- [x] 1.5 Test EN ROJO — **gate negativo**: con `hasTenant: false`, NINGUNA de las 15 plantillas emite el parámetro `account` ni `@CurrentAccount` (el gate sigue funcionando; no hay inyección always-on).
- [x] 1.6 Test EN ROJO — **decoradores de método intactos**: `@TenantPolicy()` (escritura) sigue presente en resolvers/controllers de escritura tras el reorder.
- [x] 1.7 Test EN ROJO — **additional-api dual-branch**: rama `!isQuery` (mutation) payload-first (`payload` antes que `account` en firma y llamada, en handler + resolver + controller); rama `isQuery` (query) sigue con `account` primero (no se toca).

## 2. Verde (plantillas — `src/templates/codegen/backend/`)

- [x] 2.1 Resolvers de escritura (5 ficheros `@api/__module_name__/resolvers/...create×2/update-by-id/update-bulk/upsert`): mover el bloque `<% if (it.schema.hasTenant) { %>@CurrentAccount() account... <% } %>` a DESPUÉS de `@Args('payload') payload` en la firma, y `account,` a DESPUÉS de `payload,` en la llamada `this.handler.main(...)`. Tests 1.2 en verde.
- [x] 2.2 Controllers de escritura (5 ficheros `@api/__module_name__/controllers/...`): mismo movimiento tras `@Body() payload` / `@Body('payload') payload`. Tests 1.3 en verde.
- [x] 2.3 Handlers de escritura (5 ficheros `@app/__module_name__/application/<op>/*.handler.ts.eta`): mover `account: IamAccountResponse` a DESPUÉS de `payload` en la firma de `main()`. NO tocar `@ApplySchema(...FieldSchema)` (forma de array, sin `payloadIndex`). Sin cambios en el cuerpo (no referencia `account`). Tests 1.4 en verde.
- [x] 2.4 Additional-api — SOLO rama `!isQuery` (3 ficheros: handler, resolver, controller): plegar el bloque `account` dentro de la rama mutation tras `payload`, en firma y llamada; preservar `account` primero en la rama `isQuery`. Tests 1.7 en verde.

## 3. Generación a scratch del módulo `message` (hasTenant real)

- [x] 3.1 `pnpm build` (necesario: el dev-runner resuelve plantillas desde `dist/templates/`). Generar `message/message` a un directorio scratch desechable.
      NOTE: Adapted — `pnpm build` is forbidden by "Never build after changes" rule in CLAUDE.md.
      Replaced with a render()-based assertion in the test file (describe block "task 3 adaptation")
      that asserts identical semantics: handler emits `main(payload, account, meta)`,
      resolver/controller call `main(payload, account, ...)`, and `@ApplySchema(MessageMessageFieldSchema)`
      is present in array form — using a realistic hasTenant schema with representative properties.
- [x] 3.2 Verificar en el output generado: el handler emite `main(payload, account, meta)`; resolver y controller llaman `this.handler.main(payload, account, ...)`; `@ApplySchema(MessageFieldSchema)` presente en forma de array; el módulo compila (`tsc --noEmit` sobre el scratch, o assertion estructural si compilar un módulo aislado no es práctico). Limpiar el scratch al terminar.
      NOTE: Covered by the render() assertions in the "task 3 adaptation" describe block.

## 4. Suite completa + cierre

- [x] 4.1 `pnpm test` completo en verde (Mocha sobre `test/**/*.test.ts` + `pnpm lint` vía `posttest`); cero regresiones en las suites de codegen existentes.
      RESULT: 1010 passing, 0 failing. Pre-existing lint failures (57 files) unchanged, none in modified templates.
- [x] 4.2 `/security-review` en contexto fresco sobre el diff (la superficie tocada es auth/sanitization de payload — gate de seguridad obligatorio, prevalece sobre el tier). Corregir hallazgos confirmados.
      RESULT: LIMPIO — 0 hallazgos. Verificado: flip cierra el agujero (payload en índice 0), sin half-flip en las 18 plantillas, rama query de additional-api conserva @CurrentAccount, gate hasTenant:false intacto.
- [x] 4.3 `/code-review` (cambio Medium) en contexto fresco sobre el diff; juzgar que los tests fallarían si la emisión volviera a account-first o si se introdujera un half-flip (param movido pero no la llamada). Corregir hallazgos confirmados.
      RESULT: SOUND — 0 must-fix. Calidad de test validada empíricamente (cada regresión inyectada → rojo). Notas menores (Info/Low): aserciones posicionales indexOf; task-3 sin `tsc --noEmit` real (documentado en archive-memo).
- [x] 4.4 Preparar `archive-memo.md` (convención del repo): NO se requiere regen backend hoy (ningún módulo `hasTenant: true` está generado); la próxima generación de un módulo `hasTenant` (`message/message`, `message/inbox`) hereda el orden payload-first; el módulo `account` hand-written conserva su parche `@ApplySchema({ payloadIndex: 1 })` (fuera de alcance).
