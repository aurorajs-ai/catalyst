## 1. Tipos y contratos (shared/type-handler.types.ts)

- [x] 1.1 Convertir `FieldSchema` de interface a discriminated union: `type FieldSchema = FieldSchemaScalar | FieldSchemaRelation`
- [x] 1.2 Definir `FieldSchemaScalar` con los campos actuales (`name`, `type: string`, `nullable?`, `maxLength?`, `enumOptions?`, `decimals?`, `rules?`)
- [x] 1.3 Definir `FieldSchemaRelation` con `{ name: string; type: 'relation'; cardinality: 'one' | 'many'; target: () => FieldSchema[] }`
- [x] 1.4 Exportar ambos interfaces desde `shared/type-handler.types.ts` junto al union
- [x] 1.5 Verificar que `TypeHandlerOptions` no necesita cambios (el `fieldName` ya acepta string con path completo)

## 2. sanitizeRecord recursivo y path-aware (functions/sanitize-record.function.ts)

- [x] 2.1 Añadir parámetros opcionales a la firma: `pathPrefix: string = ''` y `errorSink: string[] = []`
- [x] 2.2 En el loop, computar `fieldPath = pathPrefix ? ${pathPrefix}.${field.name} : field.name`
- [x] 2.3 Branch al inicio del loop: si `field.type === 'relation'`, verificar si la key existe y no es `null`/`undefined`; si cardinality `'one'` recursar sobre `result[field.name]` con `pathPrefix = fieldPath` y el mismo `errorSink`; si `'many'` iterar el array y recursar por elemento con `pathPrefix = ${fieldPath}[${i}]`
- [x] 2.4 Para entries scalar, pasar `fieldName: fieldPath` al handler (no sólo `field.name`) — así los errores llevan path
- [x] 2.5 Acumular errores con `errorSink.push(...)` (no lanzar durante la recursión)
- [x] 2.6 Al final, SÓLO en la llamada raíz (`pathPrefix === ''`), si `errorSink.length > 0` lanzar `new BadRequestException(errorSink)`
- [x] 2.7 Retornar `result` (mutado)

## 3. formatRecord recursivo (functions/format-record.functions.ts)

- [x] 3.1 Mantener `JSON.parse(JSON.stringify(record))` SÓLO en la llamada raíz. Añadir parámetro booleano opcional `isRoot = true` (o refactor a helper interno sin clone)
- [x] 3.2 Extraer el loop de iteración a un helper `formatRecordInPlace(result, schema, timezone)` que muta y no clona, usado tanto por la entrada pública como por la recursión
- [x] 3.3 Branch: si `field.type === 'relation'`, verificar existencia de key; `'one'` → recursar sobre el objeto; `'many'` → mapear el array reemplazando in-place
- [x] 3.4 Para entries scalar, el comportamiento queda idéntico (lookup en `typeHandlers`, `handler.format` si existe, replace)
- [x] 3.5 Propagar `timezone` intacto a todas las recursiones

## 4. Decoradores (sin cambios de firma, verificar propagación)

- [x] 4.1 `@Format`: verificar que `meta?.timezone` sigue leyéndose del último argumento y se pasa a `formatRecord(result, schema, meta?.timezone)` — NO CAMBIA
- [x] 4.2 `@Sanitize`: verificar que `sanitizeRecord(payload, schema, meta?.timezone)` sigue invocándose sin los nuevos params opcionales (se beneficia del default) — NO CAMBIA
- [x] 4.3 `@ApplySchema`: verificar que la composición `applyDecorators(Format(schema), Sanitize({ schema, payloadIndex }))` sigue funcionando — NO CAMBIA

## 5. Tests unitarios — sanitizeRecord

- [x] 5.1 Schema sin entries relation + payload plano → comportamiento idéntico al previo (baseline/regresión)
- [x] 5.2 Schema con relation one-to-one + payload con sub-objeto → sub-objeto sanitizado (trim en varchar, hash en password, etc.)
- [x] 5.3 Schema con relation one-to-many + payload con array → cada elemento sanitizado
- [x] 5.4 Schema con relation anidada A→B→C → los 3 niveles sanitizados
- [x] 5.5 Relation key ausente en payload → no recursa, no error
- [x] 5.6 Relation key = null → no recursa, se deja null
- [x] 5.7 Relation cardinality 'many' con array vacío → no error, array vacío retornado
- [x] 5.8 Error en nivel anidado → mensaje lleva path (`user.password: ...`)
- [x] 5.9 Error en array many → path incluye índice (`roles[2].name: ...`)
- [x] 5.10 Múltiples errores a distintos niveles → todos se acumulan en la única `BadRequestException`
- [x] 5.11 Thunk target → schema bidireccional (A declara B, B declara A) no entra en loop porque la key en el payload no se repite naturalmente
- [x] 5.12 `timezone` propagado a nivel anidado (varchar no usa timezone, pero timestamp sí) — verificar con un schema que tenga timestamp dentro de relation

