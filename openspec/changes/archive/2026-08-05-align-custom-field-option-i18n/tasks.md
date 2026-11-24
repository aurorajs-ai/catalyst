## 1. Verificación previa

- [x] 1.1 Contar filas y etiquetas presentes en la tabla antes de tocar nada. **Resultado: 0 filas, 0 con label** en el entorno de desarrollo (verificado por el usuario, 2026-08-04). Los `--hints` siguen siendo obligatorios: la migración se aplicará también en entornos CON datos, donde un `drop`+`create` los destruiría.
- [x] 1.2 Confirmar que `pnpm db:generate` reporta "No schema changes" en el punto de partida (si ya hubiera drift previo, aislarlo ANTES de empezar para no atribuirlo a este change).

## 2. Declaración en el schema fuente

- [x] 2.1 En `blueprint/tools/custom-field-option.aurora.yaml`: sustituir las tres propiedades `labelI18n`, `searchText` y `translatedLocales` por una única propiedad `label` con `isI18n: true`, `type: varchar`, `maxLength: 128`, `nullable: true`, preservando la descripción actual (que documenta el contrato de validación de locales).
- [x] 2.2 Revisar la descripción del campo `code` en ese mismo YAML: cita "only label_i18n is editable" y `BR-TOOLS-CUSTOM-FIELD-001`. Confirmar que sigue siendo exacta tras el cambio y ajustar la redacción si menciona nombres de columna que dejan de existir.
- [x] 2.3 Validar el YAML contra el schema JSON (`aurora-2.0.json`) con ajv antes de regenerar.

## 3. Regeneración del backend y reconciliación

- [x] 3.1 `catalyst generate back module --name=tools/custom-field-option --force`.
- [x] 3.2 `.origin` de `create` y `create-many` aceptados tal cual. El bulk pasa a validar el catálogo de idiomas UNA vez sobre la unión de los mapas en lugar de una por elemento — no es una mejora de este change, es lo que ya emite el template (los dos hermanos lo tienen byte a byte igual). Tras la ronda 3 del juicio ambos ficheros quedan idénticos a la salida del generador, sin comentarios locales, así que no arrastran divergencia de hash ni `.origin` en regeneraciones futuras.

- [x] 3.3 **Merge manual** del `.origin` de `update-by-id`. El template ya trae `Obj.diffAtomic` con su cita `HR-PERSISTENCE-001` (a), así que lo único ausente era el guard de inmutabilidad de `code` (b), repuesto a mano junto a su import y envuelto en `#region customizations`. El comentario que explicaba por qué el mapa i18n no necesita restauración manual (c) se perdió en la reconciliación y NO se repuso: su contenido está ahora en el propio comentario de `HR-PERSISTENCE-001`, que dice lo mismo (el delta emite el mapa completo) — duplicarlo era ruido. Los tests 7.1/7.2 cubren ambas piezas por comportamiento, no por comentario.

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
- [x] 5.4 Verificar que el data-access GraphQL selecciona `labelI18n` y `translatedLocales` tanto del propio agregado como de la relación `definition`; `labelI18nSearchText` está deliberadamente ausente porque no se expone en el SDL (seleccionarlo sería un error de GraphQL en tiempo de ejecución).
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

- [x] 8.1 `node scripts/packager/publish.mjs` y commitear el mirror: el packager copia `backend/**` y `frontend/src/@aurora/**`, así que sin esto `cli-template-drift-check` falla en el PR.
- [x] 8.2 Confirmar que el drift regenerado se limita a las rutas de este change (sin drift preexistente ajeno colándose).

## 9. Quality gates (contexto fresco — NO el implementador)

- [x] 9.1 `judgment-day` ejecutado: TRES rondas de revisión dual ciega (6 jueces en total, contexto fresco, skills inyectadas por ruta) + 3 iteraciones de arreglos. La ronda 1 destapó el error en inglés crudo y la cita de regla equivocada; la ronda 2 destapó que MI arreglo de la ronda 1 había empeorado el sistema (cuerpo sin `statusCode` → el error no llegaba al usuario; claves i18n en el lado que nadie lee); la ronda 3 cerró con `message` como vía de degradación, claves muertas borradas y `HttpStatus` en vez de literal. La calidad de los tests se juzgó por MUTACIÓN, no por presencia: quitar el guard hace fallar 2 tests, cambiar `diffAtomic` por `diff` hace fallar 1, y quitar cualquier campo del cuerpo del error hace fallar el test de forma. Veredicto: APPROVED (cierre sin 4ª ronda autorizado explícitamente por el usuario). Sugerencias restantes en los follow-ups 10.6/10.7.
- [x] 9.2 Evaluado: el gate de seguridad NO aplica: el diff no toca autenticación, autorización, guards, secretos, endpoints nuevos, uploads, queries crudas ni manejo de tokens. Dejar constancia de la evaluación.

