---
id: T-18
title: El Tipo de cuenta se puede cambiar en modo edicion pese al bloqueo declarado
status: Done
assignee: []
created_date: '2026-09-08 15:36'
updated_date: '2026-09-09 13:11'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:iam'
  - 'kind:bug'
  - 'risk:data-loss'
milestone: m-2
dependencies: []
references:
  - T-2
  - openspec/changes/extend-iam-account-form-with-user-and-tooltips
priority: medium
type: bug
ordinal: 63500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
El selector Tipo del formulario de cuenta se puede cambiar en modo EDICION, cuando el diseno del
change `extend-iam-account-form-with-user-and-tooltips` lo prohibe expresamente: "type queda
deshabilitado en modo EDIT (no se permite cambiar la naturaleza del account despues de creado)".

MEDIDO el 2026-09-08 en el navegador, sobre la cuenta ADMIN sana (no la corrupta), en
`/iam/account/edit/e49586f6-bd9b-40b6-839e-84128ee87636`:

- El control es `<button id="type" role="combobox">`. En el DOM NO lleva `disabled`, ni
  `aria-disabled`, ni `readonly`, ni `aria-readonly`. La propiedad `disabled` es `false`.
- Se abrio el desplegable, se selecciono "Servicio", y el valor CAMBIO de "Usuario" a "Servicio".
- El bloque USUARIO desaparecio de la pantalla, como corresponde a `type === SERVICE`.
- NO se pulso Guardar. Se recargo la pagina y la fila quedo intacta (`type = USER`), verificado en
  base de datos.

El bloqueo SI esta declarado en el codigo:
`frontend/src/app/domains/admin/apps/iam/account/features/account-form.component.ts:606`

    readonly(path.type, { when: () => this.mode() === 'edit' });

Su propio comentario (lineas 597-600) dice que bloquea "a traves del binding [formField]". Pista
para el diagnostico, no conclusion: en el DOM los controles enlazados por `[formField]` llevan
`name="ng.form0.<campo>"` (`ng.form0.code`, `ng.form0.email`, `ng.form0.user.name`), mientras que
`type`, `tenantIds`, `tags` y `roleIds` NO llevan ese prefijo. Si esos cuatro no pasan por
`[formField]`, el `readonly()` del esquema no les llega. HIPOTESIS SIN CONFIRMAR: hay que leerlo en
la plantilla.

## AMPLIACION 2026-09-09 — el defecto no es solo del formulario

Decision del usuario: una cuenta NO cambia de tipo nunca. Si el tipo es incorrecto, se borra la
cuenta y se crea otra. No existe camino de conversion, ni hay que construirlo.

LEIDO en el codigo (no medido todavia en base de datos):

1. `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts` NO valida
   el cambio de tipo. Valida unicidad, escalada de permisos y expansion de tenants. Nunca compara
   `payload.type` contra `existing.type`. El campo entra en el `Obj.diffAtomic` y se persiste.
   Consecuencia: bloquear el selector no cierra el agujero. La mutacion GraphQL lo sigue aceptando.
2. `iam-update-accounts.handler.ts` (actualizacion masiva) no menciona `type` en ninguna linea.
   Tampoco protege el invariante.
3. La fila `iam_user` NO se borra al cambiar el tipo. Ademas, la linea 205 del handler by-id lee
   `existing.type`, es decir el valor ANTIGUO, asi que el bloque que actualiza el usuario todavia se
   ejecuta en esa misma peticion. El resultado es una cuenta `type = SERVICE` con una fila de
   usuario viva colgando: incoherencia de dominio, no perdida de fila. Falta confirmarlo en una
   cuenta de usar y tirar.
4. Aurora tiene la propiedad `readonly: true` en el esquema YAML, pero significa "nunca editable":
   el codegen la excluye del render, del modelo y de los validadores, y el runtime devuelve 400 si
   la clave llega. NO sirve para `type`, que si se elige al crear. Al esquema le falta el concepto
   "editable solo en creacion". Llevar esa semantica al generador queda FUERA de esta tarea; se
   registra como pendiente aparte.
5. La regla no esta escrita en `blueprint/iam/business-rules/account.md`.

