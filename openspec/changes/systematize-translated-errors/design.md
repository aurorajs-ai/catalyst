## Context

Un error traducido de Aurora atraviesa cinco piezas antes de convertirse en un toast. Las cinco están
verificadas en código a fecha de hoy; los números vienen de un escáner sobre `backend/src`, no de una
estimación.

```
 1. backend                    throw new BadRequestException({ statusCode, message, translation, params })
                                                              └──────────────── el CUERPO ────────────┘
 2. @nestjs/common             HttpException.constructor: this.response = response   (VERBATIM)
    http.exception.js:49       initMessage(): this.message = response.message
                                              └─ sin `message`, exception.message es "Bad Request Exception"

 3. @nestjs/apollo 13.4.0      isHttpException = exceptionRef?.response?.statusCode && exceptionRef?.status
    apollo-base.driver.js:196  if (!isHttpException) return formattedError;   ← el cuerpo sin statusCode MUERE aquí
                        :222   error.extensions['originalError'] = exceptionRef.response

 4. frontend gate              hasOriginalError(): typeof original['statusCode'] === 'number'
    graphql.ts:50              → false ⇒ el error se filtra FUERA del array; cero toasts

 5. frontend traducción        translator(originalError.translation, originalError.params)
    graphql.ts:112             Transloco, CLIENT-side, desde frontend/public/i18n/<scope>/<lang>.json
```

Estado medido (escaneando todo cuerpo con clave `translation:`, incluidos los `return new
XxxException(...)` de los mappers, no sólo los `throw`):

| Medida | Valor |
| --- | --- |
| Cuerpos con `translation:` en `backend/src` (sin `.spec.ts`) | **76** |
| Cuerpos **sin** `statusCode` (paso 3 los descarta) | **72** |
| Ficheros de producción con al menos un cuerpo roto | **21** |
| Cuerpos que mandan `placeholders:` en vez de `params:` | **20** |
| Claves `translation` distintas que lanza el backend | **60** |
| Claves que resuelven en `en.json` **y** `es.json` | **3** |
| Claves cuyo scope no puede existir (camelCase vs carpeta kebab) | **44** |

Restricciones que enmarcan el diseño:

- **El frontend no se toca.** `GraphQLOriginalError` (`graphql.types.ts:16`) ya es el contrato
  correcto: `statusCode` obligatorio, `message`/`error`/`translation`/`params` opcionales. Decisión
  previa del proyecto: para un error nuevo se toca backend + i18n, nunca el handler.
- **No hay `formatError` propio.** `graphql-config.module.ts` no lo declara, así que rige el
  `createTransformHttpErrorFn()` por defecto del driver — el del paso 3.
- **`scopes: { keepCasing: true }`** en `app.config.ts` (puesto para arreglar el bug de los BC con
  guion, `o-auth`): el alias de scope **es** el nombre de la carpeta. Un scope camelCase no existe.
- **La convención de clave ya está especificada**, en `field-schema-generator`:
  `<bc-kebab>.error.<moduleCamel><FieldPascal>` con un escenario explícito de que
  `production-planning` se preserva literal y «NO se transforma a camelCase».
- **El precedente de forma completa ya existe dos veces**: a mano en
  `tools-update-custom-field-option-by-id.handler.ts:63` (con 15 líneas de comentario explicando por
  qué), y en el framework en
  `packages/core-back/.../drizzle-base.repository.ts:898` (`mapUniqueConstraintError`, que emite
  `statusCode` + `error` + `message` + `translation` + `params`). El framework ya sabe cuál es la
  forma; lo que falta es un sitio donde vivir.
- **Ninguna plantilla `.eta` del generador emite este patrón.** Verificado: las coincidencias de
  `translation:` en `packages/cli/src/templates/codegen/**` son comentarios (`// first translation:
  create the base row…`) y claves de navegación del frontend. No hay sub-scope de generador.
- **Sí hay espejo de scaffold**: el packager copia `backend/**`, y 4 de los 21 ficheros más los
  bundles i18n de `hub`/`iam`/`o-auth` viven también en `packages/cli/src/templates/`.

## Goals / Non-Goals

**Goals:**

