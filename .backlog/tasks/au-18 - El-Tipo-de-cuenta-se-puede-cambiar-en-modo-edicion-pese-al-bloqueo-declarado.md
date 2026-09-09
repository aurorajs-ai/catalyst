---
id: AU-18
title: El Tipo de cuenta se puede cambiar en modo edicion pese al bloqueo declarado
status: To Do
assignee: []
created_date: '2026-09-08 15:36'
updated_date: '2026-09-09 09:22'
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
  - AU-2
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

SIN MEDIR, y es lo que decide la severidad real: que le pasa a la fila `iam_user` si se guarda una
cuenta USER convertida a SERVICE. Puede quedar una fila de usuario huerfana, o perderse. Medirlo en
una cuenta de usar y tirar antes de decidir el arreglo.

CONTEXTO. Este defecto lo cubre el item 12.4 del smoke test manual del change
(`openspec/changes/extend-iam-account-form-with-user-and-tooltips/tasks.md`, seccion 12). Los siete
items de esa seccion siguen sin marcar, aunque el codigo del change ya esta en `main`. Encontrado
mientras se cerraba AU-2, que salio del mismo hueco de verificacion.

Test command: pnpm --filter aurora-front test

Files to touch:
- frontend/src/app/domains/admin/apps/iam/account/features/account-form.component.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 En modo edicion el selector Tipo no se puede cambiar, ni por raton ni por teclado
- [ ] #2 Existe un test que falla si el bloqueo de Tipo en modo edicion deja de aplicarse
- [ ] #3 Se ha medido y escrito que le pasa a la fila iam_user al guardar una cuenta USER convertida a SERVICE
- [ ] #4 Se ha comprobado si tenantIds, tags y roleIds sufren el mismo fallo de binding, y el resultado esta escrito
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