El error nuevo del backend necesita clave de traduccion en `backend/src/i18n/es/iam.json` y
`backend/src/i18n/en/iam.json`, siguiendo el patron de `iam.error.uniqueEmail`.

CONTEXTO. Este defecto lo cubre el item 12.4 del smoke test manual del change
(`openspec/changes/extend-iam-account-form-with-user-and-tooltips/tasks.md`, seccion 12). Los siete
items de esa seccion siguen sin marcar, aunque el codigo del change ya esta en `main`. Encontrado
mientras se cerraba T-2, que salio del mismo hueco de verificacion.

Ademas del comando declarado abajo, hay que ejecutar tambien la suite de frontend:
`pnpm --filter aurora-front test`.

Test command: pnpm --filter aurora-back test

Files to touch:
- frontend/src/app/domains/admin/apps/iam/account/features/account-form.component.ts
- frontend/src/app/domains/admin/apps/iam/account/features/account-form.component.html
- backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts
- backend/src/@app/iam/account/application/update/iam-update-accounts.handler.ts
- backend/src/i18n/es/iam.json
- backend/src/i18n/en/iam.json
- blueprint/iam/business-rules/account.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 En modo edicion el selector Tipo no se puede cambiar, ni por raton ni por teclado
- [x] #2 Existe un test de frontend que falla si el bloqueo de Tipo en modo edicion deja de aplicarse
- [x] #3 El handler iam-update-account-by-id rechaza un cambio de type con un error de conflicto, y existe un test que falla si esa guarda desaparece
- [x] #4 El handler masivo iam-update-accounts queda igual de protegido, o esta escrito por que no aplica
- [x] #5 El error nuevo tiene clave de traduccion en backend/src/i18n/es/iam.json y en backend/src/i18n/en/iam.json
- [x] #6 Se ha medido y escrito que le pasa a la fila iam_user al guardar una cuenta USER convertida a SERVICE
- [x] #7 Se ha comprobado si tenantIds, tags y roleIds sufren el mismo fallo de binding, y el resultado esta escrito
- [x] #8 La regla 'el tipo de una cuenta no cambia despues de crearla' esta escrita en blueprint/iam/business-rules/account.md con su identificador BR
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Criterio #7 — tenantIds, tags y roleIds (RESUELTO 2026-09-09)

La hipotesis escrita en la descripcion de T-18 era FALSA. Decia que `type` no pasaba por
`[formField]`. Si pasa: `account-form.component.ts:137-138` lo enlaza en un `<hlm-select
[formField]="signalForm.type">`. La cadena se rompe mas abajo.

MECANISMO REAL. Angular Signal Forms enruta un control NO nativo por su camino de custom-control,
que llama a `host.setInputOnDirectives('readonly', value)`. Eso solo aterriza si alguna directiva
del elemento anfitrion declara una entrada con ese nombre exacto. `HlmSelect`
(`frontend/libs/ui/select/src/lib/hlm-select.ts:19-24`) solo reenvia
`['disabled', 'value', 'isItemEqualToValue', 'itemToString']`, y el `BrnSelect` vendido no tiene
entrada `readonly` en absoluto. Como `hlm-select` tampoco es un elemento de formulario nativo, no
hay respaldo por atributo nativo. Resultado: `readonly` se descarta en silencio.

tenantIds / tags / roleIds:
- Los tres se enlazan por `[formField]` sobre `<au-multiple-search-select>`
  (`account-form.component.ts:273-275`, `:307-309`, `:337-339`).
- Ese componente (`frontend/src/@aurora/components/multiple-search-select/multiple-search-select.component.ts:67-76`)
  declara `disabled`, pero NO declara `readonly` ni `name`.
- Por tanto comparten EXACTAMENTE el mismo hueco estructural.
- PERO hoy no hay bug activo en los tres: el esquema nunca les declara `readonly()` ni
  `disabled()`. Lo unico que llevan es un `validate(path.tenantIds, ...)` en la linea 672, que este
  hueco no afecta.

CONCLUSION: defecto LATENTE en los tres, no manifiesto. Se activaria en cuanto alguien escriba
`readonly(path.tenantIds, ...)`. La regla practica para el futuro es: sobre estos componentes usar
`disabled(path.X, ...)`, nunca `readonly(path.X, ...)`.

