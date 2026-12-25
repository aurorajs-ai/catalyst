---
id: T-2
title: El formulario de editar cuenta de IAM no carga los datos de la cuenta
status: Done
assignee: []
created_date: '2026-09-07 00:30'
updated_date: '2026-09-09 09:22'
labels:
  - 'tier:medium'
  - 'bc:iam'
  - 'kind:bug'
  - 'risk:data-loss'
  - 'lane:frontier'
  - 'path:direct'
milestone: m-2
dependencies: []
references:
  - openspec/changes/extend-iam-account-form-with-user-and-tooltips
priority: high
type: bug
ordinal: 2000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
El formulario de editar cuenta (`/iam/account/edit/:id`) abre con TODOS los campos vacios: Tipo en "Seleccionar", Codigo vacio, Email vacio, Tenants en "Seleccionar", Etiquetas en "Seleccionar" y Roles en "Seleccionar". El interruptor Activo aparece encendido. La cuenta si tiene esos datos: la fila de la lista los muestra correctamente.

Cuenta con la que se reprodujo, que es el dato que faltaba en el primer reporte: `carlos.rodriguez.palacin@gmail.com`, codigo ADMIN, tipo USER, id `e49586f6-bd9b-40b6-839e-84128ee87636`. URL exacta:
`http://localhost:4200/iam/account/edit/e49586f6-bd9b-40b6-839e-84128ee87636`.

Reproducido TRES veces el 2026-09-07: dos entrando desde el menu "..." de la fila en la lista, y una tercera navegando directamente a la URL con una sesion recien iniciada. En las tres el formulario quedo vacio, y en una de ellas se esperaron dos segundos adicionales antes de mirar, asi que no es un parpadeo de carga.

**El riesgo es real, no cosmetico.** El boton Guardar esta activo con el formulario vacio. Pulsarlo enviaria un update con los campos en blanco sobre una cuenta que si los tiene. No se ha comprobado si el payload parcial protege la fila; el diff atomico del proyecto podria salvarla, pero eso hay que medirlo, no suponerlo.

**Lo que ya se sabe del diagnostico.** Las ocho peticiones GraphQL de esa pantalla devuelven 200: los datos llegan del backend. El fallo esta en el binding del formulario, no en la lectura. El formulario de editar ROL (`/iam/role/edit/:id`) carga bien en la misma sesion, asi que no es un problema del patron de formularios sino de este en concreto.

**Solapamiento a tener en cuenta antes de arreglarlo.** El change abierto `extend-iam-account-form-with-user-and-tooltips` SUSTITUYE entero este formulario por uno combinado ACCOUNT + USUARIO. Puede que el arreglo correcto sea verificar que el formulario nuevo no hereda el fallo, en vez de parchear el que va a desaparecer. Decidir eso antes de tocar codigo.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Abrir `/iam/account/edit/:id` de una cuenta con datos muestra tipo, codigo, email, tenants, etiquetas y roles rellenos con los valores de la fila
- [x] #2 Existe un test que falla si el formulario deja de recibir los valores cargados
- [x] #3 Se ha medido que pasa hoy al pulsar Guardar con el formulario vacio, y el resultado esta escrito en las notas
- [x] #4 Se ha decidido y escrito si el arreglo va sobre el formulario actual o sobre el que trae `extend-iam-account-form-with-user-and-tooltips`
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Medir el comportamiento de Guardar con el formulario vacio, en una cuenta de usar y tirar, nunca en la propia. 2. Localizar el binding: comparar con el formulario de rol, que si funciona. 3. Decidir si se parchea el formulario actual o se verifica el del change abierto. 4. Test primero. 5. Arreglo.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-09-07: encontrado mientras se verificaba el panel de control de facturacion en el navegador. Ajeno a ese cambio, que es solo frontend del bounded context biller. No se pulso Guardar en ningun momento: se salio del formulario con Cancelar.

2026-09-08 — CAUSA RAIZ MEDIDA (navegador + base de datos de dev, sin escrituras).

Respuesta GraphQL real de IamFindAccountById para la cuenta ADMIN:
  HTTP 200
  data:   { "object": null }
  errors: [ "Cannot return null for non-nullable field IamAccount.dTenants." ]
  path:   ["object", "dTenants", 0]

El path senala el ELEMENTO 0, no el array. Comprobado en base de datos:

  code  | array_length(d_tenants,1) | elementos NULL
  ADMIN |                        15 |             12
  resto |                       1-4 |              0

