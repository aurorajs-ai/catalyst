---
id: T-224
title: Mover la máquina de estados de tools a un contexto nuevo automation
status: Done
assignee: []
created_date: '2026-09-30 13:29'
updated_date: '2026-10-01 07:46'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:automation'
milestone: m-17
dependencies: []
references:
  - T-134
priority: high
type: chore
ordinal: 96001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la máquina de estados (T-133) vive en tools, pero el propietario decidió el 2026-09-30, en el explore de T-134, agrupar máquina de estados y motor de reglas en un contexto nuevo automation. Son dos motores separados de la misma capacidad de flujo de trabajo, como en la industria (Jira, Odoo, Camunda).
Evidencia: blueprint/tools/state-machine-*.aurora.yaml (6 módulos); su único consumidor hoy es fixture/stateful-item; T-141 todavía no la ha adoptado en la factura.
Hecho cuando: el contexto automation existe con los módulos de la máquina de estados, tools ya no los contiene, y la máquina se comporta exactamente igual que antes.

Refactorización sin cambio de comportamiento. Incluye renombrar tablas, purgar los permisos antiguos con una migración --custom, mover los puertos de @bridges/tools/state-machine a @bridges/automation y las pantallas del frontend, y los tres pasos manuales de un contexto nuevo (i18n de columnas de relación, perBcSchemas, empaquetador).

Artefactos nuevos permitidos: el contexto automation (blueprint/automation/, backend/src/@app/automation/, @bridges/automation/, frontend automation), aprobado por el propietario el 2026-09-30.

Test command: pnpm --filter aurora-back test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El contexto automation existe con su CONTEXT.md, y blueprint/tools ya no contiene módulos state-machine-*
- [x] #2 Las tablas, permisos, puertos de @bridges y rutas del frontend usan automation; los permisos antiguos de tools se purgan con una migración
- [x] #3 Los tests existentes de la máquina de estados y de fixture/stateful-item pasan sin cambiar su comportamiento
- [x] #4 Las reglas de negocio de blueprint/tools/business-rules/state-machine.md pasan a blueprint/automation con sus citas actualizadas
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
Evidencia de los criterios (rama task/T-224, cambio OpenSpec move-state-machine-to-automation):
- #1: blueprint/automation/ tiene los 5 YAML, sus 10 locks, CONTEXT.md y business-rules/; blueprint/tools no tiene ningún state-machine-* (verificador de conformidad 10.2).
- #2: tablas automation_state_machine_* (migración 20260930203947, 6 tablas + 11 índices + 5 secuencias renombradas, sin DROP/CREATE); 36 permisos automation.stateMachine* + automation.access; puertos @bridges/automation/state-machine; rutas /automation/state-machine-*. La migración --custom 20260930204014 purgó 36 permisos tools.stateMachine* y 36 enlaces a roles (medido: 0/0 después). Aplicada en la BD de desarrollo compartida por decisión del propietario.
- #3: backend 2726/2726 antes y después (también tras el rebase); e2e completa en verde tras migrar (29 ficheros, 358 tests; state-machine-capability incluida); ninguna aserción cambió (verificador 10.2 y los dos jueces).
- #4: blueprint/automation/business-rules/state-machine.md con BR-AUTOMATION-STATE-MACHINE-001..007 (decisión D7: mismos números, id anterior en Origen); br:validate 0 errores, br:validate:citations exit 0.
DoD: Prettier sin avisos nuevos en el diff (los 6 avisos ya existen en main, ficheros generados); hr:lint-barrels sin violaciones blocking.
Puertas: /security-review sin hallazgos (76/76 endpoints con el mismo @Auth); judgment-day APPROVED (1 WARNING real corregido: la nota post-deploy incluye automation.access); /code-review high sin hallazgos que actuar.
Pendiente tras el deploy: conceder a mano automation.access y los 36 automation.stateMachine* (37) a los roles que tenían los de tools.

PR: https://github.com/avvale/aurora-catalyst/pull/373

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #373
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-01 06:41
---
PR mergeado: tarea completada.
---

created: 2026-10-01 06:57
---
Done escrito a mano revertido a In Progress: la rama task/T-224 existe pero GitHub no reporta su PR como mergeada (estado: OPEN).
---

created: 2026-10-01 07:46
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