## Hallazgo adicional no previsto en la tarea

`account-form.component.spec.ts`, bloque `describe('Edit-mode type lock')` (~lineas 174-217):
el test existente afirma solo `component.signalForm.type().readonly()`, es decir estado de esquema,
sin renderizar la plantilla (la cabecera del fichero lo dice en la linea ~126). Ese test PASA HOY
con el bug vivo. No es cobertura, es un test tautologico. Se repara dentro de esta misma tarea,
porque cae de lleno en el criterio #2.

## Evidencias de criterios (2026-09-09)

Todo lo de abajo lo verifico el ORQUESTADOR por su cuenta, no solo los agentes.

### Backend (criterios #3, #4, #5)
- Guarda por id: `iam-update-account-by-id.handler.ts:69`, region `#region type immutability`.
  Se coloca tras el `NotFoundException` y ANTES de la validacion de unicidad, de `Obj.diffAtomic` y
  de `updateByIdService.main`. Un rechazo no deja escritura parcial.
- Guarda masiva: `iam-update-accounts.handler.ts:32`. El camino masivo era PEOR que el de por id:
  no leia nada antes de escribir, asi que no habia ni un `existing` contra el que comparar. Ahora lee
  las filas del filtro con el `getService` YA INYECTADO (no cambia el grafo de DI) y aborta el lote
  entero si alguna discrepa.
- i18n: clave `error.typeImmutable` en `backend/src/i18n/es/iam.json` y `en/iam.json`, con la misma
  forma que `uniqueEmail`.

### Frontend (criterios #1, #2)
- `account-form.component.ts:610` — `disabled(path.type, ...)` en lugar de `readonly(path.type, ...)`.
- Comentario de las lineas 598-604 reescrito: el anterior afirmaba algo FALSO y fue lo que
  descarrilo el diagnostico original.

### Verificacion por MUTACION (lo decisivo)
No basta con que los tests pasen. Se rompio cada guarda a proposito y se midio que caen:

| Mutacion | Resultado |
| --- | --- |
| Base sin tocar | backend 42/42 verde, EXIT=0 |
| Backend: ambas guardas a `if (false)` | EXIT=1, caen 2 tests, EXACTAMENTE los de rechazo; 44 siguen verdes |
| Backend restaurado | 46/46 verde, EXIT=0 |
| Frontend: `when` del bloqueo a `false` | EXIT=1, cae 1 test: `disables the rendered type <button> in edit mode`; 44 verdes |
| Frontend restaurado | 45/45 verde, EXIT=0 |

Los tests de "mismo tipo permitido" siguen verdes SIN la guarda, que es justo lo que deben hacer:
no dependen de ella por accidente.

### Puertas de calidad
- `pnpm hr:lint-barrels` sale 2 con 294 violaciones EN TODO EL REPO. Ninguna esta ubicada en
  nuestros ficheros (comprobado por grep de ubicacion). Deriva previa, ajena a este cambio.
- Prettier: los `.ts` de backend y frontend pasan. Los `.json` de i18n fallan, PERO estan fuera del
  alcance que el proyecto aplica: el script `format` del backend es
  `prettier --write "src/**/*.ts" "test/**/*.ts"` — los JSON nunca han pasado por Prettier, y por eso
  llevan 4 espacios y sin salto final desde siempre. Reformatearlos serian 18 lineas de ruido por una
  norma que el repo no tiene. Se dejan como estan, deliberadamente.
- Ruido de `packages/core-back/dist` (regenerado por `pnpm install`) revertido, fuera del diff.

### Catalogo de reglas (criterio #8)
- `BR-IAM-ACCOUNT-002` escrita en `blueprint/iam/business-rules/account.md`, estado `active`,
  severidad `blocking`, 9 casos exhaustivos.
- `pnpm br:generate` EXIT=0 (110 reglas en 34 ficheros); `pnpm br:validate` EXIT=0, 0 errores,
  0 warnings.

### Criterio #6 — PENDIENTE, y con el enunciado corregido
Medir la conversion provocandola ya no es posible: la guarda la impide, y forzarla a mano seria
fabricar el dano que acabamos de prohibir. La pregunta util es la inversa y es de SOLO LECTURA:
hay ya cuentas SERVICE arrastrando una fila `iam_user` viva? Se preparo la sonda en el scratchpad,
pero el sandbox bloqueo su ejecucion (lee `.env` y abre conexion a la base de datos). Queda a
decision del usuario.