La columna iam_account.d_tenants de la cuenta ADMIN contiene 12 elementos NULL. El schema declara
dTenants: [ID!]!, asi que el elemento nulo hace que GraphQL anule el objeto entero por propagacion
de no-nulidad. Ninguna otra cuenta tiene un solo NULL: por eso solo falla esta.

Control ejecutado con la misma query sobre otras tres cuentas (948a5308, 0efeac69, d315d0b4): las
tres devuelven el objeto completo, con dTenants de 1, 2 y 4 elementos y sin errores.

Por que la LISTA si funciona con la misma fila: iamPaginateAccounts devuelve rows: [JSON]!, un
escalar opaco que GraphQL no valida por dentro. La query de detalle usa el fragment tipado
IamAccountFields, donde el mismo dato si dispara la validacion.

CADENA DE SILENCIO en el frontend (tres eslabones, todos verificados en codigo):
1. apollo.factory.ts:281-284 — query usa errorPolicy: 'all', asi que Apollo resuelve en vez de fallar.
2. @aurora/modules/graphql/fetchers/query-find-by-id.ts:26 — map(result => result.data?.[key] ?? null):
   descarta result.errors sin mirarlo ni loguearlo.
3. account-detail.component.ts:144 — if (resolved?.item) { this.shell.setInitial(resolved.item); }:
   con null no hace nada y no avisa. El linkedSignal del formulario cae a sus valores por defecto.

Por que el interruptor Activo aparece encendido: account-form.component.ts:556 declara
isActive: init?.isActive ?? true. Es el fallback, no un valor cargado. Coincide visualmente con un
valor real, a diferencia de null / '' / [].

NOTA sobre el campo type: ya esta declarado nullable: false en blueprint/iam/account.aurora.yaml:34 y la
columna es NOT NULL en base de datos. El Tipo vacio del formulario no es un problema de nulabilidad
del campo, sino el fallback type: null del modelo cuando initial es null.

PENDIENTE del AC #3: falta pulsar Guardar. No se puede reproducir en una cuenta de usar y tirar sin
corromper a proposito su d_tenants, que es una escritura en la base de datos de dev. Requiere permiso.

2026-09-08 — AC #3 MEDIDO. Experimento controlado sobre una cuenta desechable, ya borrada.

Montaje: se clono una cuenta que carga bien (0efeac69) en la fila desechable
dead0000-0000-4000-8000-000000000001, con sus filas de iam_user, iam_tenant_account y
iam_role_account. Se verifico que su formulario cargaba COMPLETO. Despues se corrompio solo
d_tenants -> array[null, uuid]. Al recargar, el formulario quedo vacio. Eso prueba por experimento
que d_tenants con un elemento NULL es causa suficiente del sintoma.

RESULTADO 1 — Con el formulario vacio, el boton Guardar esta DESHABILITADO (button.disabled = true).
Corrige la premisa del reporte: no se puede pulsar. La proteccion es la validacion de campos
obligatorios vacios (Tipo y Tenants), no una defensa contra este fallo.

RESULTADO 2 — El boton se habilita en cuanto el usuario rellena lo obligatorio: Tipo, Tenants,
Nombre, Apellidos y Username. Requiere ademas que el validador async de unicidad de username
termine (dispara al perder el foco). Ese es el camino realista de perdida: el operador ve un
formulario vacio, cree que debe rellenarlo, y guarda.

RESULTADO 3 — El payload que sale en ese momento es destructivo:

  IamUpdateAccountById.payload = {
    id: null,                       <-- el formulario nunca recibio el id
    type: "USER", code: "", email: "", username: "throwaway-au2-editado",
    isActive: true, clientId: null, tags: [], scopes: [],
    tenantIds: ["586093fe-..."], hasAddChildTenants: false, roleIds: [],
    dApplicationCodes: [], dPermissions: {}, dTenants: [],
    user: { id: null, name: "...", surname: "...", langId: null, ... }
  }

Habria borrado code, email, clientId, tags, roleIds y langId de una cuenta que si los tenia.

RESULTADO 4 — La fila NO se modifico. GraphQL rechaza la mutacion antes de ejecutarla:

  "Variable \"$payload\" got invalid value null at \"payload.id\";
   Expected non-nullable type \"ID!\" not to be null."
  (y lo mismo para payload.user.id)

