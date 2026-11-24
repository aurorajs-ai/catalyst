## 0. Pulido del schema

- [x] 0.1 Revisar `blueprint/tools/key-value.aurora.yaml` con la skill `catalyst-schema`: tipos correctos, descripciones que expliquen el porqué, orden de campos (id → rowId → … → createdAt/updatedAt/deletedAt)
- [x] 0.2 Validar longitud de los nombres de índice generados (`tools_key_value_<field>`) contra el límite de 63 chars de PostgreSQL; añadir `indexName` abreviado si alguno excede
- [x] 0.3 Añadir / confirmar `front.detailMode: view` y los `front.outlineIcon` / `front.solidIcon` (lucideBraces ya presente)
- [x] 0.4 Confirmar que el selector `type` se podrá i18n'izar (las opciones del enum existen; la traducción se cablea en frontend, paso 4)

## 1. Generar el módulo backend (CLI — EXENTO de TDD)

- [x] 1.1 Ejecutar `catalyst generate back module --name=tools/key-value` desde la raíz del repo
- [x] 1.2 Reconciliar `.origin` si la generación los produce (`catalyst origin list --json` → `diff` → `accept`/`reject` por hunk)
- [x] 1.3 Verificar que `@api/tools/tools.module.ts` registra el módulo por barrel-and-spread (HR-MODULES-001) y que los archivos llevan `@aurora-catalyst-generated`
- [x] 1.4 Compilar el backend (`pnpm --filter aurora-back build`) para confirmar que el módulo generado integra sin errores

## 2. Spike de cifrado (verificación previa — NO implementación)

- [x] 2.1 Verificar cómo se cablea `EncryptedValueObject` de `@aurorajs.dev/core-back` (`domain/value-objects/encrypted.value-object`): ¿existe un tipo de field-schema declarativo para cifrado reversible, o hay que usar el VO explícitamente en el servicio/handler condicionado a `type === SECRET`? Documentar el hallazgo en el change (decision log / open question resuelta)

## 3. Código custom backend — servicio de configuración (TDD)

- [x] 3.1 (RED) Escribir el test que falla para el parse por tipo en lectura: BOOLEAN→boolean, NUMBER→number, OBJECT/ARRAY→JSON, STRING→string, DATE/TIME/TIMESTAMP→temporal, tipo no contemplado→error ruidoso. Runner: `pnpm --filter aurora-back test <spec>`
- [x] 3.2 (GREEN) Implementar el parse por tipo en el servicio de configuración hasta poner el test en verde
- [x] 3.3 (RED) Escribir el test que falla para la lectura cache-first: hit de caché evita DB; miss con `isCached: true` repobla; miss con `isCached: false` no repobla
- [x] 3.4 (GREEN) Implementar la lectura cache-first en `getKeyValue` hasta verde
- [x] 3.5 (RED) Escribir el test que falla para el honrado de `isActive`: registro `isActive: false` se trata como ausente
- [x] 3.6 (GREEN) Implementar el filtrado por `isActive` hasta verde
- [x] 3.7 (RED) Escribir el test que falla para el cifrado/descifrado de SECRET vía `EncryptedValueObject` (cifra al escribir, descifra al leer)
- [x] 3.8 (GREEN) Implementar el cifrado/descifrado de SECRET según el hallazgo del spike (paso 2) hasta verde
- [x] 3.9 (RED) Escribir el test que falla para `setKeyValue`: persiste serializado + mantiene caché coherente cuando el registro es cacheable
- [x] 3.10 (GREEN) Implementar `setKeyValue` hasta verde
- [x] 3.11 (REFACTOR) Ubicar el servicio bajo `@app/tools/key-value/shared/` (services/functions según la convención del backend skill), limpiar duplicación, sin romper los tests

## 4. Código custom backend — handlers CRUD refinados (TDD)

- [x] 4.1 (RED) Escribir el test que falla para la ruta de update con `type` y `value` cambiando juntos hacia SECRET (cifrado correcto, sin el caso borde legacy)
- [x] 4.2 (GREEN) Refinar el handler de update (generado, editable) para cifrar correctamente en ese caso hasta verde — gotcha: `@ApplySchema`/`@Format` disparan en `TestingModule`
- [x] 4.3 (REFACTOR) Confirmar que el cifrado en write vive centralizado (servicio/VO), no disperso en cada handler

## 5. Código custom backend — port cross-BC (TDD)

- [x] 5.1 (RED) Escribir el test que falla para el adapter del port: traduce del servicio interno al DTO mínimo del contrato (`getKeyValue` / `setKeyValue`), mockeando el servicio
- [x] 5.2 (GREEN) Crear `@bridges/tools/key-value/ports/` (interface + token DI) y `@bridges/tools/key-value/adapters/` (adapter `implements` el port) hasta verde (HR-BRIDGES-001 / HR-PORTS-001)
- [x] 5.3 (GREEN) Registrar el bridge (variante zero-leak preferida: adapter registrado en `ToolsModule`, export solo del adapter; o entry en `bridges.module.ts` con `useExisting`) y confirmar resolución DI
- [x] 5.4 (REFACTOR) Confirmar que el adapter importa el tipo canónico desde `@api/graphql` o el DTO del consumer sin `as unknown as` double cast (HR-ACL-001)

