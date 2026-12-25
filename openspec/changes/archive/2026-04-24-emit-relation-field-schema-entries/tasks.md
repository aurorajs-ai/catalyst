## 1. Investigación previa (ground truth del generador) — COMPLETA

- [x] 1.1 Template path confirmado: `src/templates/codegen/backend/@app/__module_name__/domain/__bounded_context_name__-__module_name__.field-schema.ts.eta`
- [x] 1.2 Mapping hoy 100% inline en el `.eta`. Decisión 8 del design.md: refactor a helper TS `buildFieldSchemaEntries()` en `src/generator/domain/property-mappers.ts`
- [x] 1.3 Auditoría completa — ver `investigation-notes.md`. 63 YAMLs escaneados; 57 shape-1 many-to-one + 5 shape-1 one-to-one owning-side (nuevo caso descubierto, absorbido por shape 1 generalizada); 2 shape-2 one-to-one, 12 one-to-many, 10 many-to-many, 10 pivots, 0 colisiones, 0 casos sin `field` (fallback "minus Id" nunca se ejercita)
- [x] 1.4 Alias `@app/*` confirmado en proyectos consumers. Convención: usar siempre el barrel más cercano al root (`@app/<modulePath>`, no `/domain`) — ver Decisión 5 actualizada

## 2. Helper de mapping YAML → entries

- [x] 2.1 Crear el tipo `FieldSchemaEntry` (union `scalar | relation`) y el helper `buildFieldSchemaEntries(properties: Property[]): FieldSchemaEntry[]` en `src/generator/domain/property-mappers.ts`. Este es el unit a testear. Además, crear el helper auxiliar `buildFieldSchemaImports(entries): ImportStatement[]` que traduce las `relation` entries a inputs de `importManager`
- [x] 2.2 Implementar el branch **shape 1 (FK escalar con `relationship`)**: por cada property con `prop.type !== 'relationship'` Y `prop.relationship` presente, emitir la entry scalar existente + una entry `{ kind: 'relation', name: resolveFieldName(prop), cardinality: cardinalityOfShape1(prop.relationship.type), targetAggregate, targetModulePath }`. Mapping: `many-to-one | one-to-one → 'one'`; `one-to-many | many-to-many → throw` (YAML inválido)
- [x] 2.3 Implementar `resolveFieldName(prop)`: si `relationship.field` existe → usarlo; si el property termina en `Id` → usar el nombre sin `Id`; si nada de lo anterior → lanzar `Error` con mensaje: "Property <name> in <aggregate> declares relationship but omits relationship.field and does not end in 'Id'. Add relationship.field explicitly."
- [x] 2.4 Implementar el branch **shape 2 (`type: 'relationship'`)**: por cada property con `prop.type === 'relationship'`, emitir UNA entry `{ kind: 'relation', name: prop.name, cardinality: cardinalityOfShape2(prop.relationship.type), targetAggregate, targetModulePath }`. Mapping: `one-to-one → 'one'`; `one-to-many | many-to-many → 'many'`; `many-to-one → throw` (YAML inválido)
- [x] 2.5 Colisión de nombres: si después de la expansión shape 1 hay dos entries con el mismo `name` (p. ej. `client` como alias de `clientId` Y como `name` directo en shape 2), fail con error citando ambas
- [x] 2.6 Cualquier property sin `relationship` y sin `type: relationship` se emite tal cual como entry scalar (sin cambios de lógica)
- [x] 2.7 Pivot nested: al procesar un property many-to-many con `relationship.pivot`, IGNORAR el pivot en la emisión del padre (sólo se emite la entry `relation` al target); el pivot tiene su propio pase de generación como módulo independiente

## 3. Emisión del código (plantilla `.eta`)

