## Why

**Los errores traducidos del backend casi nunca llegan al usuario.** De los 76 cuerpos de error con
clave `translation:` que hay hoy en `backend/src`, **72 (en 21 ficheros) no salen por pantalla**: no
hay toast, no hay mensaje, el error se descarta en silencio. Medido con un escáner sobre el árbol de
fuentes, no estimado.

La causa es una pieza que hay que poner a mano en cada cuerpo y que nada obliga a poner:

```
throw new BadRequestException({ translation, params })      ← falta statusCode
        │
        ▼
HttpException.constructor  →  this.response = response      (verbatim; NO rellena statusCode)
        │                     backend/…/@nestjs/common/exceptions/http.exception.js:49
        ▼
ApolloDriver.createTransformHttpErrorFn
   const isHttpException = exceptionRef?.response?.statusCode && exceptionRef?.status;
   if (!isHttpException) return formattedError;              ← sale por aquí
        │                  @nestjs/apollo@13.4.0/dist/drivers/apollo-base.driver.js:196
        ▼
extensions.originalError  →  NUNCA se publica
        │
        ▼
frontend hasOriginalError(): typeof original['statusCode'] === 'number'  →  false
   frontend/src/@aurora/modules/graphql/graphql.ts:50
        ▼
el error se filtra fuera del array  →  cero toasts
```

`statusCode` en el cuerpo es una **precondición del transporte**, no decoración. Y hoy es un dato que
cada autor debe recordar duplicar: el `throw new BadRequestException(...)` ya dice 400, pero el cuerpo
lo tiene que repetir. Un invariante que se repite a mano 76 veces se rompe 72 veces — es lo que pasó.

Al inventariarlo aparecen **tres fallos más del mismo contrato**, todos verificados:

1. **20 cuerpos mandan `placeholders:` en vez de `params:`.** El frontend lee
   `originalError.params` (`graphql.ts:112`) y `placeholders` no lo lee **nadie** en todo el repo
   (grep sobre `packages/core-back`, `packages/core-front`, `frontend/src/@aurora`,
   `backend/src/@aurora`: cero consumidores). Son interpolaciones muertas: aunque el error llegase,
   el mensaje saldría con los `{{placeholders}}` sin sustituir.
2. **57 de las 60 claves `translation` que lanza el backend no existen en el frontend.** La clave la
   resuelve Transloco **client-side** desde `frontend/public/i18n/<bc>/*.json`; sólo resuelven
   `reporting.error.invalidCategoryColor`, `tools.error.customFieldDefinitionKeyImmutable` y
   `tools.error.customFieldOptionCodeImmutable`. Las otras 57 imprimirían la clave cruda.
3. **44 de esas claves usan un scope que no puede existir.** `app.config.ts` configura
   `scopes: { keepCasing: true }`, así que el alias de scope **es el nombre de la carpeta** (kebab).
   Las claves `gapFinder.error.*` (39) y `businessPartnerPortal.error.*` (5) apuntan a scopes
   `gapFinder`/`businessPartnerPortal` que no existen: las carpetas son `gap-finder` y
   `business-partner-portal`. La convención vigente ya está fijada en `field-schema-generator`
   (`<bc-kebab>.error.<...>`, con el escenario explícito de `production-planning`).

Y un **drift de status**: `iam-create-account.handler.ts` y `iam-update-account-by-id.handler.ts`
declaran `statusCode: 401` dentro de un `ConflictException` (409). Son los 2 únicos sitios con
`statusCode` además de los 2 de `tools`, y mienten: el cuerpo dice 401 y el transporte devuelve 409.
El spec `iam-account-create-orchestration` **lo exige así por escrito**, así que hay que corregir el
spec, no sólo el código.

El precedente correcto ya existe y se cerró hace un día
(`2026-08-05-align-custom-field-option-i18n`, follow-ups 10.6 y 10.7): el cuerpo completo en
`tools-update-custom-field-option-by-id.handler.ts:63` más un comentario de 15 líneas explicando por
qué cada campo es portante. **Ese comentario es el síntoma**: el invariante está expresado en prosa,
en un fichero, y no hay nada que lo aplique en los otros 20.

## What Changes

- **Una fábrica tipada en `@aurorajs.dev/core-back`** (`packages/core-back`) que construye el cuerpo
  completo a partir de UN dato — el `HttpStatus`. De él deriva la clase de excepción, el `statusCode`
  del cuerpo y el `error` (reason phrase), con lo que el status deja de poder divergir del cuerpo.
  Firma: `translatedError(status, { message, translation, params? })` devuelve la excepción concreta
  (`BadRequestException`, `NotFoundException`, …) para que el `throw` siga siendo explícito en el
  call site y `instanceof` siga funcionando. Ver design D1.