## Puertas de verificacion (2026-09-09) — y el fallo BLOQUEANTE que destaparon

Dos revisiones en contexto fresco, independientes entre si. Ambas encontraron EL MISMO fallo.

### Conformidad: APROBADO 5/5
El revisor de codigo comprobo punto por punto la peticion original del usuario. Lo decisivo: se
verifico que NO se construyo ningun camino de conversion (sin migracion, sin borrado en cascada de
`iam_user`, sin endpoint de conversion). Construirlo habria contradicho la decision del usuario.

### BLOQUEANTE — la guarda masiva era esquivable con `limit`/`offset`

La primera version de la guarda masiva leia las filas con `getService.main(queryStatement, ...)`,
reenviando el statement DEL CLIENTE. Eso es explotable, porque lectura y escritura consumen ese
statement de forma distinta:

- Lectura (`get` -> `toRqbFindConfig`) SI reenvia `limit`/`offset` al SQL
  (`packages/core-back/.../drizzle-base.repository.ts:968`).
- Escritura (`update` -> `compileWhereSql`) solo compila `translation.where`
  (`drizzle-base.repository.ts:145`). Un `UPDATE ... WHERE` no tiene ventana de paginacion.

La guarda inspeccionaba UNA PAGINA mientras la escritura tocaba el CONJUNTO ENTERO. Exploit
disponible para cualquiera con `iam.account.update`:

    iamUpdateAccounts(
      payload: { type: SERVICE }
      query: { where: { isActive: { eq: true } }, offset: 999999 }
    )

La lectura vuelve vacia por el offset, la guarda no salta, y el UPDATE convierte TODAS las cuentas
activas. Es la corrupcion masiva que BR-IAM-ACCOUNT-002 existe para impedir, y sin reparacion
posible: por decision de producto no hay conversion, asi que el remedio seria borrar y recrear cada
cuenta.

El orquestador verifico las dos afirmaciones en el codigo de core-back antes de aceptar el hallazgo.
No se acepto por confianza.

### El arreglo, y por que NO es el que propuso seguridad

Seguridad propuso contar (`IamCountAccountService`). Es seguro, pero un contador devuelve un numero:
el 409 no puede decir QUE cuenta bloqueo el lote. Quien desactiva 200 cuentas recibe un error sin id,
sin recuento y sin nada en la propia peticion que identifique la fila. Callejon sin salida.

Se adopto la propuesta del revisor de codigo: una SONDA ACOTADA. Se construye un statement NUEVO
(no se reenvia el del cliente) con el predicado de discrepancia dentro del `where`
(`{ and: [where del cliente, { type: { ne: payload.type } }] }`) y `limit: 1` propio.

- Cierra el bypass: la paginacion del cliente nunca se reenvia porque el statement lo construimos
  nosotros.
- Mismo coste que contar: materializa UNA fila.
- Ademas DEVUELVE al infractor, asi que el error lo nombra.

Implementacion: `iam-update-accounts.handler.ts:50-65`. Constructor SIN cambios (no se inyecto nada,
asi que no hubo riesgo de ciclo de DI). Clave nueva `error.typeImmutableBulk` con `{id}` y `{type}`
en `es` y `en`. El handler por id NO se toco: lee por clave primaria, nunca fue vulnerable.

### Verificacion por mutacion del arreglo (hecha por el orquestador)

| Mutacion | Resultado |
| --- | --- |
| Sonda reenviando `limit`/`offset` del cliente | EXIT=1, caen 3 tests, entre ellos el que reproduce el exploit |
| Sonda restaurada | 50/50 verde, EXIT=0 |

### Estado final medido
- backend `pnpm --filter aurora-back test --testPathPatterns 'src/@app/iam/account'`: 6 suites,
  50 tests, EXIT=0.
- frontend `ng test --include=...account-form.component.spec.ts`: 45 tests, EXIT=0.
- `prettier --check` sobre los handlers modificados: EXIT=0.
- `pnpm br:generate` y `pnpm br:validate`: EXIT=0, 0 errores, 0 warnings.
- Arbol: 10 modificados + 1 nuevo. Sin ruido.