Verificado en base de datos despues de pulsar: type, code, email, username, is_active, client_id,
tags, scopes, d_tenants, las 2 filas de tenant, la fila de rol y el nombre del usuario, todos
intactos; updated_at sin cambiar.

CONCLUSION del AC #3: hoy la fila esta protegida, pero por accidente. Lo que la salva es que
payload.id sea null y que el input type declare ID!. Es una segunda no-nulidad la que tapa el
agujero, no una comprobacion deliberada. Si algun dia el formulario propagase el id de la ruta sin
el objeto cargado, la mutacion pasaria y el borrado seria real.

RESULTADO 5 — Al pulsar Guardar no aparece NINGUN aviso. Se instrumentaron los 3,2 s siguientes
buscando [data-sonner-toast], [role=status], [role=alert] y .toast: cero elementos. Para el usuario,
Guardar no hace nada. Es el mismo silencio que en la carga, y en el mismo sitio: el error de la
respuesta nunca llega a la interfaz.

Estado del dato: la fila desechable y sus filas relacionadas se borraron al terminar. La cuenta
ADMIN NO se ha tocado en ningun momento; sigue con sus 12 elementos NULL en d_tenants.

2026-09-08 — AC #1 CUMPLIDO. Dato reparado y formulario verificado.

Antes de reparar se comprobo que la pivote iam_tenant_account es fuente de verdad valida para esta
cuenta: 15 filas, las 15 apuntan a un iam_tenant vivo, ninguna con deleted_at, y los 3 elementos no
nulos que sobrevivian en d_tenants estan todos entre esas 15.

Reparacion aplicada:

  update iam_account
  set d_tenants = (select array_agg(ta.tenant_id order by ta.tenant_id)
                   from iam_tenant_account ta where ta.account_id = '<admin>'),
      updated_at = now()
  where id = 'e49586f6-bd9b-40b6-839e-84128ee87636';

  ANTES:   len 15, nulls 12
  DESPUES: len 15, nulls 0, fuera_de_pivote 0

Verificacion en el navegador: /iam/account/edit/e49586f6-... carga completo. Tipo Usuario, Codigo
ADMIN, email carlos.rodriguez.palacin@gmail.com, los 15 tenants, etiqueta TAG1, rol Administrator, y el
bloque Usuario con Jose Carlos / Palacin / English.

IMPORTANTE — esto repara el DATO, no el CODIGO. La cadena de silencio del frontend sigue intacta:
cualquier futura corrupcion vuelve a producir el mismo formulario vacio sin aviso. El AC #2 (test de
regresion) y el endurecimiento del frontend son el trabajo que queda en esta tarea.

HALLAZGO DERIVADO, movido a su propia tarea por la regla de congelacion de alcance: T-12, "Las
columnas derivadas de IamAccount no deben ser escribibles desde el payload". Prioridad alta, con
risk:security, porque el mismo hueco deja fijar dPermissions, que es el campo que lee el guard de
autorizacion. T-12 referencia a T-2.

2026-09-08 — REVISION Y MEDICION: la primera vía del arreglo se descarta, con datos.

Primer intento: hacer que `queryFindById` LANCE cuando la respuesta trae `result.error`, y capturarlo
en el resolver de cuenta. Paso los tests, pero la revision adversarial y una medicion posterior lo
tumbaron.

Correccion tecnica al diagnostico previo: con Apollo Client 4 y `errorPolicy: 'all'`,
`apollo.query()` NO devuelve un array `result.errors`. Devuelve `result.error`, un unico `ErrorLike`.
El array es la forma del nivel link, la que consume el `ErrorLink`. Verificado leyendo
`node_modules/@apollo/client/core/ApolloClient.d.ts` y `core/QueryManager.js`.

SEGUNDA FUENTE DE SILENCIO, que no se habia visto: el `ErrorLink` SI se ejecuta aunque
`errorPolicy` sea 'all' (vive por debajo, en la capa de links). Lo que descarta el error es
`extractGraphqlErrorTranslations` en `frontend/src/@aurora/modules/graphql/graphql.ts:98`:

    if (!hasOriginalError(error.extensions)) return false;

Un error de propagacion de no-nulidad lo genera el motor de GraphQL, no una excepcion del backend,
asi que no lleva `extensions.originalError` y el filtro lo tira. Ese filtro es la causa raiz del
silencio, y afecta a TODA la aplicacion, no solo a este formulario.

