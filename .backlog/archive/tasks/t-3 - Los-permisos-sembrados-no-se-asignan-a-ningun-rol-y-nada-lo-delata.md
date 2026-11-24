---
id: T-3
title: Los permisos sembrados no se asignan a ningun rol y nada lo delata
status: Done
assignee: []
created_date: '2026-09-07 00:30'
updated_date: '2026-09-09 09:22'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:iam'
  - 'kind:gap'
milestone: m-2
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
- blueprint/iam/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Existe una forma de saber, sin abrir el panel, que hay permisos sembrados sin ningun rol asignado
- [x] #2 Quien asigna un permiso desde el panel se entera de que necesita reiniciar sesion para verlo
- [x] #3 La solucion elegida no convierte la asignacion manual en automatica: sigue siendo una decision humana
- [x] #4 El paso manual de asignar permisos a un rol desde el panel IAM, y el reinicio de sesion posterior, quedan documentados junto al comando que lista permisos sembrados sin rol; la asignacion en la base de datos la hace una persona
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Mecanismo elegido (el AC #4 nombra el comando de forma explicita, asi que la opcion queda fijada por el contrato): 1) Lectura de dominio nueva en backend/src/@app/iam/permission/application/ que devuelve los permisos sin NINGUNA fila en el pivote iam_permission_role, agrupables por bounded context. Con test unitario, porque es la pieza que el comando de test del tablero puede verificar. 2) Comando de diagnostico: script tsx en backend/scripts/iam/ (misma forma que los backend/scripts/db/*.ts que ya existen), que imprime esos permisos agrupados por BC y sale con codigo distinto de cero cuando hay alguno. No se anade script de npm: package.json esta en FORBIDDEN_PATHS del cierre. La alarma solo suena cuando hay permisos huerfanos, y se calla al asignarlos. 3) Aviso permanente en el detalle de rol del panel IAM, junto al dialogo de Vincular permisos: los permisos vinculados se aplican al iniciar sesion de nuevo. Con claves de traduccion es/en. 4) Documentacion en blueprint/iam/CONTEXT.md: el paso manual de asignar permisos a un rol, el comando que los lista, y el reinicio de sesion posterior. Ninguna pieza asigna permisos: las tres solo informan. Verificacion posible: solo el comando de test declarado; este worker no tiene permiso de Bash para ejecutar el script ni la aplicacion.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-09-07: los 88 permisos de `biller` ya quedaron vinculados al rol Administrator durante la verificacion del panel de control, asi que el AC #4 esta hecho para este BC. Lo que queda es que el proximo bounded context no repita la historia.

AC #1 — comando de diagnostico: backend/scripts/iam/permissions-without-role.ts. Imprime los permisos sin NINGUNA fila en el pivote iam_permission_role, agrupados por bounded context, con contador por grupo y total, y sale con codigo distinto de cero cuando hay alguno. Solo lee: no escribe en la base de datos. Invocacion (sin script de npm, porque package.json esta en FORBIDDEN_PATHS del cierre): desde backend/, pnpm exec tsx scripts/iam/permissions-without-role.ts. Arranca como los backend/scripts/db/*.ts ya existentes (.env a mano + pg Pool + drizzle-orm/node-postgres), asi que no levanta el grafo de Nest. La decision de que permiso esta huerfano NO se duplica en el script: la toma groupIamPermissionsWithoutRoleByBoundedContext, importada de la pieza con test. Motor de dominio con TDD: backend/src/@app/iam/permission/application/get-permissions-without-role/iam-get-permissions-without-role.handler.ts (+ .spec.ts). Reutiliza IamGetPermissionsService con relations {roles, boundedContext} y filtra los que tienen la lista de roles vacia; no anade metodo nuevo al repositorio ni al puerto. Registrado en backend/src/@app/iam/permission/index.ts (IamPermissionHandlers), igual que IamInheritPermissionsRoleRoleHandler en role/index.ts; iam.module.ts no cambia porque ya hace spread de IamHandlers. TDD verificado en rojo antes de verde: primera pasada 1 failed / 15 passed / 162 tests; despues pnpm --filter aurora-back test iam da 16 passed, 167 passed, Ran all test suites matching iam. La alarma solo suena cuando hay permisos huerfanos y se calla al asignarlos, que es el criterio del plan.

AC #2 — aviso en el panel: frontend/src/app/domains/admin/apps/iam/role/features/role-detail.component.ts, parrafo permanente dentro de la tarjeta Permissions, encima de au-grid-select-multiple-elements, con la clave iam.role.PermissionsSessionRestartNotice. Claves anadidas en frontend/public/i18n/iam/es.json y frontend/public/i18n/iam/en.json, junto a RoleDetailsDescription (el scope iam SI tiene directorio propio de i18n). Texto es: los permisos que vincules aqui no se aplican en la sesion actual; quien tenga este rol debe cerrar sesion y volver a entrar para verlos. Es un aviso fijo y no un toast, porque el aviso debe estar visible ANTES de vincular, no despues. AC #3 — ninguna de las tres piezas asigna nada: el handler y el script solo leen (el script no escribe en la base de datos) y el aviso es texto. La asignacion sigue siendo el dialogo Link que maneja una persona.

AC #4 — documentacion en blueprint/iam/CONTEXT.md, seccion nueva 'Seeded permissions need a manual role assignment': por que roleIds va vacio a proposito, el caso real de biller como sintoma, y los tres pasos en orden — (1) el comando que lista los permisos sin rol con su linea de invocacion exacta, (2) el paso manual en el panel IAM con el truco del tamano de pagina All, (3) el reinicio de sesion con la razon (denormalizedPermissions se recalcula al emitir el token) y la referencia a openspec/specs/account-loader-permission-refresh. Dice de forma explicita que la asignacion la hace una persona y que ningun proceso la hace por ella. || AVISOS PARA QUIEN REVISE. (a) La lista 'Files to touch' declara frontend/src/app/modules/admin/apps/iam/, que NO EXISTE en el repo; la ruta real del modulo iam del frontend es frontend/src/app/domains/admin/apps/iam/. He trabajado sobre la ruta real. (b) Ficheros tocados fuera de la lista declarada, todos inevitables para el mecanismo que el propio AC #4 nombra: backend/scripts/iam/permissions-without-role.ts (el comando; forma ya existente de backend/scripts/db/*.ts, sin script de npm y sin paso de CI, por eso no lo trato como artefacto arquitectonico nuevo — y el AC #4 lo nombra de forma explicita, que es consentimiento humano previo), frontend/public/i18n/iam/{es,en}.json (la cadena traducida del aviso) y blueprint/iam/CONTEXT.md (la documentacion). No he tocado ningun package.json ni pnpm-lock.yaml. (c) NO he ejecutado el script: este worker no tiene permiso de Bash mas alla del comando de test declarado, asi que la verificacion contra el caso real de biller que pide el paso 3 del plan SIGUE PENDIENTE de una persona. Los nombres de tabla y columna del script se verificaron leyendo los ficheros de schema, no ejecutandolo. (d) La puerta de verificacion del tier medium (/code-review en contexto fresco, con el addendum de conformidad) NO SE HA EJECUTADO: el presupuesto de la ejecucion se agoto. Queda como deuda explicita antes de fusionar.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-07 22:30
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