### No bloqueantes, registrados y NO corregidos a proposito
- Enviar `type: null` explicito se rechaza bien, pero el mensaje describe un cambio que nadie pidio.
  Cosmetico.
- Leer-y-escribir sin transaccion: una fila insertada entre ambos pasos se escaparia. Es el MISMO
  patron que ya usaba la validacion de unicidad previa; este cambio no introduce nada nuevo.
- Accesibilidad: `disabled` saca el control del orden de tabulacion, asi que quien navegue por
  teclado no llegara al campo. `readonly` lo mantendria enfocable, pero Spartan no ofrece esa
  entrada. Coste real, sin alternativa hoy.
- Pre-existente, FUERA de alcance: `constraint` es suministrado por el cliente en todas las
  operaciones de account (`@Args('constraint')`), cuando el contrato del proyecto lo define como
  ambito de servidor. No hay aislamiento por tenant en account. Merece tarea propia.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-09-09 11:05
---
Alcance ampliado el 2026-09-09, con la tarea todavia en To Do (seccion 11 de catalyst-backlog: en To Do el alcance es moldeable). Motivo: se verifico que el backend acepta el cambio de tipo sin ninguna validacion, asi que arreglar solo el formulario dejaba el defecto vivo por API. Decision del usuario: una cuenta no cambia de tipo; el remedio a un tipo erroneo es borrar y crear. Se anaden backend, i18n y catalogo de reglas a Files to touch. Queda registrado como pendiente APARTE, no en esta tarea: llevar al generador la semantica 'editable solo en creacion', que hoy el esquema Aurora no tiene (readonly:true significa 'nunca editable' y romperia la creacion).
---

author: orchestrator
created: 2026-09-09 12:26
---
PR #119 abierto contra main: https://github.com/avvale/aurora-catalyst/pull/119
Commit de2db2e62 en la rama fix/iam-account-type-immutable.

La tarea NO se cierra todavia. Queda abierto el criterio #6 y por tanto la DoD #3.

El criterio #6 cambio de enunciado durante el trabajo, y conviene explicar por que. Pedia medir que
le pasa a la fila iam_user al convertir una cuenta. Con las guardas puestas esa conversion ya no es
alcanzable por API, y provocarla a mano seria fabricar el dano que acabamos de prohibir. El
mecanismo quedo establecido por lectura de codigo y esta escrito en las notas: la fila NO se borra,
y el bloque que actualiza al usuario todavia se ejecuta en la misma peticion porque lee
`existing.type`, el valor antiguo.

La pregunta que SI queda util es la inversa, y es de solo lectura: hay ya cuentas SERVICE
arrastrando una fila iam_user viva, es decir dano ya hecho antes de este arreglo? La sonda esta
preparada en el scratchpad de la sesion. El sandbox bloqueo su ejecucion porque lee backend/.env y
abre conexion a la base de datos. No se rodeo el bloqueo. Queda a decision del usuario ejecutarla o
cerrar el criterio con el analisis de codigo.

TRES PENDIENTES REGISTRADOS Y NO HECHOS A PROPOSITO, cada uno merece tarea propia:

1. `constraint` lo suministra el cliente en TODAS las operaciones de account (`@Args('constraint')`),
   cuando el contrato del proyecto lo define como ambito de servidor para aislamiento por tenant y
   filtro de permisos. Es la causa raiz que hizo alcanzable el bypass, y significa que hoy no hay
   aislamiento por tenant en cuentas mas alla de los permisos planos `iam.account.*`. Es el mas
   importante de los tres.
2. El esquema Aurora no tiene el concepto "editable solo en creacion". `readonly: true` significa
   "nunca editable" y romperia la creacion. Ese hueco es lo que obligo a escribir esta guarda a
   mano. Llevarlo al generador es un artefacto arquitectonico y exige consentimiento humano
   explicito (puerta CUARTA del CLAUDE.md raiz).
3. La seccion 12 del smoke test manual del change `extend-iam-account-form-with-user-and-tooltips`
   sigue con sus siete items sin marcar, aunque el codigo ya esta en main. De ese hueco salieron
   T-2 y T-18. Probablemente queden mas.