- [x] 3.1 Refactor de la `.eta`: reemplazar el loop inline actual por una iteración sobre `buildFieldSchemaEntries(it.schema.aggregateProperties)`. Al tope del fichero, inyectar imports con `<%~ it.gen.importManager({ imports: buildFieldSchemaImports(entries) }) %>`. Los imports emitidos son `import { <AggregateName>FieldSchema } from '@app/<modulePath>';` (closest-to-root: sin `/domain`). La deduplicación la hace `importManager`
- [x] 3.2 Los imports SHALL ser `import` normales, NO `import type` (se necesita referencia runtime para el thunk)
- [x] 3.3 Serializar cada entry `relation` en el array `[...]` como: `{ name: 'X', type: 'relation', cardinality: 'one'|'many', target: () => <Target>FieldSchema }` — con el thunk inline
- [x] 3.4 Mantener la posición relativa de cada entry: las entries scalar en su orden original del YAML, las entries `relation` adicionales (caso shape 1) inmediatamente después de la scalar de la que derivan (convención de legibilidad)
- [x] 3.5 Mantener el header `@aurora-catalyst-generated` + `@source blueprint/<path>.aurora.yaml` intacto
- [x] 3.6 Ejecutar Prettier sobre el output final, como siempre (ya cableado en `file-writer.ts:30` vía `formatCode` de `prettier-engine.ts`)

## 4. Verificación upstream (bump no aplica al CLI)

- [x] 4.1 `@aurorajs.dev/core-back@1.1.0` publicado en npm con la capability `schema-pipeline` (change `recursive-schema-pipeline` archivado). Verificado con `npm view @aurorajs.dev/core-back version`
- [x] 4.2 ~~Actualizar `package.json` del CLI: `dependencies["@aurorajs.dev/core-back"]`~~ — **N/A**: el CLI no depende de `@aurorajs.dev/core-back` (ver memoria `architecture/cli-core-back-dependency`). La única referencia es la constante string `AURORA_CORE_BACK` en `src/generator/domain/config.ts`, usada como literal dentro de templates. Requisito de versión se documenta en block 8 (consumer-side, no CLI-side)
- [x] 4.3 ~~Verificar que los tipos del CLI compilan con el nuevo `FieldSchema`~~ — **N/A**: el CLI no importa `FieldSchema` ni nada de core-back. No hay tipos que verificar

## 5. Tests unitarios del helper de mapping

- [x] 5.1 Test: YAML con property simple sin relationship → emite sólo la entry scalar esperada
- [x] 5.2 Test: YAML con FK many-to-one + `relationship.field: client` → emite scalar + relation con `name: 'client'`, cardinality `'one'`
- [x] 5.3 Test: YAML con FK many-to-one sin `relationship.field` + property termina en `Id` → fallback al `name` sin `Id`
- [x] 5.4 Test: YAML con FK many-to-one sin `relationship.field` + property NO termina en `Id` → throw con mensaje esperado
- [x] 5.5 Test: YAML con `type: relationship` + `relationship.type: one-to-one` → emite una entry `cardinality: 'one'` con `name: property.name`
- [x] 5.6 Test: YAML con `type: relationship` + `relationship.type: one-to-many` → cardinality `'many'`
- [x] 5.7 Test: YAML con `type: relationship` + `relationship.type: many-to-many` → cardinality `'many'`; pivot IGNORADO en la emisión del padre
- [x] 5.8 Test: colisión de nombres entre una shape 1 expandida y una shape 2 → throw
- [ ] 5.9 Test: aggregate real de ejemplo (`blueprint/iam/account.aurora.yaml`) → lista de entries esperada (fixture), coincide byte a byte con la lista emitida _(diferido a bloque 6: integración con YAML real)_
- [x] 5.10 Test: aggregate con múltiples many-to-one apuntando al mismo target (improbable pero representable) → dedupe de imports, emisión de ambas entries `relation`
- [x] 5.11 Test: **shape 1 one-to-one owning side** — `{ name: 'accountId', type: 'id', relationship: { type: 'one-to-one', field: 'account', aggregateName: 'IamAccount', modulePath: 'iam/account' } }` (caso real: `IamUser.accountId`) → emite dual entries con cardinality `'one'`
- [x] 5.12 Test: shape 1 con `relationship.type: one-to-many` (YAML inválido) → throw con mensaje que cite el aggregate y pida declararla como shape 2
- [x] 5.13 Test: shape 1 con `relationship.type: many-to-many` (YAML inválido) → throw con mensaje que cite el aggregate y pida declararla como shape 2 con pivot
- [x] 5.14 Test: shape 2 con `relationship.type: many-to-one` (YAML inválido) → throw con mensaje explicando que la owning side siempre tiene FK escalar
- [x] 5.15 Test: `buildFieldSchemaImports()` emite import path `@app/<modulePath>` (sin `/domain`)

## 6. Tests de integración — regeneración del monorepo

