## 1. Verificación previa

- [x] 1.1 Contar filas y etiquetas presentes en la tabla antes de tocar nada. **Resultado: 0 filas, 0 con label** en el entorno de desarrollo (verificado por el usuario, 2026-08-04). Los `--hints` siguen siendo obligatorios: la migración se aplicará también en entornos CON datos, donde un `drop`+`create` los destruiría.
- [x] 1.2 Confirmar que `pnpm db:generate` reporta "No schema changes" en el punto de partida (si ya hubiera drift previo, aislarlo ANTES de empezar para no atribuirlo a este change).

## 2. Declaración en el schema fuente

- [x] 2.1 En `cliter/tools/custom-field-option.aurora.yaml`: sustituir las tres propiedades `labelI18n`, `searchText` y `translatedLocales` por una única propiedad `label` con `isI18n: true`, `type: varchar`, `maxLength: 128`, `nullable: true`, preservando la descripción actual (que documenta el contrato de validación de locales).
- [x] 2.2 Revisar la descripción del campo `code` en ese mismo YAML: cita "only label_i18n is editable" y `BR-TOOLS-CUSTOM-FIELD-001`. Confirmar que sigue siendo exacta tras el cambio y ajustar la redacción si menciona nombres de columna que dejan de existir.
- [x] 2.3 Validar el YAML contra el schema JSON (`aurora-2.0.json`) con ajv antes de regenerar.

## 3. Regeneración del backend y reconciliación

- [x] 3.1 `catalyst generate back module --name=tools/custom-field-option --force`.
- [x] 3.2 Aceptar el `.origin` de `create` y `create-many` (su lógica es íntegramente la del patrón i18n). Verificar que el `create-many` pasa a validar el catálogo UNA vez sobre la unión de los mapas, en lugar de una vez por elemento.
- [x] 3.3 **Merge manual** del `.origin` de `update-by-id`, preservando TRES piezas hand-written: (a) el guard de inmutabilidad de `code` con su cita `@rule BR-TOOLS-CUSTOM-FIELD-001`, (b) el cómputo del delta con `Obj.diffAtomic` y su cita `HR-PERSISTENCE-001`, (c) el comentario que explica por qué el mapa i18n ya no necesita restauración manual. Aceptar a ciegas este `.origin` revertiría las tres.
- [x] 3.4 Confirmar que los tres handlers inyectan `CoreI18nEmbeddedService` y que ninguno referencia ya `ToolsCustomFieldI18nService`.
- [x] 3.5 Verificar que el SDL de `@api/tools/custom-field-option` expone `labelI18n` (minúscula) en los cuatro puntos donde hoy aparece `labelI18N`.
- [x] 3.6 Confirmar que no queda ningún `.origin` pendiente tras la reconciliación.

## 4. Migración de esquema

- [x] 4.1 `pnpm db:generate --name align-custom-field-option-i18n` con los `--hints` que declaren los dos renombrados de columna como RENAME (no create). Sin hints, drizzle v8 emite `drop`+`create` y destruye los datos.
- [x] 4.2 Revisar el `migration.sql` generado ANTES de aplicarlo: debe contener exactamente el RENAME de `label_i_18_n` → `label_i18n`, el RENAME de `search_text` → `label_i18n_search_text` y el cast de `translated_locales` a `varchar(10)[]`. Cero sentencias `DROP`. Cero `ALTER INDEX` sobre nombres desnudos (`row_id_key`, `name_key`) — si aparecen, borrarlas: apuntan a índices que no existen en ninguna base real y rompen el boot (precedente `20260722150640`).
- [x] 4.3 `pnpm db:migrate`.
- [x] 4.4 `pnpm db:generate` de nuevo: debe reportar "No schema changes" (drift cerrado).
- [x] 4.5 Re-ejecutar el conteo de 1.1. Con 0 filas el conteo es trivialmente 0; la comprobación real es que la columna existe con el nombre nuevo, implícita en que `migrate()` no falló (el primer statement es `RENAME COLUMN "label_i_18_n"`, que habría dado error si la columna no existiera).

## 5. Frontend