## 6. Generar el módulo frontend (CLI — EXENTO de TDD)

- [x] 6.1 Ejecutar `catalyst generate front module --name=tools/key-value`
- [x] 6.2 Reconciliar `.origin` si aparecen
- [x] 6.3 Registrar la navegación y rutas del BC: `tools.navigation.ts`, `tools.routes.ts`, `tools-icons.providers.ts`, `navigation-data.ts`, `domains/admin/routes.ts`
- [x] 6.4 Crear/actualizar `frontend/public/i18n/tools/{en,es}.json` con las claves de entidad + las opciones del selector `type`
- [x] 6.5 Compilar el frontend (`pnpm --filter aurora-front build`) para confirmar integración

## 7. Código custom frontend — form rico por tipo (TDD)

- [x] 7.1 (RED) Escribir el test que falla para el render condicional del control `value` por `type` (switch para BOOLEAN, editor JSON para OBJECT/ARRAY, number para NUMBER, pickers para DATE/TIME/TIMESTAMP, password+reveal para SECRET, texto para STRING). Runner: `pnpm --filter aurora-front test <spec>`
- [x] 7.2 (GREEN) Implementar el render condicional en `*-form.component.ts` hasta verde
- [x] 7.3 (RED) Escribir el test que falla para la validación del editor JSON (impide guardar JSON inválido en OBJECT/ARRAY)
- [x] 7.4 (GREEN) Implementar la validación JSON hasta verde
- [x] 7.5 (GREEN) Cablear el selector `type` para mostrar opciones i18n'd (no enum crudo), resolviendo desde el i18n del BC
- [x] 7.6 (REFACTOR) Revisar el form con la skill `catalyst-form-composer-auditor` (modo AUDIT) para col-span, agrupación y carga cognitiva

## 8. Limpieza de dead code legacy

- [x] 8.1 Confirmar que NO se portó el VO `isEncrypted` muerto ni stubs inertes de event-handlers/sagas; eliminarlos si se hubieran arrastrado — verificado limpio por ambos jueces de judgment-day (módulo generado en fresco, sin código legacy arrastrado)

## 9. Gate de seguridad (contexto FRESCO, NO el implementador)

- [x] 9.1 Ejecutar `/security-review` sobre el diff del change en contexto fresco (toca cifrado de SECRET + store de configuración). Arreglar los hallazgos confirmados ANTES del gate final
  - [x] 9.1a (HIGH — TDD) create handlers persistían SECRET en plaintext: inyectado `ToolsKeyValueConfigService` en ambos handlers + gate `type===SECRET && value!=null` → `serializeValueByType` antes de `createService.main`. Tests: `tools-create-key-value.handler.spec.ts` + `tools-create-key-values.handler.spec.ts` (4+4 tests, RED→GREEN)
  - [x] 9.1b (LOW — TDD) `getKeyValue` escribía plaintext descifrado de SECRET a caché cuando `isCached=true`: añadido `record.type !== ToolsKeyValueTypeEnum.SECRET` al guard de repoblación. Test: nuevo caso en `tools-key-value-config.service.spec.ts` (25 tests total, RED→GREEN)
  - [x] 9.1c (HIGH — TDD, frontend) data-table `value` column exposed SECRET ciphertext via cell render + searchable/exportable/sortable: masked cell (`••••••••` when `type===SECRET`), disabled `searchable`/`exportable`/`sortable` on the column. Tests: `key-value.columns.spec.ts` (14 tests, RED→GREEN). Build GREEN.

## 10. Gate de verificación final (contexto FRESCO, NO el implementador)

- [x] 10.1 `openspec validate migrate-tools-key-value --type change --strict` → valid
- [x] 10.2 `pnpm --filter aurora-back test` (43 specs tools verdes) + `pnpm --filter aurora-front test` (form 22 + columns 14 verdes, scopeados) + builds back/front verdes
- [x] 10.3 Ejecutar `judgment-day` (Complex tier: doble review a ciegas → fix → re-juicio): 3 rondas, APPROVED por ambos jueces. Hallazgos arreglados: cache SECRET en `setKeyValue` (write-path), literal enum en mask, `detailMode: view` en YAML, default `isActive` (creaba inactivos). Calidad de tests verificada (no tautológicos).
- [ ] 10.4 Smoke check manual: CRUD del listado/detalle + lectura de configuración (`getKeyValue` cache-first, SECRET descifrado, DATE/TIME/TIMESTAMP no `undefined`) — PENDIENTE: requiere levantar la app

## 11. Cierre

- [x] 11.1 `/opsx:archive migrate-tools-key-value`
