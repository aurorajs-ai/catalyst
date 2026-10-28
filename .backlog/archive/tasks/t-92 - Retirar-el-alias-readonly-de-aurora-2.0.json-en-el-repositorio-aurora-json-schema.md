---
id: T-92
title: >-
  Retirar el alias readonly de aurora-2.0.json en el repositorio
  aurora-json-schema
status: Done
assignee: []
created_date: '2026-09-15 10:40'
updated_date: '2026-09-15 23:06'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:schema'
milestone: m-8
dependencies: []
references:
  - T-89
priority: medium
type: chore
ordinal: 10500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la propiedad readonly sigue declarada en el JSON Schema de Aurora, y su descripcion promete la retirada en core-back 3.0.0 y en la siguiente major del CLI. T-89 ya cumplio la mitad de core-back, asi que esa descripcion describe un estado que ya no existe.

Evidencia: aurora-2.0.json linea 226 declara la clave, y la linea 228 dice Will be removed in core-back 3.0.0 and the next CLI major. La linea 19 la lista en un enum. Hay tres fixtures que la ejercitan: test/aurora-2.0/book.aurora.yaml, test/aurora-2.0/valid-deprecated-readonly-property.aurora.yaml y negative_test/aurora-2.0/invalid-property-both-readonly-spellings.aurora.yaml.

Ojo con el desfase de majors: core-back ya retiro el alias, pero el CLI NO. El loader del CLI sigue normalizando un readonly de YAML a readOnly, asi que el JSON Schema todavia tiene que ACEPTAR la clave. Lo que hay que corregir es la descripcion, no necesariamente la propiedad. Decidir cual de las dos antes de tocar nada.

Hecho cuando: la descripcion de la clave en aurora-2.0.json dice la verdad sobre que superficie la acepta hoy, y los fixtures siguen coherentes con esa decision.

ATENCION: esta tarea NO es despachable. El trabajo vive en el repositorio aurora-json-schema, fuera de este checkout, asi que no admite ni un Test command ni un Files to touch validos. Se trabaja en sesion interactiva.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La descripcion de la clave readonly en aurora-2.0.json refleja que core-back ya no la lee y que el loader del CLI si la sigue aceptando
- [x] #2 Los tres fixtures que ejercitan la grafia antigua siguen coherentes con la decision tomada sobre la propiedad
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios de aceptacion.

AC1 - aurora-2.0.json linea 228, commit de9d8f6 en aurora-json-schema. La descripcion pasa a decir: Deprecated alias for readOnly. core-back no longer reads it; the CLI loader still accepts it and normalises it to readOnly when loading a YAML schema. Use readOnly instead. Se retira la promesa de version por decision del dueno del tablero: una fecha en una descripcion caduca sola, y esta ya habia caducado.

AC2 - los tres fixtures validados con ajv 8.20.0 contra el esquema modificado, los tres con el resultado esperado. book.aurora.yaml valido, ahora con la grafia canonica readOnly porque es el fixture de humo general y no el que prueba el alias. valid-deprecated-readonly-property.aurora.yaml valido, conserva readonly porque ese es su proposito; su cabecera repetia la misma promesa caducada y se corrige. El fixture negativo sigue rechazado por el not/anyOf de la linea 18.

Hallazgo que decide la tarea: T-89 registro por escrito que la normalizacion del CLI NO se retira, porque es la unica red que queda cuando core-back rechaza el alias en runtime. La mitad del CLI no era un pendiente olvidado sino una decision ya tomada, asi que la propiedad se queda y solo cambia la descripcion.

Limitacion de la verificacion: el repositorio aurora-json-schema no valida sus fixtures. Su npm test solo cubre dos helpers de publicacion en SchemaStore, y paso 12 de 12. La validacion con ajv de este AC se hizo a mano desde esta sesion.

Hallazgo fuera de alcance: los 15 fixtures del repositorio apuntan su directiva yaml-language-server a un directorio schemas/json que no existe, asi que ninguno se valida en el editor. Preexistente, ajeno a esta tarea.

## Registro de ejecución