MEDICION con el Router real de Angular (spec desechable, ejecutado y borrado). Ruta cuyo ResolveFn
lanza, contra la misma ruta con un resolver que devuelve null:

  Caso                  | Resolver que LANZA                         | Resolver que devuelve null
  ----------------------|--------------------------------------------|---------------------------
  Navegacion por clic   | promesa RECHAZA; router.url NO cambia;      | navega y renderiza
                        | el outlet conserva el componente anterior   |
  Deep link (inicial)   | promesa rechaza; router.url = '/';          | navega y renderiza
                        | outlet raiz VACIO, textContent: ""          |
  Rechazo sin capturar  | real (tracker de proceso de Vitest)         | no aplica

Conteos verificados a mano: 61 resolvers usan `queryFindById`, 60 llevan cabecera
`@aurora-catalyst-generated`, solo 1 tiene `catchError`. Protegerlos exigiria tocar la plantilla de
`packages/cli/`, fuera de limites en solution mode.

Conclusion: el `throw` en el fetcher compartido cambia un silencio por otro peor — "pulso Editar y no
pasa nada" en 60 pantallas, y pantalla en blanco por enlace directo. Es exactamente lo que la
instruccion del humano prohibia.

Otros hallazgos confirmados de la revision:
- `errorPolicy: 'all'` existe para entregar datos parciales MAS errores. El throw los descarta antes
  de mirarlos.
- El `catchError` del resolver anadia un SEGUNDO toast sobre el que ya emite el `ErrorLink`.
- `handleNetworkError` es el metodo equivocado para un error GraphQL, pero cambiarlo a
  `handleGraphQLErrors` DEVOLVERIA el silencio, porque ese camino pasa por el filtro de arriba.
- `router.navigate()` en el constructor no detiene el resto del constructor: se renderiza un frame
  del formulario vacio antes de que la navegacion destruya el componente.

Un veredicto de la revision se descarto por falso: afirmaba que el AC #1 sigue incumplido porque el
diff es solo frontend. El revisor leyo el `.backlog` del worktree, que es copia del punto de rama y
no lleva las notas de esta tarea. El dato esta reparado y verificado en el navegador.

DECISION del humano: mover el arreglo al filtro. Revertir el throw; hacer que
`extractGraphqlErrorTranslations` (o una rama de reserva en el `ErrorLink`) deje de tirar al suelo un
error sin `extensions.originalError`; quitar el `catchError` del resolver; y mover la guarda de la
pantalla de cuenta del constructor a un `RedirectCommand` en el resolver. Cubre las 61 pantallas de
detalle y tambien los listados, sin deuda en las plantillas del CLI.

2026-09-08 — ARREGLO FINAL Y SEGUNDA REVISION. AC #2 cumplido.

El arreglo quedo en 39 lineas, en dos sitios:

1. `frontend/src/@aurora/modules/graphql/graphql.ts` — `extractGraphqlErrorTranslations` deja de
   descartar los errores sin `extensions.originalError` y les da un mensaje generico
   (`SomethingWentWrong`, clave ya existente y cargada eager). Esa era la causa raiz del silencio.
2. `frontend/src/app/domains/admin/apps/iam/account/data-access/account.resolvers.ts` —
   `accountDetailResolver` devuelve un `RedirectCommand` a `/iam/account` cuando el item vuelve
   nulo, asi el componente no llega a instanciarse con un item ausente y no hay parpadeo.

`query-find-by-id.ts` y `account-detail.component.ts` quedan SIN cambios: el primer intento se
revirtio entero.

Por que ese sitio y no el `ErrorLink`: `extractGraphqlErrorTranslations` es el unico punto por el
que pasan TODOS los errores antes de volverse aviso — la rama `next` del `ErrorLink` (lecturas con
`errorPolicy: 'all'`) y la rama `error:` (mutaciones, que usan `'none'`). Parchear el link habria
duplicado la traduccion al lado de la que ya existe.

Cobertura conseguida sin tocar mas ficheros: los otros tres fetchers (`query-find`, `query-get`,
`query-paginate`) heredan el mismo `errorPolicy` global y pasan por el mismo `ErrorLink` de la misma
instancia de ApolloClient, asi que el arreglo del filtro los cubre. Las mutaciones tambien.

