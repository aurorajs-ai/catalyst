## 1. Línea base medida (antes de tocar nada)

- [ ] 1.1 Registrar la línea base con un escaneo propio para poder demostrar el progreso: cuerpos con `translation:` en `backend/src` sin `.spec.ts` (esperado **76**), sin `statusCode` (**72**), con `placeholders:` (**20**), ficheros de producción afectados (**21**). Si los números difieren de los del design, `main` ha cambiado — reconciliar ANTES de seguir, no continuar sobre una premisa vieja.
- [ ] 1.2 Registrar la línea base de claves: claves `translation` distintas lanzadas por el backend (esperado **60**), cuántas resuelven en `en.json` **y** `es.json` (**3**), cuántas usan un primer segmento camelCase inexistente (**44**: 39 `gapFinder.`, 5 `businessPartnerPortal.`).
- [ ] 1.3 Confirmar que sigue sin haber sub-scope de generador: `grep -rn "translation:" packages/cli/src/templates/codegen/` debe devolver sólo comentarios de código y claves de navegación del frontend, ningún cuerpo de excepción. Si aparece un cuerpo de error, PARAR: hay que declarar un sub-scope de Framework mode sobre la plantilla `.eta`.

## 2. La fábrica en `@aurorajs.dev/core-back` (TDD)

TDD ACTIVO. Runner: `pnpm core:test` (acotado al fichero bajo prueba, no la suite entera). Escribir el test que FALLA, verlo fallar, y sólo entonces la implementación.