## 10. Post-archive

- [x] 10.1 `/business-rules:promote` ejecutado sobre el archive: **no-op confirmado**, cero cambios en el catálogo. Matiz sobre el mecanismo: el parser localiza los dos identificadores citados en la sección y los trata como `mantiene` (no como "ninguna acción declarada"), porque la sección los menciona aunque sea para decir que BR-001 NO gobierna este agregado. El resultado es el mismo — ninguna regla se modifica — pero conviene saber que el parser reacciona a la PRESENCIA del ID, no a la semántica de la prosa.

- [ ] 10.2 Registrar como follow-up la generalización de la celda de traducciones a `@aurora`: tras este change hay CUATRO copias (`country`, `custom-field-group`, `custom-field-definition`, `custom-field-option`), y el design D7 de `centralize-langs` ya la preveía como componente compartido. Pertenece a Framework mode porque el generador es quien emite esos componentes.
- [ ] 10.3 Registrar follow-up: **documentar una regla de negocio para la inmutabilidad de `option.code`**. El código la aplica (guard en el update handler) pero el catálogo no la recoge; `BR-TOOLS-CUSTOM-FIELD-001` gobierna `definition.key`, otro agregado — la cita errónea que `main` arrastraba se retira en este change (judgment-day R1, hallazgo del Juez A).
- [ ] 10.4 Registrar follow-up de **Framework mode** (toca el generador, compartido con los tres módulos hermanos), del juicio del Juez B: (a) el form pre-rellena una traducción AUSENTE con el texto del idioma base, así que guardar sin escribir persiste una traducción falsa y apaga el icono de "falta traducción"; (b) borrar el contenido del campo permite eliminar la traducción del idioma BASE, que `data-i18n-management-ui` declara obligatoria e imborrable; (c) la pantalla de edición de una traducción no indica qué idioma se está editando (el contrato pide bandera + nombre); (d) `hasMissingTranslation` gatea por `isActive` del catálogo cuando el contrato manda gatear por `environment.lang.langs`.
- [ ] 10.5 Registrar follow-up: el título del requisito de i18n en `openspec/specs/custom-fields/spec.md` sigue nombrando `search_text`, columna que su propio cuerpo ya prohíbe. Renombrarlo exige una operación `RENAMED` en un change posterior — no se toca aquí porque el header debe permanecer byte-idéntico para que la fusión del archive lo empareje.
- [ ] 10.6 Registrar follow-up de alcance amplio (hallazgo de judgment-day R3, ambos jueces): **la mayoría de los errores traducidos del repo nunca llegan al usuario**. Un cuerpo de error con `translation` pero SIN `statusCode` no sobrevive la cadena: `HttpException.createBody` pasa el objeto tal cual (no rellena `statusCode`), `@nestjs/apollo` solo publica `extensions.originalError` si `response.statusCode` es truthy, y el gate `hasOriginalError` del frontend exige `typeof statusCode === 'number'` — así que el error se descarta y NO sale ningún toast. Medido: 22 de 26 ficheros con `translation:` en un throw carecen de `statusCode` (el Juez A contó 72 de 76 puntos de llamada), incluidos `reporting-assert-valid-color`, los 8 de `tools/procedure` + `tools/migration` (cuyos propios comentarios afirman que el toast funciona), `iam/account`, `gap-finder`, `hub` y `business-partner-portal`. Este change arregló 2 (option y su hermano definition) y añadió `message` como vía de degradación. Propuesta: un helper `throwTranslated*` que derive `statusCode` de la excepción y exija la clave, o una regla de lint — el invariante debe expresarse UNA vez, no repetirse en prosa en cada handler. Ojo con el drift ya existente: `iam-create-account.handler.ts` y `iam-update-account-by-id.handler.ts` mandan `statusCode: 401` dentro de un `ConflictException` (409).
- [ ] 10.7 Registrar follow-up menor: no hay test que fije la existencia de las claves `tools.error.*` en `frontend/public/i18n/tools/{en,es}.json`, que es la mitad portante del contrato — renombrarlas degrada el toast a una clave cruda sin que falle nada. Propuesta: un spec de frontend que lea los bundles y asevere que toda clave `<bc>.error.*` citada por un handler resuelve.