---

author: orchestrator
created: 2026-09-09 12:54
---
Espejo del packager regenerado y CI en verde. Commit b1c82d6eb, `chore(cli): regenerate the packager mirror for the iam account type guard` (8 ficheros, 563/61 lineas).

La PR #119 fallo la puerta `check` (drift espejo <-> fuente) en el primer push. Causa: el
orquestador no ejecuto `node scripts/packager/publish.mjs` antes de empujar, pese a existir memoria
explicita del proyecto que lo exige como paso fijo de pre-push. Es la SEXTA vez que esa puerta
tumba una PR en este repo, y la segunda por no consultar la lista (no por orden ni por contenido).

El caso era especialmente claro: el cambio tocaba CUATRO globs espejados a la vez (`backend/`,
`frontend/`, `blueprint/business-rules-index.json`, `docs/business-rules/INDEX.md`). No habia lectura
razonable del diff bajo la cual el espejo siguiera sincronizado.

Orden correcto, ya aplicado: reglas -> `br:generate`/`br:validate` -> espejo -> `pnpm test:packager`
-> push. `test:packager` paso con 219 tests, EXIT=0. Se verifico ademas que el espejo lleva de
verdad las dos guardas (`countService.main` en el handler masivo, `disabled(path.type` en el
formulario).

Estado del CI en el ultimo push: `check` pass, `test` pass (los dos jobs), `validate` pass.

NOTA: no proponer un hook de pre-push. Se evaluo y se descarto con datos el 2026-09-08 (el packager
tarda 2m15s, no hay comprobacion barata porque el espejo es una SALIDA DE BUILD y no una copia, y en
el carril headless un pre-push ejecutaria codigo escrito por el modelo con privilegios del
dispatcher). La memoria del proyecto lo marca como decidido.
---

author: orchestrator
created: 2026-09-09 13:11
---
Criterio #6 marcado, y conviene decir con que evidencia para que nadie lo lea de mas.

SE CIERRA CON ANALISIS DE CODIGO, NO CON MEDICION EN BASE DE DATOS. El criterio literalmente pedia
'medir'. Lo que hay es lectura de codigo: la fila `iam_user` no se borra, y el bloque que actualiza
al usuario se ejecuta igual en esa peticion porque lee `existing.type` (el valor antiguo). El
mecanismo esta establecido y escrito en las notas.

No se midio en base de datos por dos razones. Con las guardas puestas la conversion ya no es
alcanzable por API, y provocarla a mano seria fabricar el dano recien prohibido. Y la pregunta que
si quedaba util es otra: hay ya cuentas SERVICE arrastrando una fila de usuario viva, de antes de
este arreglo? Esa es de solo lectura y merece seguimiento propio; la sonda quedo escrita en el
scratchpad de la sesion, el sandbox bloqueo su ejecucion y NO se rodeo el bloqueo.

Si mas adelante alguien quiere esa medicion, el enunciado correcto es el inverso al de este
criterio, y no requiere reproducir nada: solo un SELECT que cruce `iam_account` con `iam_user`
buscando cuentas SERVICE con fila viva.
---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
El tipo de una cuenta (`USER` | `SERVICE`) ya no se puede cambiar despues de crearla. El invariante
vive ahora en el dominio, no en la pantalla.

PR #119, fusionada en main el 2026-09-09 (merge 4b393c1fe). Dos commits: de2db2e62 (funcional) y
b1c82d6eb (espejo del packager).

## Lo que se entrega

- `iam-update-account-by-id.handler.ts:69` — rechazo 409 antes de cualquier escritura y antes de
  cualquier evento. Un rechazo no deja estado parcial.
- `iam-update-accounts.handler.ts` — DECIDE con `count`, DESCRIBE con una sonda acotada aparte.
- `account-form.component.ts:610` — `disabled(path.type, ...)` en vez del `readonly()` que Signal
  Forms descartaba en silencio.
- Tres claves i18n en `es` y `en`.
- `BR-IAM-ACCOUNT-002` en el catalogo, con tabla de 9 casos.

## Lo que hace este trabajo distinto de "arreglar el formulario"