- [ ] 2.1 **RED** — `packages/core-back/src/domain/errors/translated-error.spec.ts`: por cada status del mapa, aseverar que la excepción devuelta es `instanceof` de la subclase estándar esperada, que `getStatus()` es el status pedido, y que el cuerpo (`getResponse()`) declara `statusCode` igual a ese status, más `error`, `message`, `translation` y `params`.
- [ ] 2.2 **RED** — test de que `exception.message` es el `message` del detalle y NO el nombre de la clase troceado ("Bad Request Exception"). Es la vía de degradación que exige el spec; sin esta aserción nadie nota si se pierde.
- [ ] 2.3 **RED** — test de que un detalle sin `params` produce un cuerpo válido (la clave es opcional) y de que `params` viaja tal cual, sin renombrar.
- [ ] 2.4 **GREEN** — `packages/core-back/src/domain/errors/translated-error.ts` según design D1: el mapa cerrado `HttpStatus → { exception, error }` con `as const`, el tipo `TranslatedErrorStatus` derivado del mapa (patrón const-map obligatorio del proyecto), la interfaz `TranslatedErrorDetail` (con `message` y `translation` obligatorios, `params` opcional y **sin** `placeholders`), y la función `translatedError(status, detail): HttpException` que DEVUELVE la excepción.
- [ ] 2.5 Cubrir en el mapa los 8 status que necesitan los 72 sitios: `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `UNPROCESSABLE_ENTITY`, `SERVICE_UNAVAILABLE`, `INTERNAL_SERVER_ERROR`. Verificar contra el inventario de 1.1 que no falta ninguno.
- [ ] 2.6 Barrel: `packages/core-back/src/domain/errors/index.ts` y su export en `packages/core-back/src/domain/index.ts`. Comprobar que `translatedError` se importa desde `@aurorajs.dev/core-back` sin deep-path (`HR-BARRELS-001`).
- [ ] 2.7 **Prueba de mutación** de 2.1–2.3: quitar `statusCode` del cuerpo que construye la fábrica debe hacer fallar el spec; quitar `error` también; cambiar la subclase de una fila del mapa también. Un test que pasa con la lógica rota es un hallazgo a corregir, no cobertura.
- [ ] 2.8 `pnpm core:test` en verde y `pnpm core:build` sin errores de tipos.

## 3. El guard de contrato (TDD, y es el marcador de progreso de la migración)

Runner: `pnpm test:i18n-errors`. Se escribe ANTES de migrar y debe nacer **rojo** con los 72 cuerpos y las 57 claves ausentes: el guard es la lista de tareas ejecutable de los grupos 5–7.

- [ ] 3.1 **RED** — `scripts/i18n/translated-errors.test.ts` (`node --import tsx --test`, patrón de `scripts/framework-boundary.test.ts`). Escanea `backend/src/**/*.ts` excluyendo `.spec.ts` y localiza todo cuerpo que contenga `translation:`, tanto en `throw new XxxException({...})` como en `return new XxxException({...})` (los mappers de `launch-study.handler.ts` usan la segunda forma; un escáner que sólo mire `throw` deja 2 cuerpos fuera).
- [ ] 3.2 **RED** — aserción 1: todo cuerpo localizado lleva `statusCode`. Debe reportar los 72 incumplimientos por fichero y línea, no un booleano — el mensaje de fallo es lo que guía la migración.
- [ ] 3.3 **RED** — aserción 2: ningún cuerpo declara `placeholders:` (20 incumplimientos hoy).
- [ ] 3.4 **RED** — aserción 3: la clave resuelve en `en.json` **y** en `es.json`. El primer segmento debe ser un **directorio real** bajo `frontend/public/i18n/` — esa exigencia es la que detecta estructuralmente las 44 claves camelCase, sin enumerarlas. Contemplar el caso de la clave global (`Errors.UniqueConstraint`), que resuelve contra el bundle raíz `frontend/public/i18n/<lang>.json` y no contra un directorio de scope.
- [ ] 3.5 **Prueba de mutación** del guard, con fixtures temporales: un cuerpo sin `statusCode` debe hacerlo fallar; un `placeholders` debe hacerlo fallar; borrar una clave de `es.json` debe hacerlo fallar; una clave con scope camelCase debe hacerlo fallar. Sin esto el guard puede estar pasando por vacío (por ejemplo, con un escáner que no encuentra ningún cuerpo).
- [ ] 3.6 Script `test:i18n-errors` en el `package.json` raíz, siguiendo la forma de las suites de tooling existentes.
- [ ] 3.7 Ejecutarlo y **dejar constancia del rojo inicial** (nº de incumplimientos por aserción). Es la medida contra la que se contrasta el verde final.

## 4. CI y scaffold del guard

- [ ] 4.1 Añadir el paso del guard a `.github/workflows/tooling-tests.yml`, como paso propio (no encadenado con `&&`), siguiendo la convención del workflow de que un fallo nombre la suite que rompió.
- [ ] 4.2 **Ampliar el filtro `paths:` de `tooling-tests.yml`** con `backend/src/**` y `frontend/public/i18n/**`. Hoy sólo dispara con `scripts/**`, así que un PR de producto que rompa el contrato NO ejecutaría el guard. Un guard que no se dispara es peor que ninguno.
- [ ] 4.3 Añadir `scripts/i18n/**` a los globs de `copyMonorepo()` en `scripts/packager/monorepo.mjs` y el script `test:i18n-errors` a la edición de `package.json` que hace el packager (design D6).
- [ ] 4.4 Actualizar `.github/workflows/cli-template-drift-check.yml` en lockstep: `scripts/packager/drift-check-paths.test.mjs` falla si un glob de `copyMonorepo()` no está representado en su `paths:`. Ejecutar `pnpm test:packager` para confirmarlo.

## 5. Migración por bounded context — tandas pequeñas primero

Cada tanda: ajustar primero los `.spec.ts` que asertan sobre el cuerpo viejo (deben fallar), migrar los cuerpos a `translatedError`, y comprobar que el contador del guard baja. Runner de los specs de backend: `pnpm --filter aurora-back test`. **Preservar el status de cada sitio**: la fábrica recibe el `HttpStatus` que la excepción actual ya produce; ningún status cambia en este grupo.

- [ ] 5.1 `reporting` (1 cuerpo) — `@app/reporting/report-category/shared/functions/reporting-assert-valid-color.function.ts`. Implementa `BR-REPORT-CATEGORY-001`; el predicado del hex no se toca.
- [ ] 5.2 `tools` (7 cuerpos, todos `new HttpException(body, status)`) — los 3 de `procedure` (`up-script`, `down-script`, `shared/services/tools-execute-procedure.service.ts`) y los 4 de `migration` (`up-script`, `down-script`, `run-scripts`, `shared/services/tools-execute-migration.service.ts`). Ojo: sus comentarios afirman hoy que el toast funciona — corregir o retirar esa afirmación al migrar, o el comentario se convierte en mentira nueva.
- [ ] 5.3 `tools` (2 cuerpos ya correctos) — migrar también `tools-update-custom-field-option-by-id.handler.ts` y `tools-update-custom-field-definition-by-id.handler.ts` a la fábrica, para que la forma correcta la produzca el mecanismo y no la disciplina. **No tocar** el guard de inmutabilidad ni la línea de `Obj.diffAtomic` con su cita `HR-PERSISTENCE-001`. El comentario de 15 líneas que explica el pipeline puede reducirse a una referencia a la fábrica: su contenido pasa a estar en el spec y en el guard.
- [ ] 5.4 `iam` (7 cuerpos) — `iam-create-account.handler.ts` (4) e `iam-update-account-by-id.handler.ts` (3), más los 2 sitios con `statusCode: 401` dentro de `ConflictException`, que pasan a **409** (design D7). **No** se cambia la clase a `ForbiddenException`. Los 6 `placeholders` de estos dos ficheros pasan a `params`.
- [ ] 5.5 Ajustar `iam-create-account.handler.spec.ts` e `iam-update-account-by-id.handler.spec.ts` a la forma nueva ANTES de migrar (deben fallar primero), incluyendo la aserción de que el cuerpo declara `statusCode: 409` y `params`, no `placeholders` ni `401`.
- [ ] 5.6 `hub` (4 cuerpos) — `@app/hub/app/shared/functions/hub-validate-redirect-uri.function.ts`. Implementa `BR-OAUTH-AUTHCODE-005`; las cuatro condiciones (URI requerida, inválida, esquema no permitido, con fragmento) quedan idénticas.
- [ ] 5.7 `o-auth` (1 cuerpo) — `@bridges/o-auth/client/adapters/o-auth-client-reader.adapter.ts` (`placeholders` → `params`). Sigue siendo un adapter cross-BC en `@bridges/` (`HR-BRIDGES-001`); no se mueve nada.
- [ ] 5.8 `tools` bridges (2 cuerpos) — `@bridges/tools/custom-field/adapters/tools-custom-field-definition-reader.adapter.ts` (2 `placeholders` → `params`).
- [ ] 5.9 `business-partner-portal` (5 cuerpos, 4 con `placeholders`) — `@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts`. `duplicatePrincipalContact` aplica `BR-BPP-004` y `passwordRequiredForAccess` cuelga de `BR-BPP-003`; ninguna condición cambia.
- [ ] 5.10 Ejecutar el guard tras cada tanda y anotar la bajada del contador. Al cerrar el grupo 5 deben quedar exactamente los 39 cuerpos de `gap-finder`.

## 6. Migración de `gap-finder` (39 cuerpos — tanda propia)

Más de la mitad del total, en 7 ficheros. Se hace al final para que un problema aquí no bloquee las tandas pequeñas.

- [ ] 6.1 `@app/gap-finder/pipeline/application/launch-study.handler.ts` (8 cuerpos, incluidos los 2 `return new XxxException(...)` de los mappers). **Preservar los status**: este fichero ya cumple `BR-GAPFINDER-017` con 422 para ticker desconocido y 503 para fuente caída — la fábrica recibe esos mismos status, no se degradan a 400.
- [ ] 6.2 `@app/gap-finder/ingestion/application/ingest-ticker.handler.ts` (7 cuerpos, 3 `placeholders`). Su `NotFoundException` (404) es del flujo de **ingesta**, que `BR-GAPFINDER-017` no gobierna: se preserva el 404, no se "alinea" a 422.
- [ ] 6.3 `@app/gap-finder/judgment/application/record-decision.handler.ts` (9 cuerpos, 1 `placeholders`).
- [ ] 6.4 `@app/gap-finder/judgment/application/close-position.handler.ts` (3 cuerpos).
- [ ] 6.5 `@app/gap-finder/engine/application/compute-study.handler.ts` (9 cuerpos, 1 `placeholders`).
- [ ] 6.6 `@app/gap-finder/backtest/application/backtest-runner.service.ts` (5 cuerpos, 2 `placeholders`).
- [ ] 6.7 `@api/gap-finder/judgment/resolvers/gap-finder-record-decision.resolver.ts` (4 cuerpos). Migrar los cuerpos **donde están**: que estas 4 validaciones dupliquen las de su handler es una tensión preexistente con `HR-FLOWS-001` declarada fuera de alcance (follow-up 12.2). No deduplicar aquí.
- [ ] 6.8 Guard en 0 incumplimientos de forma (aserciones 1 y 2). Sólo debe quedar rojo lo del grupo 7.

## 7. Claves i18n del frontend

- [ ] 7.1 Renombrar las 39 claves `gapFinder.error.*` a `gap-finder.error.*` y las 5 `businessPartnerPortal.error.*` a `business-partner-portal.error.*` en los cuerpos del backend (design D4). El primer segmento debe coincidir literalmente con el nombre del directorio bajo `frontend/public/i18n/`.
- [ ] 7.2 Escribir las claves en `frontend/public/i18n/gap-finder/{en,es}.json` bajo el nodo `error` (39 claves × 2 idiomas). El texto sale del `message` inglés que cada sitio ya tiene; las interpolaciones `{{param}}` deben coincidir con las claves del `params` de su cuerpo.
- [ ] 7.3 Escribir las claves de `business-partner-portal/{en,es}.json` (5 × 2).
- [ ] 7.4 Escribir las claves de `hub/{en,es}.json` (4 × 2: `redirectUriRequired`, `redirectUriInvalid`, `redirectUriInvalidScheme`, `redirectUriHasFragment`).
- [ ] 7.5 Escribir las claves de `iam/{en,es}.json` (5 × 2: `uniqueEmail`, `uniqueCode`, `uniqueUsername`, `userBlockRequired`, `insufficientPermissions`).
- [ ] 7.6 Escribir las claves de `o-auth/{en,es}.json` (1 × 2: `clientNotFound`).
- [ ] 7.7 Completar `tools/{en,es}.json` con las claves de `migration`/`procedure` y de los dos bridges que faltan; verificar de paso que no quedan claves huérfanas de nombres antiguos (`ddlExecutionFailed`, `upScriptMissing`, `downScriptMissing` conviven hoy con sus variantes `migrationUpScriptMissing`/`migrationDownScriptMissing` — conservar sólo las que el backend lanza tras la migración).
- [ ] 7.8 Verificar que `Errors.UniqueConstraint` sigue resolviendo contra el bundle raíz `frontend/public/i18n/{en,es}.json` y que el guard no lo reporta como fallo.
- [ ] 7.9 `pnpm test:i18n-errors` en **verde**: 0 incumplimientos en las tres aserciones. Contrastar con el rojo inicial anotado en 3.7.

## 8. Verificación cruzada de todo el repo

- [ ] 8.1 `pnpm core:test` y `pnpm core:build` en verde.
- [ ] 8.2 `pnpm --filter aurora-back test` en verde. Prestar atención a `sap-integration/application/consumers/sap-ingest-handler.spec.ts`: su fixture emula el cuerpo de `Errors.UniqueConstraint`, que ya era correcto — comprobar si hay que tocarlo ANTES de tocarlo.
- [ ] 8.3 `pnpm back:lint` en verde (el boundary cross-BC de `eslint-plugin-boundaries` sigue sin violarse; la fábrica se importa del barrel público de core-back, no de otro `@app`).
- [ ] 8.4 `pnpm test:packager` y `pnpm test:hooks` en verde tras tocar los globs del packager.
- [ ] 8.5 Barrido final: `grep -rn "placeholders:" backend/src` debe volver vacío, y ningún cuerpo con `translation:` debe carecer de `statusCode`.

## 9. Mirror del scaffold

- [ ] 9.1 `node scripts/packager/publish.mjs` y commitear el mirror. Sin esto `cli-template-drift-check` cae: dispara con cualquier cambio bajo `backend/**` o `frontend/**`, y 4 de los 21 ficheros migrados (`hub-validate-redirect-uri.function.ts`, los dos handlers de `iam/account`, `o-auth-client-reader.adapter.ts`) más los bundles i18n de `hub`/`iam`/`o-auth` viven también en `packages/cli/src/templates/`.
- [ ] 9.2 Confirmar que el drift regenerado se limita a las rutas de este change, sin arrastrar drift preexistente ajeno.
- [ ] 9.3 Verificar que el scaffold generado incluye `scripts/i18n/**` y el script `test:i18n-errors` en su `package.json` (design D6).

## 10. Documentación del mecanismo

- [ ] 10.1 Documentar la fábrica donde el próximo desarrollador (o Claude) la va a buscar: la skill `backend/.claude/skills/catalyst-handler-composer/SKILL.md` es el sitio natural, porque es la que se carga al componer un handler y es donde hoy alguien decide cómo lanzar un error. Una línea con la firma y el porqué del `statusCode`, no un tratado — el detalle vive en el spec.
- [ ] 10.2 Si la edición altera la `description` o los triggers de alguna skill, invocar `catalyst-update-skill-registry`. Si sólo cambia el cuerpo, el REGISTRY no necesita regenerarse.

## 11. Quality gates (contexto fresco — NO el implementador)

- [ ] 11.1 **Gate de seguridad**: el diff toca `@app/iam/account/**` (dos handlers, incluido el de validación de no escalado de privilegios) y `@app/hub/app/shared/functions/hub-validate-redirect-uri.function.ts` (validación anti-open-redirect de `/authorize`, `BR-OAUTH-AUTHCODE-005`). Superficie de seguridad tocada ⇒ `/security-review` sobre el diff, en contexto fresco, ANTES del gate del tier. Foco: que la migración no altere ninguna condición de las validaciones, y que el cambio de `statusCode` 401→409 no debilite ninguna clasificación del cliente.
- [ ] 11.2 **Gate del tier**: change Complex (21 ficheros, mecanismo nuevo de framework, guard de CI, cambio de contrato en dos specs) ⇒ `judgment-day`, revisión dual ciega en contexto fresco, arreglo de hallazgos confirmados y re-juicio. La revisión DEBE juzgar la calidad de los tests por **mutación**, no por presencia: por cada test nuevo, «¿fallaría si rompo la lógica que cubre?». Un test tautológico es un hallazgo a corregir.
- [ ] 11.3 Arreglar los hallazgos confirmados y re-ejecutar el gate hasta veredicto APPROVED.

## 12. Post-archive

- [ ] 12.1 Registrar follow-up: **`iam.error.insufficientPermissions` debería ser `ForbiddenException` (403)**, no `ConflictException` (409). Este change alinea el cuerpo al status real de la excepción, pero no corrige la semántica de la clase, que es un cambio observable en el cable y pertenece a la API de IAM (design D7).
- [ ] 12.2 Registrar follow-up: **`@api/gap-finder/judgment/resolvers/gap-finder-record-decision.resolver.ts` duplica 4 validaciones que su handler ya hace**, tensión preexistente con `HR-FLOWS-001` (dispatch único). Este change migra los cuerpos donde están; deduplicarlos es otro change.
- [ ] 12.3 Registrar follow-up: los specs `frontend-local-provider-login` (`### Requirement` con NOTE en dos sitios) declaran que «los toasts localizados requieren que el backend emita claves `translation`» como un follow-up pendiente. Tras este change esa nota es falsa y hay que retirarla; no se toca aquí porque exige un delta MODIFIED con el bloque completo del requisito y no cambia comportamiento.
- [ ] 12.4 Registrar follow-up: evaluar si el segundo camino de traducción — `message` como array de entradas estructuradas (`normalizeErrorMessage` en `graphql.ts`, alimentado por el `ArrayTypeHandler` de core-back) — debe converger con la fábrica o quedarse como camino independiente. Hoy funciona y este change no lo toca.
- [ ] 12.5 **NO** ejecutar `/business-rules:promote`: la sección `## Business rules affected` del proposal declara únicamente `mantiene` sobre siete reglas y ninguna regla nueva. No hay nada que cristalizar en el catálogo.
