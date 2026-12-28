---
id: T-89
title: Retirar el alias deprecado readonly de FieldSchema en core-back 3.0.0
status: Done
assignee: []
created_date: '2026-09-15 05:56'
updated_date: '2026-09-15 11:04'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:core-back'
milestone: m-8
dependencies: []
references:
  - T-76
priority: high
type: chore
ordinal: 13500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el alias readonly de FieldSchema esta deprecado, y tres documentos del repositorio prometen su eliminacion en core-back 3.0.0. T-76 reclama ese mismo 3.0.0 para hacer obligatorio operation en los decoradores. El propietario decidio el 2026-09-14 cumplir las DOS promesas en la misma version, asi que esta retirada tiene que entrar ANTES de publicar 3.0.0.

Evidencia: la promesa esta en type-handler.types.ts:77, TYPE-HANDLERS.md:566 y .claude/skills/catalyst-schema/types-reference.md:225. El alias sigue declarado (type-handler.types.ts:79) y sigue honrado en runtime (sanitize-record.function.ts:201-205). Lo destapo el juez A de judgment-day sobre T-76, y lo confirme por medicion.

Coste medido el 2026-09-14, y es el motivo del tier Medium: CERO usos del alias en todo el repositorio. La busqueda de readonly da 0 en los field-schema de backend/src y 0 en los aurora.yaml de blueprint. Siete ficheros usan ya readOnly. No hay migracion de esquemas que hacer.

Ojo con una asimetria: la normalizacion del generador que convierte un readonly de YAML en readOnly (property-mappers.ts:705) NO se retira. Al desaparecer el alias del tipo, esa normalizacion pasa a ser MAS necesaria, no menos: es lo unico que protege a quien escriba la grafia vieja en un YAML.

Hecho cuando: el alias no existe en el tipo ni en el runtime, y los tres documentos describen el estado resultante.

ATENCION: esta tarea NO es despachable. Toca .claude/skills/catalyst-schema/types-reference.md, y la guarda 1c del despachador bloquea en cola cualquier tarea que declare una ruta bajo .claude/. Se trabaja en sesion interactiva.

Test command: pnpm --filter @aurorajs.dev/core-back test

Files to touch:
- packages/core-back/src/modules/type-handlers/shared/type-handler.types.ts
- packages/core-back/src/modules/type-handlers/functions/sanitize-record.function.ts
- packages/core-back/src/modules/type-handlers/TYPE-HANDLERS.md
- packages/core-back/src/modules/type-handlers/decorators/decorators.spec.ts
- .claude/skills/catalyst-schema/types-reference.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El campo readonly ya no existe en FieldSchema ni en ningun tipo publico de core-back
- [x] #2 La rama que resolvia la doble grafia en sanitize-record.function.ts esta retirada, y readOnly es el unico camino
- [x] #3 La normalizacion del generador que convierte readonly de YAML a readOnly SIGUE en su sitio, con un test que falla si se borra
- [x] #4 Los tres documentos que prometian la retirada describen el estado actual, sin narrativa de antes y ahora
- [x] #5 pnpm --filter @aurorajs.dev/core-back test pasa, y pnpm --filter aurora-back build pasa tras pnpm core:build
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
Evidencia de los criterios de aceptacion:

AC1 - type-handler.types.ts:71 declara solo readOnly?: boolean. El miembro readonly? y su bloque @deprecated ya no existen. Un literal anotado con la clave vieja produce TS2561.
AC2 - sanitize-record.function.ts:134 y :143 leen field.readOnly directamente. Desaparecen effectiveReadOnly, declaresBothSpellings, usesDeprecatedAlias y los dos helpers de aviso deduplicado.
AC3 - git diff sobre packages/cli/src/generator devuelve cero lineas. La normalizacion sigue en schema-loader.ts:290-307, y packages/cli/test/codegen/backend/deprecated-readonly-end-to-end.test.ts:75-76 falla si se borra.
AC4 - asimetria declarada en los tres documentos: type-handler.types.ts:67, TYPE-HANDLERS.md:546 y .claude/skills/catalyst-schema/types-reference.md:217-221. Sin narrativa antes/ahora.
AC5 - pnpm --filter @aurorajs.dev/core-back test: 60 suites, 962 tests, todos en verde. pnpm core:build y pnpm --filter aurora-back build terminan sin errores.

Puertas adicionales: barrels lint no senala ningun fichero de core-back. Prettier pasa sobre los ficheros TypeScript del diff; RELEASE_NOTES-3.0.0.md ya fallaba en HEAD, medido contra la copia de HEAD dentro del arbol, asi que no se reformatea.

Fuera de alcance, registrado aparte: T-92 cubre la cuarta promesa, en aurora-2.0.json del repositorio aurora-json-schema.

## Registro de ejecución

- **Modo:** supervisada — toca .claude/skills/, ruta que ningún carril del despachador puede escribir (guarda 1c)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: respuesta a Blocked, otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #209
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-15 09:52
---
Bloqueado: la tarea declara ".claude/skills/catalyst-schema/types-reference.md", una ruta bajo un segmento ".claude". Con --permission-mode dontAsk (el modo del dispatch), el harness deniega CUALQUIER Edit/Write que alcance una ruta con ese segmento, bajo cualquier forma de regla de permisos probada — ningún cambio en los settings del lane lo soluciona (medido 2026-09-10, ver `scripts/backlog/README.md`, "Forbidden paths, split by mechanism"). Ese trabajo necesita una sesión interactiva — quita la entrada de "Files to touch:" y hazlo a mano.
---

created: 2026-09-15 10:01
---
Respuesta: se aborda de forma SUPERVISADA, en sesion interactiva. No se despacha, asi que la guarda 1c no vuelve a aplicar. La entrada .claude/skills/catalyst-schema/types-reference.md se queda en Files to touch: porque describe con exactitud el trabajo real; la nota ATENCION de la descripcion ya impide volver a encolarla.
---

created: 2026-09-15 11:04
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