## 6. Tests unitarios — formatRecord

- [x] 6.1 Schema sin entries relation + record plano → comportamiento idéntico al previo (baseline)
- [x] 6.2 Schema con relation one-to-one + record con `user` cargado que incluye `password` → `result.user.password === undefined`
- [x] 6.3 Schema con relation one-to-many + record con array de entidades → cada `password` en cada elemento es `undefined`
- [x] 6.4 Schema con relation anidada (A→B donde B también tiene relation a C) → C formateado correctamente
- [x] 6.5 Relation key ausente → no error, result sin la key
- [x] 6.6 Relation key = null → null preservado
- [x] 6.7 `timezone` aplicado a `timestamp` anidado → sub-entidad con `createdAt` recibe timezone
- [x] 6.8 Record con FK escalar (`clientId`) y relation cargada (`client`) coexistiendo → ambas entries procesadas, `client` recursado
- [x] 6.9 Array de records de nivel raíz (decorator `@Format` detecta Array) × cada uno con relaciones → recursión aplica a cada elemento
- [x] 6.10 Pagination `{ total, count, rows: [...] }` × cada row con relaciones → idem

## 7. Tests de integración — decoradores end-to-end

- [x] 7.1 Handler real con `@Format(schemaConRelation)` simulado vía `descriptor.value` manual → retorno formatted incluye relaciones formateadas
- [x] 7.2 Handler con `@ApplySchema` + payload anidado → sanitize aplica a ambos niveles, format aplica a ambos niveles en la respuesta
- [x] 7.3 Handler con `@Sanitize` + error en nested → `BadRequestException` con path correcto lanzada por el decorador

## 8. Backward compatibility

- [x] 8.1 Test: schema antiguo (sólo scalar entries) + consumer con JavaScript puro (no TS) → no requiere cambios; `formatRecord` y `sanitizeRecord` siguen funcionando
- [x] 8.2 Test: schema que usa `interface FieldSchema` (patrón antiguo) sigue compilando porque `FieldSchemaScalar` mantiene los mismos campos
- [x] 8.3 Verificar que `TypeHandlerOptions.fieldName` sigue documentado como "Field name being processed" — cambio sutil: ahora puede ser un path (`user.password`) pero no se rompe nada

## 9. Documentación

- [x] 9.1 Actualizar `src/modules/type-handlers/TYPE-HANDLERS.md` con nueva sección "Nested schemas via relation entries":
  - Forma canónica de entry `{ name, type: 'relation', cardinality, target }`
  - Por qué thunk (schemas bidireccionales)
  - Semántica de path en errores
  - Cómo se combina con `@Format` / `@Sanitize` / `@ApplySchema` (no cambia)
  - Qué queda fuera: pivot columns en many-to-many
- [x] 9.2 Añadir sección "How catalyst-cli generates these" con link al proposal de catalyst-cli (sin detalles de implementación del generator)
- [x] 9.3 Actualizar la tabla "Available handlers" con una fila para `relation` marcando que NO implementa `validate`/`sanitize`/`format` directamente — es un control-flow trigger

## 10. Versioning y publish

- [x] 10.1 Bump de versión en `package.json` (minor) — 1.0.14 → 1.1.0
- [x] 10.2 Entrada en CHANGELOG (si existe) describiendo el fix de seguridad y el contrato nuevo — N/A: no existe CHANGELOG en este repo
- [ ] 10.3 Verificar que `dist/` se regenera limpio tras el cambio (build de TS) — pendiente (el rol CLAUDE no ejecuta `npm run build`; ejecutar manualmente antes de publish)
- [x] 10.4 No publicar hasta que tests pasen y el change de catalyst-cli esté listo para consumir la nueva versión — gate respetado (no se ejecuta `npm publish`)

## 11. Verificación final

- [x] 11.1 Ejecutar `npm test` — todos los tests nuevos y existentes pasan (37 suites, 379 tests)
- [x] 11.2 Ejecutar `npm run lint` sin warnings nuevos — N/A: el repo no tiene `eslint.config.js` (ESLint 9 flat config) y el lint no arranca; issue preexistente ajeno a este change
- [ ] 11.3 Smoke test manual con un consumer real (catalyst backend) apuntando al package via `npm link` + un schema con `relation` entry manual → confirmar que un `include` de password devuelve `undefined` y que un sanitize anidado hashea correctamente — pendiente, requiere entorno externo
- [x] 11.4 `openspec validate recursive-schema-pipeline --strict` pasa sin errores
- [ ] 11.5 `openspec archive recursive-schema-pipeline --yes` SÓLO tras merge y publicación del npm package — gate: NO ejecutar ahora