- [x] 5.1 `catalyst generate front module --name=tools/custom-field-option --force` y reconciliar.
- [x] 5.2 Verificar que la columna de la etiqueta resuelve el locale activo (`resolveI18nValue` con `accessorFn`) en lugar de imprimir el jsonb crudo, igual que `custom-field-definition.columns.ts`.
- [x] 5.3 **Lo emitió el generador** (`custom-field-option-list-translations-cell.component.ts`), no hubo que copiarlo: al declarar `isI18n` el CLI ya produce la celda conforme al contrato. Añadir el componente de celda de traducciones del listado, copiando el patrón de `custom-field-definition-list-translations-cell.component.ts` (dropdown por `environment.lang.langs`, Editar/Nuevo por idioma, icono destacado si falta alguna traducción, banderas vía `langFlagIcons`). Conforme a `data-i18n-management-ui` — no improvisar la interacción.
- [x] 5.4 Verificar que el data-access GraphQL selecciona `labelI18n` y `labelI18nSearchText` tanto del propio agregado como de la relación `definition`.
- [x] 5.5 `Label` la añadió el regen (traducida a "Etiqueta" en es). Retiradas además las tres claves que este change deja huérfanas en option (`LabelI18N`, `SearchText`, `TranslatedLocales`); el generador es aditivo y no las repondrá. Las de `custom-field-definition` quedan igual: son deuda preexistente, fuera de alcance. Añadir las claves i18n que falten en `public/i18n/tools/{en,es}.json` para la nueva columna y el desplegable.
- [x] 5.6 `pnpm --filter aurora-front build` en verde.

## 6. Retirada del servicio hand-written

- [x] 6.1 Borrar `backend/src/@app/tools/shared/services/tools-custom-field-i18n.service.ts` y su `.spec.ts`.
- [x] 6.2 Quitar su export del barrel `@app/tools/shared/services/index.ts`.
- [x] 6.3 Quitar su provider de `@api/tools/tools.module.ts`.
- [x] 6.4 Barrido final: `grep -rn "ToolsCustomFieldI18nService" backend/src` debe volver vacío. Ojo: el test del CLI `packages/cli/test/codegen/backend/i18n-recompute-handlers.test.ts` menciona el símbolo — comprobar si es una aserción sobre el consumidor (habría que ajustarla) o una fixture propia del generador (no se toca).
- [x] 6.5 Actualizada (dos citas: el consumidor de `isActive` y la "reference implementation"). El REGISTRY no necesita regenerarse: solo guarda triggers y ruta, y ninguno cambió — la edición fue del cuerpo, no del frontmatter. Actualizar la skill `.claude/skills/catalyst-langs/SKILL.md`, que cita este servicio como "reference implementation" del patrón embedded y como único consumidor vivo del flag `isActive`. Tras la retirada, el consumidor es `CoreI18nEmbeddedService`. Invocar después `catalyst-update-skill-registry` si el cambio altera la descripción de la skill.

## 7. Tests

- [x] 7.1 TDD sobre el guard de `code`: test que FALLE si el guard de inmutabilidad desaparece del update handler (es la pieza que la reconciliación puede borrar). Runner: `pnpm --filter aurora-back test`.
- [x] 7.2 Test que falle si el delta del update deja de computarse con `Obj.diffAtomic`.
- [x] 7.3 Test de la validación de locales vía `CoreI18nEmbeddedService`: un `labelI18n` con un locale inactivo debe ser rechazado en create y en update.
- [x] 7.4 Verificar que cada test nuevo falla al romper la lógica que cubre (prueba de mutación manual), no solo que pasa. Un test que pasa igual con la lógica rota es un hallazgo a corregir, no cobertura.
- [x] 7.5 Suite del BC `tools` en verde.

## 8. Mirror del scaffold y cierre

- [ ] 8.1 `node scripts/packager/publish.mjs` y commitear el mirror: el packager copia `backend/**` y `frontend/src/@aurora/**`, así que sin esto `cli-template-drift-check` falla en el PR.
- [ ] 8.2 Confirmar que el drift regenerado se limita a las rutas de este change (sin drift preexistente ajeno colándose).

## 9. Quality gates (contexto fresco — NO el implementador)

- [ ] 9.1 `judgment-day` (tier Complex): revisión dual ciega, arreglar lo confirmado, re-juzgar. La revisión DEBE juzgar la calidad de los tests (¿fallaría cada uno si se rompiera su lógica?), no solo su presencia.
- [ ] 9.2 El gate de seguridad NO aplica: el diff no toca autenticación, autorización, guards, secretos, endpoints nuevos, uploads, queries crudas ni manejo de tokens. Dejar constancia de la evaluación.

## 10. Post-archive

- [ ] 10.1 Tras `/opsx:archive`, ejecutar `/business-rules:promote`. No hay reglas nuevas; la única acción declarada es `mantiene` sobre `BR-TOOLS-CUSTOM-FIELD-001`, así que se espera un no-op — verificarlo.
- [ ] 10.2 Registrar como follow-up la generalización de la celda de traducciones a `@aurora`: tras este change hay CUATRO copias (`country`, `custom-field-group`, `custom-field-definition`, `custom-field-option`), y el design D7 de `centralize-langs` ya la preveía como componente compartido. Pertenece a Framework mode porque el generador es quien emite esos componentes.