- Que el invariante «un cuerpo traducido lleva `statusCode`, `message`, `translation` y `params`, y
  el `statusCode` coincide con el status real de la excepción» se exprese **una vez, en código
  ejecutable**, y no 76 veces en prosa y disciplina.
- Que sea **imposible de olvidar por construcción**: el status es el único dato de entrada, así que
  cuerpo y transporte no pueden divergir; y `placeholders` es un error de compilación.
- Que los 72 cuerpos roto pasen a llegar al usuario con su mensaje traducido, en `en` y `es`.
- Que un cuerpo mal formado o una clave inexistente **fallen en CI**, no en producción y en silencio.
- Que una app generada por `catalyst` **herede** el mecanismo y el guard, no sólo este repo.

**Non-Goals:**

- **Cambiar el status HTTP de ningún sitio existente**, salvo los dos `statusCode: 401` dentro de
  `ConflictException` de `iam/account`, que se alinean al 409 real. En particular, que
  `iam.error.insufficientPermissions` semánticamente debería ser `ForbiddenException` (403) y no
  `ConflictException` (409) es una decisión de semántica de API con su propio impacto en el cable —
  ver D7.
- **Tocar el frontend fuera de `public/i18n/`.** `graphql.ts`, `apollo.factory.ts` y el
  `GRAPHQL_ERROR_HANDLER` quedan byte-idénticos.
- **Tocar `packages/cli/src/templates/codegen/**`.** No hay nada que arreglar ahí (verificado).
  Regenerar el mirror del scaffold sí, pero eso es una consecuencia mecánica del packager.
- **Retirar la duplicación de validaciones** entre
  `@api/gap-finder/judgment/resolvers/gap-finder-record-decision.resolver.ts` y su handler (4
  validaciones repetidas, tensión preexistente con `HR-FLOWS-001`). Los 4 cuerpos se migran donde
  están; deduplicarlos es otro change.
- **Traducir a más idiomas que `en` y `es`.** Son los dos de `environment.lang.langs` hoy.
- **Unificar el camino de `message` como array estructurado** (`normalizeErrorMessage` en
  `graphql.ts`, que sirve al `ArrayTypeHandler` de core-back). Es un segundo camino de traducción,
  vivo y correcto, que este change no altera.
- **Convertir el invariante en una Harness Rule.** El daño ya queda cubierto por un test que falla en
  CI; una HR advisory encima sería ceremonia sin enforcement añadido (proporcionalidad del
  enforcement).

## Decisions

### D1 — El invariante vive en una fábrica tipada en `@aurorajs.dev/core-back`, con el status como único dato de entrada

**Decisión.** Un fichero nuevo en `packages/core-back/src/domain/errors/` que exporta:

```ts
// El mapa es la parte declarativa: una fila por status soportado, dos datos por fila.
const TRANSLATED_ERROR_EXCEPTIONS = {
  [HttpStatus.BAD_REQUEST]:          { exception: BadRequestException,          error: 'Bad Request' },
  [HttpStatus.UNAUTHORIZED]:         { exception: UnauthorizedException,         error: 'Unauthorized' },
  [HttpStatus.FORBIDDEN]:            { exception: ForbiddenException,            error: 'Forbidden' },
  [HttpStatus.NOT_FOUND]:            { exception: NotFoundException,             error: 'Not Found' },
  [HttpStatus.CONFLICT]:             { exception: ConflictException,             error: 'Conflict' },
  [HttpStatus.UNPROCESSABLE_ENTITY]: { exception: UnprocessableEntityException,  error: 'Unprocessable Entity' },
  [HttpStatus.SERVICE_UNAVAILABLE]:  { exception: ServiceUnavailableException,   error: 'Service Unavailable' },
  [HttpStatus.INTERNAL_SERVER_ERROR]:{ exception: InternalServerErrorException,  error: 'Internal Server Error' },
} as const;

export type TranslatedErrorStatus = keyof typeof TRANSLATED_ERROR_EXCEPTIONS;

export interface TranslatedErrorDetail {
  /** Mensaje en inglés crudo. Vía de degradación, NO decoración — ver el razonamiento abajo. */
  readonly message: string;
  /** Clave i18n que resuelve Transloco CLIENT-side desde frontend/public/i18n/<bc-kebab>/. */
  readonly translation: string;
  /** Interpolaciones de la clave. El frontend lee `params`; `placeholders` no lo lee nadie. */
  readonly params?: Record<string, unknown>;
}

export function translatedError(
  status: TranslatedErrorStatus,
  detail: TranslatedErrorDetail,
): HttpException;
```

