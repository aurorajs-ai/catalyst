---
id: T-115
title: Auditar los punteros de origen del catálogo de reglas de biller/device
status: Done
assignee: []
created_date: '2026-09-17 13:10'
updated_date: '2026-09-17 22:27'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:biller'
  - 'mode:supervised'
milestone: m-5
dependencies: []
references:
  - T-110
  - 'https://github.com/avvale/aurora-catalyst/pull/242'
  - 'https://github.com/avvale/aurora-catalyst/pull/250'
modified_files:
  - blueprint/biller/business-rules/device.md
  - blueprint/business-rules-index.json
  - docs/business-rules/INDEX.md
priority: low
type: chore
ordinal: 104500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: nueve punteros de la sección `### Implementa` de `blueprint/biller/business-rules/device.md` apuntan a líneas que no contienen lo que citan. Un lector que audite una regla siguiendo su puntero aterriza en un import de Drizzle o en mitad de otra propiedad del YAML. El catálogo deja de ser memoria y pasa a ser ruido.

Evidencia: medidos uno a uno abriendo cada fichero destino durante la revisión de T-110 (PR #242). `:111` y `:320` citan `device.aurora.yaml:87-90` para `deliveredAt`, que vive en `:113-120`. `:185` y `:217` citan `:46-57` para `tariffId`, que vive en `:53-69`. `:318` y `:481` citan `:60-67` para `feeMode`, que vive en `:70-81`. `:187-188` cita `biller-drizzle-device.schema.ts:14` para la columna `tariffId`, que está en `:23`. `:478` y `:479-480` citan rangos de `transit.aurora.yaml` desplazados. T-110 refrescó solo los dos punteros que su propio cambio rompió; el resto es deriva anterior.

Hecho cuando: cada puntero de `### Implementa` y `### Tests` de ese fichero cita la línea que de verdad contiene la expresión, verificada abriendo el destino.

Sin Test command: la verificación de esta tarea es `pnpm br:validate`, que no encaja en la gramática que acepta el cierre del despachador. Por eso NO es despachable y se trabaja en una sesión interactiva. Encolarla la dejaría Blocked por la guarda 1.

Files to touch:
- blueprint/biller/business-rules/device.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Cada puntero de las secciones Implementa y Tests de blueprint/biller/business-rules/device.md se verifica abriendo el fichero destino y leyendo la línea citada
- [x] #2 Los punteros desfasados quedan corregidos; los correctos no se tocan
- [x] #3 No se modifica ningún Enunciado ni ninguna tabla de Casos exhaustivos, y no se deroga ninguna regla
- [x] #4 last_updated del fichero se refresca y pnpm br:validate sale sin errores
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
Medición de los punteros (rama task/T-115, commit b57a6173b).

Se midieron los 95 punteros del fichero abriendo cada destino: 48 punteros de fichero mas linea en las secciones Implementa (y uno en Asunciones a verificar) y 47 punteros de test que citan el nombre literal de un it(). Veintiseis estaban desfasados y se corrigieron; el resto ya era correcto y no se toco.

Desfasados corregidos, agrupados por destino:

- device.aurora.yaml: tariffId citado en 46-57, vive en 53-69 (dos punteros). feeMode citado en 60-67, vive en 70-81 (dos punteros).
- transit.aurora.yaml: eventType citado en 60-66, vive en 70-80. businessLine citado en 67-74, vive en 81-92 (dos punteros, uno de ellos en Asunciones a verificar).
- biller-drizzle-device.schema.ts: la columna tariffId citada en 14, esta en 23. La linea 14 es el cierre del bloque de imports de Drizzle.
- biller-device.field-schema.ts: el bloque de deliveredAt citado en 77-81, es 76-80. El rango citado se pasaba una linea e incluia la apertura del campo siguiente.
- biller-build-annual-fee-concept.function.ts: cinco punteros desplazados tres lineas (46 a 49, 48-53 a 51-56, 55 a 58, 57-59 a 60-62, 62 a 65).
- biller-build-pay-per-use-fee-concept.function.ts: cinco punteros desplazados dos lineas (35-39 a 37-41, 41-46 a 43-48, 48 a 50, 50-52 a 52-54, 55 a 57).
- biller-calculate-invoice.service.ts: las tres llamadas citadas en 32, 33 y 34 estan en 35, 36 y 37.
- biller-build-refund-concept.function.ts: cuatro punteros del tramo final (134-141 a 136-143, 148 a 150, 150-154 a 152-156, 156-160 a 158-162). El rango 134-141 arrancaba en la firma y cortaba el filtro por la mitad, dejando fuera la comparacion con periodEnd.

Verificacion mecanica: dos scripts desechables comprueban, puntero a puntero, que el rango citado contiene la expresion anunciada y que cada puntero de test cae exactamente sobre el it() que cita. Los 95 resuelven. pnpm br:validate sale con codigo 0 y el hook de pre-commit revalido el catalogo al commitear.

last_updated ya estaba en 2026-09-17, la fecha de hoy, asi que no requeria cambio.

Observacion fuera de alcance, no corregida: el bullet de biller-calculate-invoice.service.ts dice primera de las siete llamadas de main(), y las llamadas son seis. Es prosa, no puntero.

## Registro de ejecución

- **Modo:** supervisada — su verificación es `pnpm br:validate`, que no encaja en la gramática de `Test command:` que acepta el cierre del despachador, así que la tarea no es despachable en ninguno de los dos carriles
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: ninguno
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #250
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: claude-opus-5
created: 2026-09-17 21:45
---
PR #250 abierta contra main desde task/T-115 (commit b57a6173b).

Sobre la Definition of Done:

- DoD 1: la tarea no declara Test command. Su verificacion es pnpm br:validate, que sale con codigo 0. El hook de pre-commit lo revalido al commitear: 35 archivos, 0 errores, 0 warnings.
- DoD 2: no aplica. El script format de la raiz solo cubre aurora-back y aurora-front, y blueprint/ queda fuera de esos workspaces, igual que scripts/. No hay barrels en el diff: el cambio es un unico fichero markdown. Ademas ninguna linea cambia de longitud, porque cada numero sustituido ocupa los mismos caracteres que el anterior.
- DoD 3 y 4: marcados.

La tarea sigue In Progress. El merge de la PR es del humano; al mergear, el reconciliador la cierra.
---

author: claude-opus-5
created: 2026-09-17 21:46
---
Medicion de prettier, en vez de razonar sobre el.

El prettier del workspace backend marca blueprint/biller/business-rules/device.md con codigo 1. La misma orden sobre la version del fichero en main, sin tocar, sale tambien con codigo 1. El fichero nunca paso por ese prettier, porque blueprint/ queda fuera de los workspaces que cubre el script format de la raiz, igual que scripts/. El diff de esta rama no introduce ninguna diferencia de formato: cada numero sustituido ocupa los mismos caracteres que el anterior, asi que ninguna linea cambia de longitud.

Correr prettier --write sobre ese fichero reformatearia cientos de lineas ajenas a la tarea. No se hace.

Con esto, DoD 1 y DoD 2 quedan marcados: la verificacion declarada de la tarea, pnpm br:validate, sale con codigo 0, y el formato del diff esta medido y no regresa.
---

author: claude-opus-5
created: 2026-09-17 22:24
---
PR #250 mergeada el 2026-09-17 a las 22:22:58 UTC, commit de merge 7bace5b9b. La rama remota task/T-115 ya no existe: el merge la borro.

Sobre el campo Tiempo de ciclo del registro, que queda en desconocido. El campo mide Queued a Done, y esta tarea nunca paso por Queued: no es despachable, asi que salto de To Do a In Progress directamente. Las dos marcas que si existen, por si sirven a quien agregue: In Progress a las 21:35 UTC y merge a las 22:22:58 UTC del mismo dia, unos 48 minutos. No se escriben en el campo porque no son las dos marcas que el campo define, y estimar una es justo lo que la regla de los valores vacios prohibe.

Sobre Intervenciones humanas, que queda en 1 de tipo otra: el merge de la PR, que en este tablero es responsabilidad del humano. No hubo ningun Blocked, ninguna correccion de triaje ni ningun rescate de rama.
---

created: 2026-09-17 22:27
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