- **Modo:** supervisada — el trabajo vive en el repositorio aurora-json-schema, fuera de este checkout, así que ningún Test command ejecutable desde el slot puede probarlo
- **Resultado del intento 1:** Blocked (guard 1: la tarea no declara Test command, y por su naturaleza no puede declararlo; el despachador la rechazó en la cola, sin llegar a tomar slot)
- **Rondas de corrección:** 0 — revisor: ninguno
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: respuesta a Blocked y otra (decisión sobre si la descripción mantiene una promesa de versión futura)
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR avvale/aurora-json-schema número 4

Cierre de la Definition of Done. Se marcan los items 3 y 4, que se cumplieron: los dos criterios de aceptacion quedan marcados con su evidencia, y el PR numero 4 se abrio contra main de aurora-json-schema y esta mergeado en el commit c629721.

Los items 1 y 2 quedan SIN marcar a proposito, y no por omision. Ambos son defaults del proyecto en .backlog/config.yml, escritos para el carril del despachador sobre este checkout, y ninguno tiene sujeto en esta tarea. El item 1 exige el comando declarado en la tarea, y esta tarea no declara ninguno ni puede declararlo: es la misma razon por la que el guard la bloqueo. El item 2 exige Prettier y el lint de barrels, y el repositorio aurora-json-schema no tiene ninguno de los dos.

La verificacion que si se hizo esta en las notas anteriores: npm test del repositorio, 12 de 12, mas la validacion manual de los tres fixtures con ajv 8.20.0. Marcar los items 1 y 2 habria dado por probado un mecanismo que nunca corrio.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-15 22:52
---
Bloqueado: la tarea no declara la línea "Test command:" en su descripción, o la deja vacía — sin ella el close no puede probar nada, y el criterio "scoped tests pass" de la Definition of Done se quedaría sin evidencia. Declara el comando con el que se verifica el cambio (p. ej. "pnpm --filter aurora-back test").
---

created: 2026-09-15 22:55
---
Respuesta al bloqueo: la tarea no es despachable por diseno, tal y como avisa su propia descripcion. El trabajo vive en el repositorio aurora-json-schema, fuera de este checkout, asi que ningun Test command ejecutable desde el slot puede probarlo. No se re-encola: se trabaja en sesion interactiva supervisada.
---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
La descripción de la clave readonly en aurora-2.0.json prometía su retirada en core-back 3.0.0 y en la siguiente major del CLI. Describía un estado que ya no existe: core-back 3.0.0 cumplió esa mitad en T-89.

La otra mitad tampoco estaba pendiente. T-89 dejó registrado que la normalización del loader del CLI debe permanecer, porque es la única red que queda para un YAML que todavía escriba readonly ahora que core-back rechaza el alias en runtime. La evidencia está en packages/cli/src/generator/domain/schema-loader.ts, líneas 289 a 310. Por eso la propiedad se queda en el esquema y lo que se corrige es la descripción.

La descripción pasa a describir las dos superficies tal y como están hoy, sin prometer ninguna versión futura. Una fecha dentro de una descripción caduca sola, y esta ya lo había hecho una vez.

Los fixtures se alinean con esa decisión. book.aurora.yaml pasa a la grafía canónica readOnly, porque es el fixture de humo general y no el que prueba el alias. valid-deprecated-readonly-property.aurora.yaml conserva readonly, que es su propósito entero, y solo se corrige su cabecera, que repetía la misma promesa caducada. El fixture negativo no se toca.

Verificación: npm test del repositorio pasó 12 de 12, aunque cubre dos helpers de publicación y no los fixtures. Los tres fixtures se validaron a mano con ajv 8.20.0 contra el esquema ya modificado, los tres con el resultado esperado.

Cerrada a mano: el PR vive en el repositorio aurora-json-schema, que el reconciliador de este tablero no observa. Merge verificado en el commit c629721 de su rama main, y comprobado que no existe ninguna rama task/T-92 en aurora-catalyst que pudiera revertir este cierre.
<!-- SECTION:FINAL_SUMMARY:END -->