- **El tipo del detalle sólo admite `params`.** `placeholders` pasa a ser un error de compilación
  (excess property check), lo que convierte los 20 sitios muertos en 20 errores de `tsc`.
- **Migración de los 72 cuerpos en los 21 ficheros** a la fábrica: `reporting` (1), `tools` (7),
  `iam` (7), `gap-finder` (39), `hub` (4), `business-partner-portal` (5), `o-auth` (1), más el
  resolver de `@api/gap-finder`. Incluye los 9 `new HttpException(body, status)` de
  `tools/{migration,procedure}` y `gap-finder/ingestion`, cuyos propios comentarios afirman hoy que
  el toast funciona.
- **Renombrado de 44 claves al scope kebab** (`gapFinder.` → `gap-finder.`,
  `businessPartnerPortal.` → `business-partner-portal.`), alineándose con la convención que
  `field-schema-generator` ya fija.
- **Autoría de las 57 claves ausentes** en `frontend/public/i18n/<bc>/{en,es}.json` para
  `gap-finder`, `business-partner-portal`, `hub`, `iam`, `o-auth` y `tools`. Sin esto el test de
  contrato nace en rojo y el toast imprime la clave cruda.
- **Corrección del `statusCode: 401` dentro de `ConflictException`** en los dos handlers de
  `iam/account`: pasa a 409, el status real de la excepción. **Se mantiene la clase**
  `ConflictException`; que `insufficientPermissions` debería ser 403 es una decisión de semántica de
  API distinta y queda declarada como non-goal (design D7).
- **Un test de contrato estático** (`scripts/i18n/translated-errors.test.ts`, runner
  `node --import tsx --test`) que escanea `backend/src/**` y falla si un cuerpo con `translation:`
  no lleva `statusCode`, si usa `placeholders`, o si su clave no resuelve en `en.json` **y** en
  `es.json` del scope correspondiente. Un mecanismo, tres aserciones, cero infraestructura nueva de
  lint (design D2).
- **El guard se envía en el scaffold**: se añade `scripts/i18n/**` a los globs de `copyMonorepo()` y
  el script `test:i18n-errors` a la edición de `package.json` del packager, para que una app generada
  por `catalyst` herede el invariante en vez de poder reintroducirlo (design D6).
- **Se amplía el filtro de rutas de `tooling-tests.yml`** con `backend/src/**` y
  `frontend/public/i18n/**`: hoy el workflow sólo dispara en `scripts/**`, así que un PR de producto
  que rompa el contrato no lo ejecutaría.
- **Corrección de spec**: `iam-account-create-orchestration` exige literalmente `statusCode: 401` en
  un `ConflictException` y `body.placeholders.email`; ambos requisitos describen un estado que este
  change corrige.

**Sin cambios en el frontend fuera de los bundles i18n**: `graphql.ts`, `apollo.factory.ts` y el
`GRAPHQL_ERROR_HANDLER` quedan intactos. El contrato de cable (`GraphQLOriginalError`) ya es correcto;
lo que estaba mal es lo que el backend ponía dentro.

**No hay sub-scope de generador.** Verificado con grep sobre `packages/cli/src/templates/codegen/**`:
ninguna plantilla `.eta` emite un throw con `translation:` — las coincidencias son comentarios de
código (`// first translation: create the base row…`) y claves de navegación del frontend
(`translation: 'navigation.Scopes'`), no cuerpos de error. El patrón erróneo es **hand-written en los
21 ficheros**, no generado, así que no hay nada que arreglar en `packages/cli/src/templates/`. Lo que
sí hay es **espejo**: el packager copia `backend/**`, y 4 de los 21 ficheros viven también en
`packages/cli/src/templates/backend/packages/{hub,iam,o-auth}/`, por lo que hay que regenerar el
mirror o `cli-template-drift-check` cae.

## Capabilities

### New Capabilities

- `translated-error-contract`: el contrato de un error traducido del backend de punta a punta — la
  forma exacta del cuerpo, el mecanismo único que lo construye, la convención de nombres de la clave
  i18n, y el guard estático que impide que un cuerpo mal formado o una clave inexistente lleguen a
  `main`.

### Modified Capabilities

- `iam-account-create-orchestration`: dos requisitos cambian de contenido normativo. (a) «Validación
  de unicidad pre-INSERT con error localizado» exige `placeholders` en el cuerpo, la clave que el
  frontend no lee; pasa a exigir `params`. (b) «Validación de no escalado de privilegios» exige
  `statusCode: 401` dentro de un `ConflictException`; pasa a exigir que el `statusCode` del cuerpo
  coincida con el status real de la excepción (409).