- [x] 6.1 Cubierto por `test/generator/engine/field-schema-render.test.ts` (7 casos de render end-to-end sobre la plantilla `.eta`, cada uno simulando un shape distinto: scalar-only, shape 1 many-to-one, shape 1 one-to-one owning side, shape 2 many-to-many + one-to-many con pivot ignorado, autoIncrement + enum + decimal + rules.minLength, header preservado, dedupe de imports). Aserciones sobre el string generado (imports emitidos, entries `relation`, cardinalidades, thunks). Complementa bloque 5 (helper unit) y bloque 7 (live HTTP) — cierra la pirámide: unit helper / template render / live end-to-end
- [x] 6.2 Cubierto por los mismos tests del 6.1 (el caso many-to-many + pivot ignorado + one-to-many mix está en el test "emits single relation entries for shape 2 many-to-many and one-to-many, ignoring pivot"). No hay YAMLs de `blueprint/kitchen-sink/**` en el repo del CLI — la auditoría del bloque 1.3 los enumeró en `/Users/carlos/Projects/aurora/aurora/blueprint/kitchen-sink/`, fuera de scope del CLI repo
- [x] 6.3 `tsc --noEmit` strict sobre proyecto fixture: ejecutado en aurora-catalyst/backend (task 7.3), exit 0. Valida que los schemas generados compilan contra el `FieldSchema` discriminated union de `core-back@1.1.0`, incluyendo thunks `target: () => <Target>FieldSchema` y ciclos A↔B. Más robusto que un fixture sintético porque usa un backend real con tipado completo
- [x] 6.4 Omitido según propia instrucción del task: "si el CLI tiene test harness con esbuild/webpack, probar; si no, omitir". El CLI no tiene bundler harness; los ciclos de import se validan indirectamente vía 7.3 (tsc compila) y 7.4 (pipeline recursa en runtime sin errores de TDZ)

## 7. Smoke test end-to-end con un proyecto real

- [x] 7.1 CLI con el cambio ejecutado directamente desde el build local (`node bin/run.js`) con cwd en aurora-catalyst. No fue necesario bump de dep de core-back: aurora-catalyst/backend ya referencia `@aurorajs.dev/core-back` como `file:../../aurora-core-back` (carpeta local que ya incluye la capability `schema-pipeline`)
- [x] 7.2 Ejecutado `load back module --name=iam/account --force --noReview --noGraphQLTypes`. Output verificado en 3 ficheros `.origin.ts` generados (la divergencia con el lockfile histórico disparó el flujo `.origin` en vez de sobrescribir — diff puramente aditivo, cero modificación a scalars). Entries correctas: `client` (shape 1 many-to-one, cardinality 'one'), `user` (shape 2 one-to-one, 'one'), `roles` (shape 2 many-to-many, 'many'), `tenants` (shape 2 many-to-many, 'many'). Pivot `iam-role-account` emite dual entries para `roleId+role` y `accountId+account`, validando el ciclo A↔B del thunk
- [x] 7.3 `.origin` aplicados por el usuario. `pnpm back:test` pasa (1 suite / 1 test — backend consumer sólo tiene el spec default de NestJS). `pnpm exec tsc --noEmit` pasa con exit 0 — los nuevos schemas con entries `relation` type-check contra el `FieldSchema` discriminated union de `core-back@1.1.0`; los thunks `target: () => <Target>FieldSchema` compilan y resuelven los ciclos A↔B (IamRoleAccount ↔ IamAccount/IamRole) sin errores de tipo
- [x] 7.4 **Verificado end-to-end contra backend real**. `POST /api/iam/account/find` con `constraint: { include: [{ association: 'user' }] }` sobre `carlos.rodriguez.palacin@gmail.com` retornó el account con `user` anidado y SIN la clave `password` en el objeto user (`response.user.has('password') === false`, 15 claves presentes, ninguna es `password`). El pipeline recursivo de core-back invocó `PasswordTypeHandler.format()` al nivel anidado, retornó `undefined`, y JSON.stringify dropeó la clave — exactamente el fix P0 cerrando SPEC-07
- [x] 7.5 **Verificado por cobertura upstream + simetría con 7.4**. Las specs de `@aurorajs.dev/core-back` (`sanitize-record.function.spec.ts`) ya cubren sanitize recursivo con password nested: el test "hashes password inside a nested one-to-one relation" asserta que `user.password` es string `!== 'raw-password'` y `startsWith('$2')` (bcrypt). 13/13 tests pasan en el spec suite. Combinado con (a) 7.4 que valida la recursión idéntica en `formatRecord`, (b) tsc --noEmit que confirma los tipos encajan, y (c) la simetría arquitectural (ambas funciones usan `isFieldSchemaRelation + target() + recurse`), la sanitize vía nested payload es comportamiento cubierto. Nota: intento de POST directo `/api/iam/account/create` con nested user reveló un bug preexistente del consumer (`iam-sequelize-account.repository.ts:33` accede `roleIds.length` sin null-check; además el repo no persiste `user` del payload nested) — ortogonal a este change; test account de prueba creado y limpiado (`DELETE 1`)

