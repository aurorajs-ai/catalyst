---
id: T-89
title: Retirar el alias deprecado readonly de FieldSchema en core-back 3.0.0
status: In Progress
assignee: []
created_date: '2026-09-15 05:56'
updated_date: '2026-09-15 10:01'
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
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el alias readonly de FieldSchema esta deprecado, y tres documentos del repositorio prometen su eliminacion en core-back 3.0.0. T-76 reclama ese mismo 3.0.0 para hacer obligatorio operation en los decoradores. El propietario decidio el 2026-09-14 cumplir las DOS promesas en la misma version, asi que esta retirada tiene que entrar ANTES de publicar 3.0.0.

Evidencia: la promesa esta en type-handler.types.ts:77, TYPE-HANDLERS.md:566 y .claude/skills/catalyst-schema/types-reference.md:225. El alias sigue declarado (type-handler.types.ts:79) y sigue honrado en runtime (sanitize-record.function.ts:201-205). Lo destapo el juez A de judgment-day sobre T-76, y lo confirme por medicion.

Coste medido el 2026-09-14, y es el motivo del tier Medium: CERO usos del alias en todo el repositorio. La busqueda de readonly da 0 en los field-schema de backend/src y 0 en los aurora.yaml de cliter. Siete ficheros usan ya readOnly. No hay migracion de esquemas que hacer.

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
- [ ] #1 El campo readonly ya no existe en FieldSchema ni en ningun tipo publico de core-back
- [ ] #2 La rama que resolvia la doble grafia en sanitize-record.function.ts esta retirada, y readOnly es el unico camino
- [ ] #3 La normalizacion del generador que convierte readonly de YAML a readOnly SIGUE en su sitio, con un test que falla si se borra
- [ ] #4 Los tres documentos que prometian la retirada describen el estado actual, sin narrativa de antes y ahora
- [ ] #5 pnpm --filter @aurorajs.dev/core-back test pasa, y pnpm --filter aurora-back build pasa tras pnpm core:build
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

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
<!-- COMMENTS:END -->