## Business rules affected

Este change **no altera ninguna condición de negocio**: no cambia cuándo se lanza un error, sólo la
forma del cuerpo con el que viaja y la clave con la que se traduce. Las reglas que gobiernan los
agregados tocados se listan porque su sección `Implementa` apunta a ficheros que este change edita.

- `BR-REPORT-CATEGORY-001` — **mantiene**. `reporting-assert-valid-color.function.ts` implementa la
  validación del hex `#rrggbb`. El predicado no se toca; sólo el cuerpo del `BadRequestException`.
- `BR-BPP-004` — **mantiene**. El error `duplicatePrincipalContact` de
  `business-partner-portal-iam-provisioning.service.ts` es la aplicación de la unicidad del contacto
  principal. La condición no cambia.
- `BR-BPP-003` — **mantiene**. El error `passwordRequiredForAccess` del mismo servicio cuelga del
  flag `isUser`. Sin cambio semántico.
- `BR-OAUTH-AUTHCODE-005` — **mantiene**. `hub-validate-redirect-uri.function.ts` es la validación
  anti-open-redirect de `/authorize`. Los cuatro cuerpos se migran; las cuatro condiciones (URI
  requerida, inválida, esquema no permitido, con fragmento) quedan idénticas.
- `BR-GAPFINDER-017` — **mantiene**, y merece una nota porque parecía una contradicción: la regla
  exige **422** para un ticker que la fuente no reconoce y **503** para una fuente caída. El gate que
  la regla gobierna es `launch-study.handler.ts`, que ya usa `UnprocessableEntityException` (422) y
  `ServiceUnavailableException` (503) — cumple. El `NotFoundException` (404) de
  `ingest-ticker.handler.ts` pertenece al flujo de **ingesta**, que la regla no gobierna. Este change
  **preserva el status de cada sitio**: la fábrica recibe el `HttpStatus` que la excepción actual ya
  produce, así que ningún status cambia excepto los dos `401`→`409` de `iam`, declarados arriba.
- `BR-IAM-ACCOUNT-001` — **mantiene**. Gobierna el recálculo de `dPermissions` en cada emisión de
  token, no los cuerpos de error de los handlers de cuenta.
- `BR-TOOLS-CUSTOM-FIELD-001` y `BR-TOOLS-CUSTOM-FIELD-005` — **mantiene**. Los dos guards de
  inmutabilidad (`definition.key`, `option.code`) son precisamente los 2 sitios que ya están bien;
  se migran a la fábrica para que la forma correcta la produzca el mecanismo y no la disciplina, sin
  tocar la condición.

### Nuevas

Ninguna. El invariante que este change introduce es **arquitectónico** (cómo viaja un error), no de
dominio: su sitio es un requisito de spec y un test estático, no el catálogo de reglas de negocio.

## Harness rules applicable

Rutas que el change toca: `packages/core-back/src/**` (nuevo), `backend/src/@app/**` (18 ficheros),
`backend/src/@bridges/**` (2), `backend/src/@api/**` (1), `frontend/public/i18n/**`, `scripts/**`,
`.github/workflows/tooling-tests.yml`, `openspec/specs/**`.

- `HR-CODEGEN-001` (blocking) — **COMPLY**. Varios de los 21 ficheros llevan cabecera
  `@aurora-catalyst-generated`; se editan **en sitio** y `.origin` reconcilia. No se crea ningún
  módulo paralelo ni se excluye ningún fichero de la generación.
- `HR-PERSISTENCE-001` (blocking) — **COMPLY** por no intervención, y es un riesgo de reconciliación:
  los dos handlers de `tools` que se migran computan su delta con `Obj.diffAtomic` y llevan la cita
  de la regla. El diff de este change no puede tocar esa línea ni su comentario.
- `HR-BRIDGES-001` (blocking) — **COMPLY**. Los 2 adapters de `@bridges` que se migran siguen siendo
  adapters cross-BC en `@bridges/`; no se mueve nada ni se abre un import directo `@app/<otro-bc>`.
- `HR-FLOWS-001` (blocking) — **COMPLY**. No se añade ni se mueve dispatch. Se observa que
  `@api/gap-finder/judgment/resolvers/gap-finder-record-decision.resolver.ts` duplica 4 validaciones
  que su handler ya hace — una tensión con esta regla **preexistente**, que este change **no toca**
  (migra los 4 cuerpos donde están) y declara como follow-up.
- `HR-ACL-001` (blocking) — **COMPLY**. Cero `as unknown as`. La fábrica no necesita casts: recibe un
  `HttpStatus` y devuelve el tipo concreto de la excepción mapeada.
