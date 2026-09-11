---
id: T-22
title: Acotar que columna del contexto destino puede referenciar una relacion cruzada
status: To Do
assignee: []
created_date: '2026-09-09 07:23'
updated_date: '2026-09-09 09:22'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:framework'
milestone: m-1
dependencies: []
references:
  - openspec/changes/generate-cross-bc-drizzle-relations
  - .backlog/docs/PRD-RELACIONES-CRUZADAS.md
priority: medium
type: enhancement
ordinal: 20968.75
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Hallazgo de la revision de seguridad del cambio OpenSpec `generate-cross-bc-drizzle-relations` (2026-09-09). El usuario decidio ACEPTAR la superficie tal como queda en ese cambio, documentarla, y acotarla aqui.

**El hecho medido.** Registrar una relacion cruzada no solo permite CARGAR el objeto relacionado. Permite REFERENCIAR sus columnas desde `where`, `order` y `aggregation`, y ahi no hay lista de columnas permitidas: `resolveColumn` indexa la tabla unida por el resto de la ruta con punto, sea cual sea la columna. No se limita a lo que expone el tipo de GraphQL, ni a lo marcado `filterable` o `sortable` — esos son metadatos del frontend y no gobiernan el backend.

Lo que SI acota hoy:

| Barrera | Que impide |
| --- | --- |
| La relacion debe estar en el `FieldSchema` Y en el registro fusionado | Un cliente no puede inventarse una relacion: `Unknown relation` |
| El guardian de propiedades enmascaradas | 403 ante una propiedad `secret` o `password`, tambien por la via relacional |
| El permiso de lectura del agregado PADRE | Es el unico permiso que se comprueba |

Lo que NO acota nada: que columna no enmascarada del destino se puede referenciar. Quien tenga el permiso de lectura del padre puede referenciar cualquier columna del destino que no sea `secret` ni `password`.

**El caso concreto que lo hace urgente.** Con `hubApp.accounts` resuelta, cualquier usuario autenticado con `hub.launchpad.access` — es decir, todos — puede enviar `hubGetApps(query: { where: { accounts: { email: { iLike: "..." } } } })`. La presencia o ausencia de filas es un oraculo binario sobre `IamAccount.email`, y un salto mas alla sobre las columnas no enmascaradas de `IamUser`. Acotado, no ilimitado: el filtro de permisos corre DESPUES de la consulta, asi que el oraculo solo se observa sobre apps que quien llama ya puede ver. Fuga de PERTENENCIA, no de credenciales.

**Por que no se arreglo en aquel cambio.** El sitio donde se arregla es `packages/core-back`, no el generador. Y la alternativa — una marca por relacion en el YAML que excluya del filtrado — es un concepto NUEVO del contrato de consulta: puerta de artefacto arquitectonico por si misma, que exige presentar razon, conflictos, impacto y documentacion, y consentimiento humano explicito.

**Antes esto lo contenia un accidente:** cada entrada cruzada la escribia una persona, asi que habia pocas. Con el generador emitiendolas, declarar un `relationship` con un `modulePath` de otro contexto amplia la superficie de consulta a traves de una frontera, en silencio.

**Fuera de alcance, ya cerrado:** el saneado del `constraint` en `hubUpdateAppById` y `hubDeleteAppById` (hallazgo F1), arreglado dentro del propio cambio.

**Seguimiento asociado, sin tarea todavia:** `BR-HUB-APP-003` enumera tres capas de defensa; la revision midio que son CUATRO — falta el guardian de propiedades enmascaradas, que es el que cierra la via de `aggregation`. Y el campo `accounts` del SDL queda inalcanzable en los cuatro caminos de lectura del HUB tras el arreglo de F1; decidir si se retira.

Test command: pnpm --filter aurora-back test

Files to touch:
- packages/core-back/src/infrastructure/persistence/drizzle/
- packages/core-back/src/modules/type-handlers/masked-properties/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Existe una decision escrita sobre si se acota que columna del destino se puede referenciar, y por que mecanismo
- [ ] #2 Si se acota: una relacion cruzada declarada no permite referenciar una columna del destino fuera de lo permitido, y el rechazo nombra la columna
- [ ] #3 El oraculo de existencia sobre el directorio de cuentas via hubGetApps queda cerrado o documentado como aceptado con su razon
- [ ] #4 Cualquier concepto nuevo del contrato de consulta o de generacion pasa la puerta de artefacto arquitectonico con consentimiento humano explicito
- [ ] #5 El apartado 5 del PRD de relaciones cruzadas queda actualizado con la resolucion
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
