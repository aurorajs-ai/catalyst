---
id: T-107
title: >-
  Regenerar los módulos cuyo reparto de columnas cambia con el predicado
  unificado
status: Done
assignee: []
created_date: '2026-09-16 10:38'
updated_date: '2026-09-18 13:56'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:frontend'
  - 'mode:supervised'
milestone: m-11
dependencies:
  - T-102
  - T-108
  - T-110
  - T-114
references:
  - T-102
priority: low
type: chore
ordinal: 93000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: tras T-102 el generador emite un reparto de columnas distinto para los agregados que declaran una propiedad que no pinta nada. Los ficheros generados que hay en el repositorio siguen con el reparto viejo, así que el árbol está desfasado del generador y el cambio llega de forma dispersa, cuando alguien regenere un módulo por otro motivo.

Evidencia: medido sobre los 93 `*.aurora.yaml` de `blueprint/` con el predicado real, cargando cada esquema con el `loadSchema` del generador: 32 agregados declaran al menos una propiedad `json`, `jsonb` o `relationship` many-to-many sin widget, y en 31 de ellos conviven con campos que sí se pintan. Esas propiedades consumían una celda del acumulado SPEC-14 sin emitir nada, así que `applyAutoExpand` (`packages/cli/src/generator/domain/property-width.ts:116`) daba otro resultado. El único agregado no afectado es `blueprint/message/outbox.aurora.yaml`.

Hecho cuando: los módulos afectados están regenerados, su maquetado revisado a ojo, y el árbol coincide con lo que emite el generador.

Test command: pnpm --filter aurora-front test

Files to touch:
- frontend/src/app/domains/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Los 31 agregados medidos estan regenerados y su formulario compila
- [x] #2 El maquetado resultante se ha revisado pantalla a pantalla y ninguna fila queda rota
- [x] #3 Los ficheros .origin que deje la regeneracion estan conciliados, no borrados a ciegas
- [ ] #4 Una regeneracion posterior de cualquiera de esos modulos no produce diferencias
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Medición que corrige el enunciado. Con el predicado real cambian 36 agregados, no 31. De esos, solo 18 tienen módulo frontend generado: los otros 18 no existen en el árbol y regenerarlos crearía módulos nuevos, fuera del alcance. Regenerar los 18 produjo 62 ficheros .origin, de los que solo 9 traían el reparto de columnas de SPEC-14. El resto era deriva acumulada del generador por otras tareas.

Criterio 1, cumplido. Los 18 módulos con frontend generado están regenerados y conciliados. tsc sin errores, compilación de Angular sin errores, 1953 tests en verde sobre 171 ficheros.

Criterio 2, cumplido. Revisión en pantalla sobre el entorno de desarrollo, con backend en 9080 y frontend en 4200: alta y edición de hub app, alta de business partner, alta de rol, alta de aplicación OAuth con el widget de contraseña, alta de modo de pago, lista y diálogo de lote de producción, y lista de eventos SAP. Cero errores en consola. Se encontró y corrigió un defecto propio: la columna de payload de envíos pintaba object Object en cada fila. Dos defectos anteriores quedan sin tocar y sin incidente: una clave de traducción sin resolver en la cabecera de eventos SAP y otra en procesos de facturación.

Criterio 3, cumplido. Los 62 .origin se conciliaron uno a uno contra su plantilla eta, nunca aceptando ni borrando a ciegas. Se conservaron todas las regiones de personalización: panel de lanzamiento de facturación, impersonación de cuentas, selectores de sala y operario, diálogo de credenciales de un solo uso, celdas con color y con tooltip, y las firmas GraphQL corregidas contra el SDL real del backend.

Criterio 4, NO cumplido, y queda así a propósito. Medido: iam tenant y common country regeneran sin producir diferencias. hub app produce cuatro .origin porque conserva sus anchuras y su orden de campos por decisión del propietario, tras comprobar en pantalla que las anchuras del generador dejaban huecos en un formulario con campos intercalados a mano. business partner está en el mismo caso.

Decisión sobre los logs de SAP. El generador proponía formularios de alta y edición para dos pantallas de auditoría, contra 17 tests que exigen solo lectura. La causa estaba en el YAML, que no declaraba esas operaciones como excluidas. Ahora declara create, update y updateById, igual que northwind shipment, que es el precedente del repositorio. El frontend pierde sus mutaciones de escritura y las rutas de alta y edición ya no se emiten. Limitación medida del generador: en modo de detalle view no sabe suprimir el formulario, solo en modo diálogo.

Puertas de calidad. Revisión de seguridad en contexto limpio sin hallazgos. Dos jueces ciegos verificaron dos filas de maquetado rotas, se arreglaron y el re-juicio aprobó. La revisión de calidad retiró dos restos: un import vacío y una clave de traducción huérfana.

Defectos del generador detectados y no corregidos, por estar el repositorio en modo solución. Uno, la plantilla de consultas de additionalApis emite siempre argumentos query y constraint con el fragmento completo de la entidad aunque la operación declare otra forma. Dos, el gate de relación difiere entre plantillas: columns trata una relación uno a uno con campo como clave ajena y resolvers no, medido después en la lista de refresh tokens y encolado como T-122. Tres, la plantilla emite columna de lista para una propiedad json sin mirar el tipo. Cuatro, un formulario sin campos recibe un import vacío.

## Registro de ejecución

- **Modo:** supervisada — el criterio 2 exige revisión pantalla a pantalla, y la conciliación de 62 ficheros .origin encadenó tres decisiones de alcance reservadas al propietario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 3 — revisor: judgment-day, code-review y humano
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 4 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** 3h 07m (2026-09-18 08:25 In Progress → 11:32 Done); nunca pasó por Queued
- **Fuente:** PR #260
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-09-18 11:10
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/260 . Cuatro commits sobre main en la rama task/T-107. El criterio de aceptación 4 queda sin marcar a propósito, con su medición en las notas: se cumple en los módulos sin personalización de maquetado y no se cumple en hub app ni en business partner.
---

author: orchestrator
created: 2026-09-18 11:26
---
La primera pasada de CI falló en la puerta Check mirror vs source drift: el espejo del packager estaba desincronizado porque la conciliación toca módulos de hub, iam y o-auth, que viajan en packages/cli/src/templates/frontend. Arreglado con node scripts/packager/publish.mjs y commiteado en b3b1ee325, 19 ficheros. Ese commit despierta ademas cli-tests.yml, que no se había ejecutado hasta entonces: 2950 tests de mocha en verde localmente antes de empujar. Los dos checks de la PR 260 están ahora en verde.
---

created: 2026-09-18 11:32
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