- `HR-BARRELS-001` (informational) / `HR-BARRELS-002` (blocking) — **COMPLY**. La fábrica se exporta
  por el barrel de `packages/core-back` (`domain/index.ts` → `src/index.ts`) y los 21 ficheros la
  importan desde `@aurorajs.dev/core-back`, el barrel público que ya usan. Ningún deep-path.
- `HR-MODES-001` (informational) — **COMPLY**. Este change es **Framework mode** de forma explícita:
  el mecanismo vive en `packages/core-back` y se envía en el scaffold, porque la pregunta «¿quién más
  necesita esto?» tiene como respuesta *toda app generada por catalyst*. Un helper local en
  `backend/src/@aurora` habría dejado el invariante fuera del alcance de los proyectos generados.
- `HR-PORTS-001` (blocking) — **no gobierna** (sus rutas son `backend/src/@aurora/**` y
  `frontend/src/@aurora/**`, que este change no toca), y conviene decir por qué tampoco aplica su
  espíritu: la fábrica es un **constructor de valor puro** (status + detalle → excepción), sin
  dependencia de runtime que invertir. `@app` ya importa `@aurorajs.dev/core-back` directamente en
  todo el backend; introducir un port para construir un objeto sería indirección sin inversión.
- `HR-MODULES-001` — **no gobierna**: sólo cubre `backend/src/@api/**/*.module.ts`, y no se toca
  ningún `.module.ts`.
- `HR-MODGRAPH-001` — **no gobierna**: no se toca
  `backend/src/@aurora/modules/authentication/*.module.ts`.

Ninguna regla `blocking` es VIOLADA — no hay halt.

## Impact

- **Nuevo en `packages/core-back`**: `src/domain/errors/` (la fábrica, su tipo de detalle, el mapa
  `HttpStatus → { exception, error }`) + su `index.ts` + export en `domain/index.ts`. Runner de sus
  tests: `pnpm core:test`.
- **Backend migrado**: 21 ficheros / 72 cuerpos, repartidos en `@app/{reporting,tools,iam,gap-finder,
  hub,business-partner-portal}`, `@bridges/{o-auth,tools}` y `@api/gap-finder`. Runner:
  `pnpm --filter aurora-back test`.
- **Specs de backend afectados por el cambio de forma**: los `.spec.ts` de `iam/account` (create y
  update), `sap-integration/application/consumers/sap-ingest-handler.spec.ts` (aserta sobre
  `translation: 'Errors.UniqueConstraint'`), y los de `tools/{migration,procedure}` — todos asertan
  hoy sobre cuerpos sin `statusCode`.
- **`@app/sap-integration/.../sap-ingest-handler.ts` NO se migra**: no construye cuerpos, sólo *lee*
  `response.translation === 'Errors.UniqueConstraint'` para el dedupe. El productor de ese cuerpo es
  `packages/core-back/.../drizzle-base.repository.ts:898`, que ya lo emite completo (statusCode +
  error + message + translation + params) y es el precedente de forma que la fábrica formaliza.
- **Frontend**: sólo `public/i18n/{gap-finder,business-partner-portal,hub,iam,o-auth,tools}/{en,es}.json`
  — 57 claves nuevas. Cero cambios en `frontend/src`. Runner de verificación: `pnpm front:build` no
  aplica (los bundles son assets); los cubre el test de contrato.
- **Tooling**: `scripts/i18n/translated-errors.test.ts` (nuevo), script `test:i18n-errors` en el
  `package.json` raíz, un paso más en `tooling-tests.yml` y su filtro `paths:` ampliado.
- **Packager / mirror**: `scripts/packager/monorepo.mjs` (glob `scripts/i18n/**` + edición de
  `package.json`) y `scripts/packager/drift-check-paths.test.mjs`, que falla si un glob de
  `copyMonorepo()` no está representado en el `paths:` del workflow de drift. Además hay que ejecutar
  `node scripts/packager/publish.mjs` y commitear el mirror: 4 de los 21 ficheros
  (`hub-validate-redirect-uri.function.ts`, los dos handlers de `iam/account`,
  `o-auth-client-reader.adapter.ts`) y los bundles i18n de `hub`/`iam`/`o-auth` viven también en
  `packages/cli/src/templates/`, y `cli-template-drift-check` dispara con cualquier cambio bajo
  `backend/**` o `frontend/**`.
- **Sin impacto en `packages/cli/src/templates/codegen/**`**: verificado, ninguna `.eta` emite este
  patrón.
- **Sin migración de datos, sin cambio de esquema, sin cambio de API GraphQL**. El único cambio
  observable en el cable es que los errores que hoy se pierden empiezan a llegar con su cuerpo
  completo, y que dos cuerpos de `iam` dejan de anunciar un 401 falso.