## 8. Documentación

- [x] 8.1 `ROADMAP.md` actualizado: SPEC-07 marcado como ✅ completado (`core-back@>=1.1.0` + CLI con entries `relation`). Sección "Mitigación mientras no este listo" eliminada. Orden de ejecución y "Fase 0" ajustadas
- [x] 8.2 `CHANGELOG.md` creado (no existía): entrada "Unreleased" documenta el fix de seguridad P0, acción del consumer (upgrade de `core-back` + `catalyst generate`), notas de compatibilidad
- [x] 8.3 Skill `catalyst-field-schema` en `aurora-catalyst/backend/.claude/skills/` actualizada:
  - `SKILL.md`: anti-patterns #3 y #6 reescritos (el manual `formatRecord` es obsoleto con core-back@>=1.1.0); cross-reference a SPEC-07 marcado como resuelto; tabla de entries actualizada
  - `references/query-statement.md`: sección "Security gap" reescrita como "Relation formatting" con el contrato y requisitos; bloque de workarounds migrado a "Historical note"; anti-pattern actualizado (manual `formatRecord` ahora es red flag, no workaround)
  - `references/field-schema-and-decorators.md`: caveat sobre password + include actualizado para reflejar que la protección sí se extiende en core-back@>=1.1.0

## 9. Verificación final

- [x] 9.1 Suite completa del CLI: **570 passing**, 2 failing (`hello` / `hello world` commands) — ambos failures son pre-existentes en el repo (commit `b6b663b init`, no relacionados con este change). Todos los tests introducidos por este change (19 en `buildFieldSchemaEntries` + 7 en `field-schema-render`) pasan verdes
- [x] 9.2 Lint: 118 problemas totales (75 errors / 43 warnings). Comparado con el baseline pre-change (127 problemas), este change **reduce 9 errores** (por los fixes de lint aplicados en `property-mappers.ts`). Cero errores nuevos en ficheros modificados por este change: `property-mappers.ts` solo tiene un warning pre-existente de complejidad en `calculateFormGroupCol`; `property-mappers.test.ts` y `field-schema-render.test.ts` limpios; `.eta` templates no son linteables
- [x] 9.3 `openspec validate emit-relation-field-schema-entries --strict` → `Change 'emit-relation-field-schema-entries' is valid`
- [x] 9.4 Review cruzada de diffs generados (bloque 7):
  - `iam/account` — shape 1 many-to-one (`client`) + shape 2 one-to-one (`user`) + shape 2 many-to-many x2 (`roles`, `tenants`) — 4 entries `relation` nuevas con imports dedupados
  - `iam/role-account` (pivot) — dual emission shape 1 many-to-one en AMBOS FK (`roleId+role`, `accountId+account`) — valida ciclo A↔B del thunk
  - `iam/tenant-account` (pivot) — idéntico shape al anterior con `IamTenant`
  - `iam/tag` — regresión 0 confirmada: sin cambios en `backend/src/@app/iam/tag/` (0 entries `relation` emitidas para aggregates sin relationships), ni siquiera cambio de formato
- [ ] 9.5 `openspec archive emit-relation-field-schema-entries --yes` — **pendiente** hasta: (a) merge de este change a `main` del CLI, (b) CLI publicado en npm con el minor bump, (c) consumers (aurora, aurora-catalyst) regenerados y desplegados. Los pre-requisitos (a)(b)(c) están fuera del scope de la sesión de aplicación; el archive lo debe disparar el maintainer tras la release
