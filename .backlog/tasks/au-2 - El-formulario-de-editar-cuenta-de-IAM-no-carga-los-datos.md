---
id: AU-2
title: El formulario de editar cuenta de IAM no carga los datos de la cuenta
status: In Progress
assignee: []
created_date: '2026-09-07 00:30'
updated_date: '2026-09-08 10:56'
labels:
  - 'tier:medium'
  - 'bc:iam'
  - 'kind:bug'
  - 'risk:data-loss'
  - 'lane:frontier'
  - 'path:direct'
dependencies: []
references:
  - openspec/changes/extend-iam-account-form-with-user-and-tooltips
priority: high
type: bug
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
El formulario de editar cuenta (`/iam/account/edit/:id`) abre con TODOS los campos vacios: Tipo en "Seleccionar", Codigo vacio, Email vacio, Tenants en "Seleccionar", Etiquetas en "Seleccionar" y Roles en "Seleccionar". El interruptor Activo aparece encendido. La cuenta si tiene esos datos: la fila de la lista los muestra correctamente.

Cuenta con la que se reprodujo, que es el dato que faltaba en el primer reporte: `carlos.rodriguez@avvale.com`, codigo ADMIN, tipo USER, id `e49586f6-bd9b-40b6-839e-84128ee87636`. URL exacta:
`http://localhost:4200/iam/account/edit/e49586f6-bd9b-40b6-839e-84128ee87636`.

Reproducido TRES veces el 2026-09-07: dos entrando desde el menu "..." de la fila en la lista, y una tercera navegando directamente a la URL con una sesion recien iniciada. En las tres el formulario quedo vacio, y en una de ellas se esperaron dos segundos adicionales antes de mirar, asi que no es un parpadeo de carga.

**El riesgo es real, no cosmetico.** El boton Guardar esta activo con el formulario vacio. Pulsarlo enviaria un update con los campos en blanco sobre una cuenta que si los tiene. No se ha comprobado si el payload parcial protege la fila; el diff atomico del proyecto podria salvarla, pero eso hay que medirlo, no suponerlo.

**Lo que ya se sabe del diagnostico.** Las ocho peticiones GraphQL de esa pantalla devuelven 200: los datos llegan del backend. El fallo esta en el binding del formulario, no en la lectura. El formulario de editar ROL (`/iam/role/edit/:id`) carga bien en la misma sesion, asi que no es un problema del patron de formularios sino de este en concreto.

**Solapamiento a tener en cuenta antes de arreglarlo.** El change abierto `extend-iam-account-form-with-user-and-tooltips` SUSTITUYE entero este formulario por uno combinado ACCOUNT + USUARIO. Puede que el arreglo correcto sea verificar que el formulario nuevo no hereda el fallo, en vez de parchear el que va a desaparecer. Decidir eso antes de tocar codigo.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria

<!-- AC:BEGIN -->
- [ ] #1 Abrir `/iam/account/edit/:id` de una cuenta con datos muestra tipo, codigo, email, tenants, etiquetas y roles rellenos con los valores de la fila
- [ ] #2 Existe un test que falla si el formulario deja de recibir los valores cargados
- [ ] #3 Se ha medido que pasa hoy al pulsar Guardar con el formulario vacio, y el resultado esta escrito en las notas
- [ ] #4 Se ha decidido y escrito si el arreglo va sobre el formulario actual o sobre el que trae `extend-iam-account-form-with-user-and-tooltips`
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Medir el comportamiento de Guardar con el formulario vacio, en una cuenta de usar y tirar, nunca en la propia. 2. Localizar el binding: comparar con el formulario de rol, que si funciona. 3. Decidir si se parchea el formulario actual o se verifica el del change abierto. 4. Test primero. 5. Arreglo.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-09-07: encontrado mientras se verificaba el panel de control de facturacion en el navegador. Ajeno a ese cambio, que es solo frontend del bounded context biller. No se pulso Guardar en ningun momento: se salio del formulario con Cancelar.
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