Call site:

```ts
throw translatedError(HttpStatus.BAD_REQUEST, {
  message: `color "${color}" is invalid. Must be a 7-character hex string matching #rrggbb.`,
  translation: 'reporting.error.invalidCategoryColor',
  params: { color },
});
```

**Por qué el status es el único dato de entrada.** Es el punto entero del diseño. Hoy el status vive
en dos sitios (la clase de la excepción y el campo `statusCode` del cuerpo) y **ya divergieron**: los
dos handlers de `iam/account` mandan `statusCode: 401` dentro de un `ConflictException` (409). Un
dato duplicado a mano diverge; la fábrica lo deriva, así que no puede.

**Por qué devuelve la excepción en vez de lanzarla.** El call site escribe `throw`. Tres razones:
el control de flujo queda visible para el lector y para el análisis de TypeScript sin depender de una
anotación `never`; los mappers que hoy hacen `return new UnprocessableEntityException({...})`
(`launch-study.handler.ts:320`) siguen siendo expresables sin cambiar de forma; y el criterio del
proyecto es explícito sobre implícito.

**Por qué `message` es obligatorio en el tipo.** No es decoración: `HttpException.initMessage()`
(`http.exception.js:69`) sólo lee `response.message`. Sin él, `exception.message` es el nombre de la
clase troceado — «Bad Request Exception» — y eso es lo que aparece en el log de Nest, en el `message`
del `GraphQLError` que construye el driver (paso 3, línea 213), y en el cuerpo REST del controller
que respalda el mismo handler. Es la vía de degradación cuando la clave i18n no resuelve.

**Por qué se preserva `instanceof`.** La fábrica instancia la subclase concreta del mapa, no una
subclase propia. Cualquier `catch (e) { if (e instanceof ConflictException) }` y cualquier
`expect(...).toThrow(NotFoundException)` de los `.spec.ts` existentes sigue funcionando. Y el driver
de Apollo sigue mapeando `httpStatus in apolloPredefinedExceptions` a su `code` GraphQL igual que
hoy.

**Alternativas consideradas:**

- **(B) Una jerarquía de subclases propias** (`TranslatedBadRequestException`, …). Rechazada: son 8
  clases para no añadir comportamiento, y una única `TranslatedHttpException(status, …)` rompería
  `instanceof BadRequestException` en código y tests existentes a cambio de nada.
- **(C) Un constructor de cuerpo suelto** — `throw new BadRequestException(translatedBody(HttpStatus.BAD_REQUEST, {...}))`.
  Rechazada: mantiene el status escrito dos veces, que es exactamente la duplicación que produjo el
  drift del 401. Empeora el diagnóstico sin quitar la causa.
- **(D) Un `formatError` propio en `graphql-config.module.ts`** que rellene `statusCode` desde
  `exception.getStatus()` cuando el cuerpo trae `translation`. Tentadora: arregla los 72 sitios con
  cero ediciones. Rechazada como mecanismo principal por tres motivos. Arregla el **síntoma en un
  transporte**: el mismo handler respalda controllers REST, cuyo cuerpo seguiría malformado. Deja el
  invariante **implícito**: nada impide escribir el siguiente cuerpo mal, sólo que el pegamento lo
  tapa. Y **bifurca un default vendorizado**: reimplementar `createTransformHttpErrorFn` nos ata a la
  forma interna de `@nestjs/apollo` en cada actualización. Tampoco resuelve `placeholders` (o lo
  resolvería normalizándolo, entronizando dos ortografías) ni la clave i18n inexistente, que son la
  mitad del problema real.
- **(E) Una regla de ESLint propia** que exija `statusCode` junto a `translation`. Ver D2.

### D2 — El enforcement es UN test de contrato estático, no un plugin de ESLint

**Decisión.** `scripts/i18n/translated-errors.test.ts`, ejecutado con `node --import tsx --test`
(script `test:i18n-errors`). Escanea `backend/src/**/*.ts` (excluyendo `.spec.ts`) y por cada cuerpo
que contenga `translation:` asevera tres cosas:

1. **Forma** — el cuerpo lleva `statusCode` (o, mejor, se construyó con `translatedError`).
2. **Nombre del parámetro** — no aparece `placeholders:`.
3. **Existencia de la clave** — la clave resuelve en `frontend/public/i18n/<scope>/en.json` **y** en
   `es.json`, donde `<scope>` es el primer segmento de la clave y **debe** ser un directorio real
   (lo que hace fallar automáticamente cualquier clave camelCase, D4).

**Por qué un test y no lint.** La aserción 3 es la mitad portante del contrato y **ESLint no puede
hacerla**: implica leer los bundles JSON del *otro* workspace. Un guard que sólo cubre la mitad de un
invariante enseña a confiar a medias. Además una regla propia exige un paquete-plugin local con su
build y su wiring, infraestructura que hoy no existe (el único plugin es
`eslint-plugin-boundaries`, de terceros), para conseguir menos de lo que da un fichero de test. Y el
repo ya tiene el patrón exacto para un contrato estático que cruza workspaces:
`scripts/framework-boundary.test.ts`, que lee fuentes de `packages/` y de `backend/` desde la raíz.
Extender el mecanismo que existe antes que añadir una capa nueva.

**Por qué vive en `scripts/` y no en un workspace.** El contrato **cruza la frontera**: el productor
está en `backend/src`, el consumidor en `frontend/public/i18n`. Ninguno de los dos lo posee. El runner
de tooling (`node --import tsx --test`, seis suites ya en `tooling-tests.yml`) es precisamente el sitio
de los chequeos de repo.

**Gotcha del CI que hay que cerrar en el mismo change.** `tooling-tests.yml` dispara con
`paths: ['.claude/hooks/**', '.claude/scripts/**', 'scripts/**', 'package.json', 'pnpm-lock.yaml', …]`.
Un PR que rompa el contrato tocando sólo `backend/src` **no ejecutaría el test**. Hay que añadir
`backend/src/**` y `frontend/public/i18n/**` al filtro. Un guard que no dispara es peor que ninguno,
porque genera confianza falsa.

### D3 — La forma canónica del cuerpo es `GraphQLOriginalError`, y el nombre del parámetro es `params`

`TranslatedErrorDetail` no declara `placeholders`. Como los 20 call sites pasan un **object literal**,
el excess property check de TypeScript los convierte en 20 errores de `tsc` — el compilador hace de
lista de tareas, no un grep.

Verificado antes de decidir: `placeholders` **no lo lee nada** en `packages/core-back`,
`packages/core-front`, `frontend/src/@aurora` ni `backend/src/@aurora`. No es un segundo camino que
haya que preservar; es una ortografía inventada que nunca funcionó. El frontend lee
`originalError.params` (`graphql.ts:112`), y el precedente del framework
(`mapUniqueConstraintError`) también emite `params`.

### D4 — La clave i18n es `<bc-kebab>.error.<camelCase>`; 44 claves se renombran

La convención ya está especificada en `field-schema-generator` (`<bc-kebab>.error.…`, con el escenario
que fija que `production-planning` se preserva literal). Con `scopes: { keepCasing: true }` el alias de
scope **es** el nombre del directorio, así que `gapFinder.error.*` y `businessPartnerPortal.error.*`
apuntan a scopes inexistentes: son irresolubles por construcción, no «claves que faltan».

Renombrados: `gapFinder.` → `gap-finder.` (39 claves) y `businessPartnerPortal.` →
`business-partner-portal.` (5). `hub.`, `iam.`, `o-auth.`, `tools.` y `reporting.` ya son correctos —
sus claves simplemente no existen en los bundles.

Esto es lo que hace que la aserción 3 de D2 sea **estructural** y no una lista: exigir que el primer
segmento sea un directorio real de `frontend/public/i18n/` detecta cualquier futura reincidencia
camelCase sin enumerar nada.

`Errors.UniqueConstraint` (el que emite `drizzle-base.repository.ts`) es la excepción legítima: es
una clave **global**, vive en la raíz `frontend/public/i18n/en.json` bajo el nodo `Errors`, y ahí
resuelve. El test debe contemplar el bundle raíz además de los de scope.

### D5 — Las 57 claves ausentes se escriben en este change, no se dejan como deuda

Sin ellas el test de D2 nace en rojo y la migración de D1 entrega un toast que imprime la clave cruda:
el usuario pasaría de «ningún mensaje» a «un mensaje ilegible». Media mejora que parece un bug nuevo.

El texto se redacta en `en` y `es` a partir del `message` inglés que cada sitio ya tiene, con las
interpolaciones `{{param}}` que su `params` ya provee. Es trabajo mecánico y voluminoso (57 × 2), y es
la parte que hace que el change se **note**.

### D6 — El mecanismo y el guard se envían en el scaffold (Framework mode explícito)

La fábrica va en `packages/core-back`, que se publica como `@aurorajs.dev/core-back`, así que toda app
generada la tiene disponible sin más. El **guard** no: `copyMonorepo()` sólo copia
`scripts/_catalog-runtime/**`, `scripts/business-rules/**` y `scripts/harness-rules/**`.

**Decisión: añadir `scripts/i18n/**` a esos globs** y el script `test:i18n-errors` a la edición de
`package.json` del packager. Si el guard sólo vive aquí, cada app generada puede reintroducir
exactamente el bug que este change cierra — y el objetivo declarado es que el invariante se exprese
una vez, no una vez *por repo*.

Consecuencia a no olvidar: `scripts/packager/drift-check-paths.test.mjs` falla si un glob de
`copyMonorepo()` no está representado en el `paths:` de `cli-template-drift-check.yml`. El glob nuevo
obliga a tocar los dos ficheros en lockstep.

### D7 — El `statusCode` se alinea al status real de la excepción; la clase NO cambia

Los dos handlers de `iam/account` mandan `statusCode: 401` en un `ConflictException`. La fábrica lo
hace imposible: pasan a 409.

**No** se cambia `ConflictException` por `ForbiddenException` para
`iam.error.insufficientPermissions`, aunque 403 sea el status semánticamente correcto. Motivos: es un
cambio observable en el cable (status HTTP y `code` GraphQL) que pertenece a la semántica de la API de
IAM, no al contrato de transporte de errores traducidos; y este change no debe salirse del carril de
su capacidad. Queda como follow-up.

Comprobado que el 401 falso **no** dispara el refresh de sesión: `apollo.factory.ts:104` exige
`statusCode === 401` **y** `message.startsWith('OAuthAccessToken not allowed')`. El daño real es que
el cuerpo miente respecto al status que el transporte devuelve.

Como el spec `iam-account-create-orchestration` **exige por escrito** tanto el `statusCode: 401` como
`body.placeholders.email`, la corrección obliga a un delta MODIFIED de esos dos requisitos. Un spec
que fija un cuerpo roto es peor que no fijarlo: convierte el bug en requisito.

### D8 — Estrategia de test y runners

TDD activo. Orden por pieza:

| Pieza | Test primero | Runner |
| --- | --- | --- |
| La fábrica (`translatedError`) | `packages/core-back/src/domain/errors/translated-error.spec.ts` — por cada status del mapa: cuerpo completo, `statusCode === status`, `instanceof` de la subclase esperada, `exception.message === detail.message`, `getStatus() === status` | `pnpm core:test` |
| El guard de contrato | `scripts/i18n/translated-errors.test.ts` — se escribe **antes** de migrar, y debe empezar **rojo** con los 72 sitios y las 57 claves; es el marcador de progreso de la migración | `pnpm test:i18n-errors` |
| Los 21 ficheros migrados | los `.spec.ts` existentes que asertan sobre el cuerpo se **ajustan primero** a la forma nueva (deben fallar), luego se migra | `pnpm --filter aurora-back test` |

**La calidad de los tests se juzga por mutación, no por presencia.** Aserciones que deben fallar al
romper la lógica: quitar `statusCode` del cuerpo que devuelve la fábrica ⇒ falla el spec de core-back
**y** el guard; cambiar `params` por `placeholders` en un call site ⇒ error de `tsc` **y** falla el
guard; borrar una clave de `es.json` ⇒ falla el guard; ampliar el mapa de status sin `error` ⇒ falla
el spec. Un test que pasa igual con la lógica rota es un hallazgo a corregir.

Los ficheros con cabecera `@aurora-catalyst-generated` se editan en sitio (`HR-CODEGEN-001`) y **no**
se les escribe test propio de la migración: su cobertura es el guard estático, que no depende de que
el fichero sobreviva un regen.

## Risks / Trade-offs

- **Volumen: 21 ficheros, 72 cuerpos, 114 entradas i18n en un solo change.** → El guard estático es
  el mitigante: no es una revisión a ojo, el rojo/verde enumera exactamente lo que falta. La
  migración se secuencia **por bounded context** (`reporting` → `tools` → `iam` → `hub` → `o-auth` →
  `business-partner-portal` → `gap-finder`) para que cada tanda sea revisable y el guard baje de 72 a
  0 de forma medible.
- **`gap-finder` concentra 39 de los 72 cuerpos** (más de la mitad) en 6 ficheros. → Se migra al
  final, como tanda propia, para que un problema ahí no bloquee las 6 tandas pequeñas.
- **Ficheros generados en el conjunto migrado.** → `HR-CODEGEN-001`: se editan en sitio y `.origin`
  reconcilia. Riesgo residual: un `catalyst generate --force` futuro sidelinea el fichero y la
  migración aparece en el `.origin`. El guard lo detecta en el siguiente CI, que es exactamente para
  lo que está.
- **Los `.spec.ts` existentes asertan sobre cuerpos malformados** (`iam/account` create y update,
  `tools/{migration,procedure}`, `sap-ingest-handler`). → Se ajustan primero, con el test en rojo
  antes del cambio de producción. Ojo con `sap-ingest-handler.spec.ts`: su fixture emula el cuerpo de
  `Errors.UniqueConstraint`, que ya es correcto — verificar si hay que tocarlo o no antes de
  hacerlo.
- **El mirror del scaffold se olvida y `cli-template-drift-check` cae en el PR.** → Tarea explícita
  de `node scripts/packager/publish.mjs` + commit del mirror, con el recordatorio de que el workflow
  dispara con cualquier cambio bajo `backend/**` o `frontend/**`.
- **Añadir `backend/src/**` al filtro de `tooling-tests.yml` hace que el workflow corra en casi todo
  PR de backend.** → Coste asumido y consciente: es un test estático de segundos sin base de datos ni
  build. La alternativa (un workflow nuevo dedicado) duplicaría el setup de pnpm/node para una única
  suite.
- **El mapa de status es un conjunto cerrado.** Un sitio que necesite un status no mapeado no
  compila. → Es deliberado: falla en `tsc` con un mensaje claro y se añade una fila al mapa (dos
  datos), en vez de degradar silenciosamente a `HttpException` genérica. Los 8 status del mapa cubren
  los 72 sitios actuales; se verifica al construir el mapa.
- **El texto de las 57 claves lo redacta quien implementa, no un traductor.** → Se deriva del
  `message` inglés que cada sitio ya tiene; el `es` es traducción directa. Riesgo de calidad
  editorial, no funcional; el gate de verificación lo revisa.

## Migration Plan

Sin migración de datos ni de esquema. El despliegue es un deploy normal de backend + assets del
frontend. Los bundles i18n son estáticos y se sirven desde `public/`, así que backend y frontend
deben desplegarse juntos: un backend nuevo con bundles viejos imprime la clave cruda (degradación
visible, no error), y un backend viejo con bundles nuevos simplemente no usa las claves nuevas.
Rollback: revertir el commit; ningún estado persistido cambia.

## Open Questions

Ninguna que bloquee la implementación. Dos decisiones deliberadamente aplazadas a follow-up y ya
declaradas como non-goals: el 403-vs-409 de `insufficientPermissions` (D7) y la deduplicación del
dispatch del resolver de `gap-finder/judgment` (`HR-FLOWS-001`).
