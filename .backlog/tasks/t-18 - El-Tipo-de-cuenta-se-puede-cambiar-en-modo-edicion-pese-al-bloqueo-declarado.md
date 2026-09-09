---
id: T-18
title: El Tipo de cuenta se puede cambiar en modo edicion pese al bloqueo declarado
status: In Progress
assignee: []
created_date: '2026-09-08 15:36'
updated_date: '2026-09-09 11:35'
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
ordinal: 26000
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
5. La regla no esta escrita en `cliter/iam/business-rules/account.md`.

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
- cliter/iam/business-rules/account.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 En modo edicion el selector Tipo no se puede cambiar, ni por raton ni por teclado
- [ ] #2 Existe un test de frontend que falla si el bloqueo de Tipo en modo edicion deja de aplicarse
- [ ] #3 El handler iam-update-account-by-id rechaza un cambio de type con un error de conflicto, y existe un test que falla si esa guarda desaparece
- [ ] #4 El handler masivo iam-update-accounts queda igual de protegido, o esta escrito por que no aplica
- [ ] #5 El error nuevo tiene clave de traduccion en backend/src/i18n/es/iam.json y en backend/src/i18n/en/iam.json
- [ ] #6 Se ha medido y escrito que le pasa a la fila iam_user al guardar una cuenta USER convertida a SERVICE
- [x] #7 Se ha comprobado si tenantIds, tags y roleIds sufren el mismo fallo de binding, y el resultado esta escrito
- [ ] #8 La regla 'el tipo de una cuenta no cambia despues de crearla' esta escrita en cliter/iam/business-rules/account.md con su identificador BR
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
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
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-09-09 11:05
---
Alcance ampliado el 2026-09-09, con la tarea todavia en To Do (seccion 11 de catalyst-backlog: en To Do el alcance es moldeable). Motivo: se verifico que el backend acepta el cambio de tipo sin ninguna validacion, asi que arreglar solo el formulario dejaba el defecto vivo por API. Decision del usuario: una cuenta no cambia de tipo; el remedio a un tipo erroneo es borrar y crear. Se anaden backend, i18n y catalogo de reglas a Files to touch. Queda registrado como pendiente APARTE, no en esta tarea: llevar al generador la semantica 'editable solo en creacion', que hoy el esquema Aurora no tiene (readonly:true significa 'nunca editable' y romperia la creacion).
---
<!-- COMMENTS:END -->