SEGUNDA REVISION ADVERSARIAL — verificado en el runtime instalado, no de memoria:
- El `statusCode: 500` sintetico NO puede entrar en la recuperacion de sesion: `isAccessExpiry` se
  calcula con su propio helper leyendo `error.errors` crudo (`apollo.factory.ts:127-148`), aparte de
  esta funcion. Aguas abajo nadie consume `statusCode` salvo un `console.error`.
- `skipCodes` sigue funcionando igual: `getOAuthErrorCode` devuelve `undefined` sin `originalError`,
  asi que la guarda no se cumple y el error pasa. Los errores de OAuth suprimidos siguen suprimidos.
- El sondeo de salud no se ve afectado: usa `HttpClient` plano contra REST, no Apollo.
- `RedirectCommand` desde un observable dentro de un mapa de resolvers con nombre produce una
  REDIRECCION real, no una navegacion cancelada (`_router-chunk.mjs:3355`, `resolveNode`). Sin bucle
  posible: el destino resuelve `accountListResolver`, que nunca devuelve un `RedirectCommand`.

QUE VE EL USUARIO AHORA, que era la condicion que tumbo el primer intento:
- Clic en Editar con lectura fallida -> aviso "Algo salio mal" + vuelve a la lista.
- Enlace directo con lectura fallida -> redireccion real a la lista, con aviso. NO pantalla en blanco.
- Id inexistente -> el backend lanza NotFoundException, o sea 404 con `originalError`, asi que el
  aviso es explicativo, no generico.

AC #2 — CUMPLIDO. `account-detail.component.spec.ts:57-71` renderiza de verdad
(`fixture.detectChanges()`) y consulta el componente hijo real via `By.directive`. Verificado por
MUTACION dos veces, por el implementador y por el revisor: al quitar `[initial]="shell.initial()"`
de la plantilla el test falla con `expected null to deeply equal { id: '1', username: 'jdoe' }`, y al
reponerlo vuelve a verde. Antes ese binding se podia borrar con los tres tests en verde.

Tests: 56 en verde en los 4 ficheros del ambito. `ng build` sin errores. Prettier pasa en los cuatro
ficheros del diff; `graphql.spec.ts` lleva reformateo ajeno al cambio porque ya incumplia en HEAD y
el diff lo toca.

HALLAZGO DERIVADO -> T-13: el presupuesto de fallos del sondeo de billing-run no cuenta una lectura
nula, asi que un error persistente emite un aviso cada 3 s indefinidamente. Brecha PREEXISTENTE que
este cambio ensancha: antes ya ocurria con los errores que traian `originalError`, y ahora tambien
con los de nivel motor. Mecanismo verificado leyendo el codigo, no ejecutado contra un backend real.

PUERTA DE SEGURIDAD — evaluada y NO disparada, con motivo: el diff no toca autenticacion,
autorizacion, guards, secretos, endpoints nuevos, subidas de fichero ni manejo de tokens o sesion.
El camino de recuperacion de sesion se verifico intacto (ver arriba). Ademas el cambio REDUCE la
exposicion: el mensaje del error del motor se descarta y se sustituye por una clave i18n generica, en
vez de mostrar el texto crudo del servidor.

Dos avisos de la revision se descartaron por falsos, los dos por la misma causa: el revisor lee el
`.backlog` del worktree, que es copia del punto de rama y no lleva estas notas, y no ve la base de
datos. Afirmaba que los AC #1, #3 y #4 no constan y que la cuenta sigue sin poder editarse. Constan
desde las notas anteriores, y el dato se reparo y se verifico en el navegador con captura.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-08 10:53
---
Bloqueado: sin triage completo (falta tier, lane o path).
---

created: 2026-09-08 10:56
---
Triage completado para desbloquear: `lane:frontier` (tier:medium no cabe en el carril local, que solo acepta tier:minor) y `path:direct` (arreglo de binding sobre un formulario que ya existe; no necesita SDD).

Respuesta al AC #4, verificada en el codigo, no supuesta: el change `extend-iam-account-form-with-user-and-tooltips` YA esta en `main`. `account-form.component.ts` son 900 lineas con el bloque USUARIO y Signal Forms (`signalForm.user.name`, `signalForm.user.password`). No hay rama ni worktree abierto para ese change. Por lo tanto el fallo del 2026-09-07 se reprodujo SOBRE el formulario nuevo, no sobre el scaffold que iba a desaparecer. No hay nada que esperar: el arreglo va sobre el formulario actual.

