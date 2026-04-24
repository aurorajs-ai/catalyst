## 1. Fix del template

- [x] 1.1 Localizada línea 49 del template `src/templates/codegen/backend/@app/__module_name__/infrastructure/sequelize/__bounded_context_name__-sequelize-__module_name__.repository.ts.eta` — dentro del loop `for (const prop of ...getManyToManyRelationshipProperties(...))` del `createdAggregateHook`.
- [x] 1.2 Reemplazado `if (aggregate?.<prop>.length > 0)` por `if (Array.isArray(aggregate?.<prop>) && aggregate.<prop>.length > 0)`. Las interpolaciones `<%= it.fmt.toCamelCase(it.mappers.getPropertyName(prop)) %>` se mantienen idénticas en ambas apariciones de `<prop>`.
- [x] 1.3 Template inspeccionado visualmente — llaves balanceadas, indentación preservada.

## 2. Test de render (prevención de regresión)

- [x] 2.1 Creado `test/generator/engine/sequelize-repository-render.test.ts` siguiendo el patrón de `field-schema-render.test.ts` (usa `render()` + `getTemplatesDir()` + path absoluto).
- [x] 2.2 Test "createdAggregateHook guards each many-to-many with Array.isArray && length > 0": 2 m2m (`roles` + `tenants`), asserta el patrón correcto en ambos.
- [x] 2.3 Test "updatedByIdAggregateHook preserva el patrón actual" — asserta `if (Array.isArray(aggregate?.roleIds))` SIN `&& length > 0` para prevenir simetrización incorrecta.
- [x] 2.4 Test "aggregate sin many-to-many no emite hooks" — con un IamTag-like.
- [x] 2.5 Test "single m2m aggregate emite ambos hooks con un solo bloque cada uno" — exactamente 1 ocurrencia del patrón en cada hook.
- [x] 2.6 Suite pasó: `5 passing` en `sequelize-repository-render.test.ts`.

## 3. Verificación contra el proyecto consumer

- [x] 3.1 `pnpm build` ejecutado — dist actualizado con el template corregido.
- [x] 3.2 `load back module --name=iam/account --force --noReview --noGraphQLTypes` desde aurora-catalyst/ — regen exitoso.
- [x] 3.3 Diff contra el repository validado: **empty diff** — el output del generator es byte-a-byte idéntico al fix manual que el usuario ya había aplicado en aurora-catalyst. Validación cruzada: diseño del fix es correcto (dos personas, mismo resultado independiente).
- [x] 3.4 `.origin.ts` spurious del repository eliminado (contenido idéntico al fichero real).
- [x] 3.5 **Bug reproducido NO ocurre**: `POST /api/iam/account/create` con payload sin `roleIds` ni `tenantIds` → HTTP **201** (antes: 409 "Cannot read 'length' of undefined"). Account persistido correctamente.
- [x] 3.6 Test account eliminado de la DB (`DELETE 1`).

## 4. Documentación

- [x] 4.1 Entrada añadida en `CHANGELOG.md` bajo `## [Unreleased] > ### Fixed`, describiendo el bug, el fix, los aggregates afectados, y el comando de regeneración requerido.
- [x] 4.2 Formato validado: Keep a Changelog + Semver, coherente con la entrada anterior.

## 5. Verificación final

- [x] 5.1 Suite completa: **575 passing** (570 previos + 5 nuevos), 2 failing (`hello` commands preexistentes, no relacionados con este change).
- [x] 5.2 Lint: cero errores/warnings en ficheros modificados por este change.
- [x] 5.3 `openspec validate fix-many-to-many-null-guard --strict` → valid.
- [ ] 5.4 `openspec archive fix-many-to-many-null-guard --yes` — **pendiente** hasta: (a) merge a main del CLI, (b) patch bump publicado en npm, (c) regeneración de consumers confirmada en runtime (ya confirmada localmente en aurora-catalyst).
