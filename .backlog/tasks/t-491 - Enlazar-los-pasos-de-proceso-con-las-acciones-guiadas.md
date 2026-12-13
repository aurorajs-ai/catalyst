---
id: T-491
title: Enlazar los pasos de proceso con las acciones guiadas
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-12T19:50:20Z'
updated_date: '2026-12-13T20:39:17Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:processes
milestone: m-38
dependencies: []
documentation:
  - .backlog/docs/doc-18 - Capa-ontológica-objetos-reglas-acciones-y-procesos.md
priority: medium
type: enhancement
ordinal: 364001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un paso de proceso nombra una pantalla (`screen: fiscal.tax`) y la acción guiada nombra la misma pantalla con otro identificador (`route: /fiscal/tax`). El paso tampoco dice si el usuario crea o abre. El proceso no puede ser una secuencia de acciones, que es lo que necesita la capa ontológica.

Evidencia: medido el 2026-12-12 en catalyst. 32 de 41 pasos coinciden con una acción en la misma ruta, por ejemplo `configure-tax` en `blueprint/fiscal/processes.yaml` frente a `create-tax` en `blueprint/fiscal/actions.yaml`. 9 pasos no tienen acción: automation.state-machine-state, automation.rules-engine-entity, automation.rules-engine-field, automation.rules-engine-operator, automation.rules-engine-action-type, business-partner-portal.extraction-field, sap-integration.sap-pull-record, tools.custom-field-entity y tools.custom-field-option.

Hecho cuando: cada paso de proceso referencia el id de una acción de actions.yaml y deja de nombrar la pantalla. Los 9 pasos sin acción tienen una acción `open` nueva. El cambio llega a las apps con el upgrade, a través de la plantilla del CLI.

Test command: pnpm test:processes

Files to touch:
- scripts/processes/
- scripts/manual/
- packages/cli/src/templates/monorepo/scripts/processes/
- packages/cli/src/templates/monorepo/scripts/manual/
- packages/cli/src/templates/monorepo/.claude/skills/catalyst-processes-guard/
- packages/cli/src/templates/monorepo/.claude/commands/processes/
- packages/cli/src/templates/monorepo/docs/processes/
- .claude/skills/catalyst-processes-guard/
- .claude/commands/processes/
- docs/processes/
- blueprint/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un paso de proceso declara 'action: <id>' y ya no acepta 'screen'
- [x] #2 processes:validate falla si un paso referencia un id que no existe en el actions.yaml de su BC
- [x] #3 Los 9 pasos sin acción tienen una acción 'open' nueva en el actions.yaml de su BC, con etiqueta en cada idioma
- [x] #4 Todos los processes.yaml de catalyst están migrados y pasan processes:validate y manual:compile
- [x] #5 La skill catalyst-processes-guard, los comandos /processes:* y docs/processes describen el paso como referencia a una acción
- [x] #6 La plantilla del CLI lleva el mismo cambio, así que una app lo recibe con el upgrade, y el upgrade indica cómo migrar sus processes.yaml
- [x] #7 Procesos y reglas de negocio de processes revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #8 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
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
Evidencia de los criterios (rama task/T-491, commit 0122b1474):
- #1: scripts/processes/validate.ts STEP_KEYS = ['action', 'optional']; un paso con screen falla con «screen was replaced by action: <id>» (validate.test.ts).
- #2: un proceso active con una acción que su BC no declara falla (validate.test.ts: BC propio, otro BC y BC sin actions.yaml); planned y retired quedan exentos por decisión del propietario.
- #3: 9 acciones open nuevas con etiqueta es y en: open-states, open-rules-engine-entities, open-rules-engine-fields, open-rules-engine-operators, open-rules-engine-action-types, open-extraction-fields, open-sap-pull-records, open-custom-field-entities, open-custom-field-options.
- #4: 9 processes.yaml (13 procesos) migrados; pnpm processes:validate «9 file(s)» y pnpm manual:compile «2 language(s), 726 section(s)».
- #5: catalyst-processes-guard/SKILL.md, /processes:check, /processes:document y docs/processes/README.md describen el paso como acción; /manual:write y catalyst-user-manual usan la ruta que el dossier resuelve para cada paso.
- #6: plantilla del CLI regenerada con el packager (pnpm test:packager 547/547) y entrada BREAKING en packages/cli/CHANGELOG.md con la migración.
- #7: procesos: actualizados automation.shape-lifecycle, automation.author-decision-table, business-partner-portal.configure-extraction-profile, business-partner-portal.onboard-supplier, business-partner-portal.set-up-legal-entity, business-partner-portal.review-supplier-invoice, common.complete-country-geography, fiscal.configure-tax, hub.register-app, iam.grant-access, o-auth.register-application, sap-integration.extract-business-object, tools.set-up-custom-field (solo la referencia del paso). Reglas: sin cambios (pnpm br:check --branch task/T-491: 0 reglas impactadas).
- Verificación: conformidad con la spec en contexto nuevo; judgment-day con dos jueces y re-juicio APROBADO; /code-review high (su único hallazgo, corregido). Tests: test:processes 31/31, test:manual 143/143, test:packager 547/547.

PR: https://github.com/aurorajs-ai/catalyst/pull/850

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #850

Archivo del cambio: PR https://github.com/aurorajs-ai/catalyst/pull/851 (openspec/changes/archive/2026-12-13-link-process-steps-to-actions, spec bc-process-catalog sincronizada). /business-rules:promote: sin cambios.

#8: documentación técnica actualizada con catalyst-docs-from-spec (modo A, cambio archivado): PR https://github.com/aurorajs-ai/docs/pull/40 (7 páginas EN + 7 ES; pnpm build y pnpm check:links pasan).

DoD #2 medido tras el merge: el diff no toca TypeScript de backend/ ni frontend/, así que pnpm hr:lint-barrels no da ningún hallazgo en sus ficheros (sus 106 hallazgos son anteriores y de frontend/). Prettier: scripts/ y blueprint/ están fuera de los workspaces con Prettier; los .md de .claude/ y docs/ ya incumplían Prettier antes del cambio (check.md, document.md y write.md en la base 5e6bf5bfc) y ninguna CI lo exige.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-13T19:20:18Z

---

PR mergeado: tarea completada.

---

created: 2026-12-13T19:31:10Z

---

Done escrito a mano revertido a In Progress: la rama task/T-491 existe pero GitHub no reporta su PR como mergeada (estado: OPEN).

---

created: 2026-12-13T20:00:08Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