Dato relacionado: la tarea 12.4 del change ("Camino EDIT USER: abrir cuenta USER -> bloque usuario visible con datos prellenados") sigue sin marcar. Es exactamente el smoke test que habria cazado este bug.
---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
PR #112 mergeada a `main` el 2026-09-08 (merge commit 61b5e750). Rama `fix/iam-account-form-binding`,
dos commits.

CAUSA RAIZ. `iam_account.d_tenants` de la cuenta ADMIN tenia 12 elementos NULL de 15. El schema
declara `dTenants: [ID!]!`, asi que un solo elemento nulo propaga la violacion de no-nulidad hacia
arriba y anula el objeto entero: HTTP 200 con `data.object = null` y el detalle en `errors`, con
`path: ["object","dTenants",0]`. La lista funcionaba con la misma fila porque `iamPaginateAccounts`
devuelve `rows: [JSON]!`, un escalar opaco que GraphQL no valida por dentro.

El error llegaba al cliente y se perdia en `extractGraphqlErrorTranslations`, que descartaba todo
error sin `extensions.originalError`. Ese campo solo lo anade el formateo de excepciones del
backend: un error del motor de GraphQL nunca lo lleva. Resultado: cero avisos, y el formulario caia
a sus valores por defecto, indistinguible de un alta vacia.

QUE SE ENTREGO.
- Dato reparado: `d_tenants` recalculado desde `iam_tenant_account` (15 filas sanas, ningun tenant
  borrado logicamente). Formulario verificado en el navegador con captura.
- `graphql.ts`: el filtro deja de descartar; esos errores caen a la clave generica
  `SomethingWentWrong`. Es el unico punto por el que pasan todos los errores antes de volverse
  aviso, asi que cubre los cuatro fetchers de lectura y tambien las mutaciones.
- `account.resolvers.ts`: `RedirectCommand` a la lista cuando el item vuelve nulo, antes de que el
  componente se instancie.
- Tres specs, uno de ellos validado POR MUTACION por dos agentes distintos.

QUE VE EL USUARIO AHORA. Clic en Editar con lectura fallida: aviso y vuelta a la lista. Enlace
directo: redireccion real con aviso, no pantalla en blanco. Id inexistente: 404 del backend, asi que
el aviso es explicativo.

UNA VIA DESCARTADA POR MEDICION. El primer intento hacia lanzar al fetcher compartido
`queryFindById`. Se revirtio entero tras medir con el Router real: dejaba la promesa rechazada y la
URL sin cambiar en los 60 resolvers generados que no capturan, y el outlet raiz VACIO por enlace
directo. 61 resolvers usan ese fetcher y 60 llevan cabecera `@aurora-catalyst-generated`, asi que
protegerlos habria exigido tocar la plantilla del CLI.

PUERTAS. Dos revisiones adversariales en contexto fresco. Puerta de seguridad evaluada y NO
disparada, con motivo escrito en las notas. CI en verde: `check` (CLI template drift) y `test`.

INCIDENCIA DE CIERRE. El primer push tumbo la puerta del espejo del packager — cuarta vez en este
repo (#83, #86, #91, #112). Se arreglo con `node scripts/packager/publish.mjs`, sin editar nada a
mano. Efecto colateral que conviene conocer: mientras el espejo falla, el job `test` ni siquiera
corre, porque se dispara por rutas bajo `packages/cli/`.

DERIVADAS, fuera de alcance por la regla de congelacion.
- T-12 (prioridad alta, risk:security): las columnas derivadas de `IamAccount` son escribibles
  desde el payload de actualizacion y REST no valida nada. Es lo que permitio que entraran los NULL.
  El mismo hueco alcanza a `dPermissions`, que es el campo que lee el guard de autorizacion.
- T-13: el presupuesto de fallos del sondeo de billing-run no cuenta una lectura nula, asi que un
  error persistente emite un aviso cada 3 s. Brecha preexistente que este cambio ensancha.

PENDIENTE SIN TAREA, para quien retome el change: la tarea 12.4 de
`extend-iam-account-form-with-user-and-tooltips` ("Camino EDIT USER: bloque usuario visible con
datos prellenados") sigue sin marcar. Es el smoke test que habria cazado este bug.
<!-- SECTION:FINAL_SUMMARY:END -->
