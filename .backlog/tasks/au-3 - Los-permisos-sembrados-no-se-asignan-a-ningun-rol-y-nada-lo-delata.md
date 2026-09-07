---
id: AU-3
title: Los permisos sembrados no se asignan a ningun rol y nada lo delata
status: Queued
assignee: []
created_date: '2026-09-07 00:30'
updated_date: '2026-09-07 18:53'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:iam'
  - 'kind:gap'
dependencies: []
references:
  - openspec/specs/account-loader-permission-refresh
  - openspec/specs/permission-gated-navigation
priority: medium
type: chore
ordinal: 3000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Cada bounded context siembra sus permisos con la lista de roles VACIA a proposito, y la asignacion a un rol es un paso manual en el panel IAM. Eso esta decidido y no se discute. Lo que falta es que alguien se entere de que el paso pendiente existe.

Medido el 2026-09-07: el bounded context `biller` llevaba tres changes entregados (datos maestros, motor de facturacion y reglas de calculo) y sus 88 permisos no estaban asignados a NINGUN rol. Consecuencia visible: la seccion Facturacion nunca aparecio en el menu lateral, porque la navegacion esta filtrada por `biller.access` y `biller.<modulo>.access`. No se detecto en tres changes porque toda la verificacion se hizo navegando por URL directa, que no pasa por el menu.

El sintoma es especialmente enganoso en una pantalla con controles filtrados por permiso: el panel de control de facturacion se compone sin condicion en el componente, pero su plantilla se envuelve en `@if (canLaunch() || canDelete())`, asi que sin permisos NO PINTA NADA. Parece un defecto de la pantalla y no lo es.

Segundo mordisco, encadenado: vincular un permiso a un rol a mitad de sesion no se ve. `dPermissions` es una instantanea denormalizada en la cuenta que solo se recalcula cuando la carga pide `refreshPermissions`, lo que ocurre al emitir el token — es decir, al iniciar sesion. Hay que cerrar sesion y volver a entrar. Esto esta bien disenado y documentado en `openspec/specs/account-loader-permission-refresh`, pero no esta dicho en ningun sitio donde lo lea quien acaba de asignar un permiso.

**Lo que se pide no es cambiar el diseno**, sino que el hueco sea visible. Opciones a valorar, sin decidir aqui: un aviso al cerrar un change cuyo BC siembra permisos nuevos; un comando que liste permisos sembrados sin rol; una nota en el panel de roles que recuerde el cierre de sesion; o una tarea de cierre en la plantilla de `tasks.md` de cualquier change que siembre permisos.

Dato util para quien lo arregle a mano mientras tanto: el dialogo de Vincular del formulario de rol tiene opcion "All" en el tamano de pagina, asi que los 88 se seleccionan y vinculan de una vez, no pagina a pagina.

Test command: pnpm --filter aurora-back test iam

Files to touch:
- backend/src/@app/iam/
- frontend/src/app/modules/admin/apps/iam/
- cliter/iam/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Existe una forma de saber, sin abrir el panel, que hay permisos sembrados sin ningun rol asignado
- [ ] #2 Quien asigna un permiso desde el panel se entera de que necesita reiniciar sesion para verlo
- [ ] #3 La solucion elegida no convierte la asignacion manual en automatica: sigue siendo una decision humana
- [ ] #4 El paso manual de asignar permisos a un rol desde el panel IAM, y el reinicio de sesion posterior, quedan documentados junto al comando que lista permisos sembrados sin rol; la asignacion en la base de datos la hace una persona
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Elegir el mecanismo entre las opciones de la descripcion, con el criterio de que una alarma que siempre suena no avisa a nadie. 2. Implementarlo. 3. Verificar con el caso real de `biller`, que es el que lo destapo.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-09-07: los 88 permisos de `biller` ya quedaron vinculados al rol Administrator durante la verificacion del panel de control, asi que el AC #4 esta hecho para este BC. Lo que queda es que el proximo bounded context no repita la historia.
<!-- SECTION:NOTES:END -->