La tarea describia un defecto de UI. Era un invariante de dominio sin guardian. El backend aceptaba
el cambio por GraphQL sin validar nada, y el camino masivo era peor todavia: no leia nada antes de
escribir. Bloquear el selector no habria cerrado el agujero, solo lo habria escondido.

Ademas se corrigieron dos afirmaciones falsas que habia en el repositorio: la pista escrita en la
propia T-18 (decia que `type` no pasaba por `[formField]`; si pasaba) y un comentario del componente
que atribuia el bloqueo a un mecanismo que no existia. Un comentario equivocado costo un dia de
diagnostico en la direccion contraria.

## La leccion tecnica que merece sobrevivir a la tarea

Una guarda que LEE filas para decidir si rechaza una escritura masiva es esquivable, porque lectura
y escritura consumen el `QueryStatement` de forma distinta: `get` reenvia `limit`/`offset` al SQL,
pero `update` compila solo el `where`. Y hay DOS canales de cliente, no uno: `queryStatement` y
`constraint`, que se funde ENCIMA con lodash `merge`. `constraint: { limit: 0 }` pisa cualquier
limite literal que la guarda se ponga a si misma.

La defensa correcta no es acordarse de quitar la paginacion: es elegir una operacion donde la
paginacion no se pueda expresar. `count` compila solo `where`. De ahi el patron decidir-con-count /
describir-con-sonda.

Hicieron falta tres vueltas y dos revisores independientes para llegar ahi. Los dos primeros
arreglos parecian correctos y no lo eran.

## Verificacion

Todas las guardas se comprobaron POR MUTACION, no por aprobar. Romper cada una pone en rojo
exactamente los tests que la cubren:

| Mutacion | Rojo |
| --- | --- |
| Guardas backend a `if (false)` | 2 tests de rechazo |
| Sonda reenviando la paginacion del cliente | 3 tests, uno es el exploit |
| Conteo sustituido por la sonda | 6 tests, los tres canales de exploit |
| Bloqueo del formulario desactivado | 1 test, el que lee el DOM real |

Estado final: backend 53/53, frontend 45/45, build EXIT=0, `test:packager` 219/219, `br:validate`
0 errores. CI de la PR en verde en las cuatro puertas.

Se reparo ademas un test tautologico PREEXISTENTE: afirmaba estado de esquema sin renderizar la
plantilla, asi que pasaba con el bug vivo. Ahora lee la propiedad `disabled` del `<button>` real.

## Criterio #6 — cerrado con evidencia de CODIGO, no de base de datos

Conviene que quede explicito para quien audite esto. El criterio pedia MEDIR que le pasa a la fila
`iam_user`. Se establecio por lectura de codigo y esta escrito en las notas: la fila NO se borra, y
el bloque que actualiza al usuario todavia se ejecuta en la misma peticion porque lee
`existing.type`, el valor antiguo. Resultado: cuenta `SERVICE` con fila de usuario viva colgando.

NO se midio en base de datos, por dos razones. Primera: con las guardas puestas la conversion ya no
es alcanzable por API, y forzarla a mano seria fabricar el dano que acabamos de prohibir. Segunda:
la pregunta que si quedaba util es la INVERSA — hay ya cuentas corruptas de antes? — y esa es una
pregunta distinta, de solo lectura, que merece seguimiento propio. La sonda quedo escrita; el
sandbox bloqueo su ejecucion y no se rodeo el bloqueo.

## Tres pendientes registrados, ninguno hecho

1. `constraint` lo suministra el CLIENTE en todas las operaciones de account, cuando el contrato del
   proyecto lo define como ambito de servidor. Es la causa raiz que hizo alcanzable el bypass, y
   significa que hoy no hay aislamiento por tenant en cuentas. EL MAS IMPORTANTE.
2. El esquema Aurora no tiene "editable solo en creacion". Ese hueco obligo a escribir la guarda a
   mano. Llevarlo al generador es artefacto arquitectonico: exige consentimiento humano.
3. La seccion 12 del smoke test manual de `extend-iam-account-form-with-user-and-tooltips` sigue con
   siete items sin marcar. De ese hueco salieron T-2 y T-18.
<!-- SECTION:FINAL_SUMMARY:END -->
