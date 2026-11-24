---
id: T-134
title: Construir el motor de reglas genérico con registro por contexto
status: Done
assignee: []
created_date: '2026-09-18 20:32'
updated_date: '2026-10-01 11:56'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:automation'
milestone: m-17
dependencies:
  - T-133
  - T-224
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 12001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F8) pide un motor de reglas configurable y acumulativo. El propietario decidió el 2026-09-18 que sea una capacidad de producto: otro cliente debe añadir campos, operadores y acciones sin tocar el núcleo.
Evidencia: ningún contexto de blueprint/ tiene motor de reglas; la F8+ de la Fase 2 ya exige añadir acciones en el propio IAG7.
Hecho cuando: un contexto inscribe sus campos comparables y sus acciones, el cliente configura reglas con orden de ejecución, y el motor evalúa un elemento y ejecuta todas las acciones cuyas condiciones se cumplen.

Lugar decidido el 2026-09-30: módulos nuevos del motor en el contexto automation, junto a la máquina de estados (T-224 crea el contexto y mueve la máquina). Motor propio, sin librería de npm. Decisiones del explore en las notas.

Artefactos nuevos permitidos: los módulos del motor de reglas dentro de automation (blueprint/automation/, backend/src/@app/automation/, @bridges/automation/rules-engine/, frontend automation) y el puerto de inscripción en @bridges. Los módulos CRUD de Reglas y Buzones del PRD pertenecen al motor, no al portal.

Test command: pnpm --filter aurora-back test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El núcleo no conoce ninguna acción ni campo concreto: cada contexto los inscribe en un registro
- [x] #2 Operadores del PRD disponibles: existe, no existe, igual, distinto; añadir un operador no modifica el evaluador
- [x] #3 La evaluación es acumulativa y respeta la prioridad numérica de cada regla
- [x] #4 Reglas, condiciones, acciones con sus parámetros y destinos de correo viven en tablas editables con pantallas generadas
- [x] #5 Re-evaluar un elemento re-ejecuta las acciones, y cada ejecución devuelve un resultado que el consumidor puede registrar
- [x] #6 Una acción que falla no impide registrar las que ya se ejecutaron
- [x] #7 La acción pasar a estado X usa el puerto de la máquina de estados
- [x] #8 La tabla de códigos de destino asocia un código a uno o varios buzones, y una acción puede resolver sus destinos por el valor de un campo del elemento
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
## Decisiones del explore (2026-09-30)

- Lugar: contexto nuevo automation con los dos motores (máquina de estados y reglas) como módulos separados. Descartados: tools (cajón de sastre), un contexto rules-engine aislado, @aurora y core-back (sin YAML no hay pantallas generadas, criterio #4).
- Relación entre motores: dos motores separados con un punto de integración estrecho, como en la industria (Jira Automation, Odoo base.automation, Camunda BPMN→DMN). El motor llama a la máquina con la acción «pasar a estado X» (TOOLS_STATE_MACHINE_TRANSITIONER/READER, que T-224 renombra). La máquina no conoce el motor.
- Disparo futuro «al entrar en el estado X, ejecuta acciones»: se resolverá con un evento que emite la máquina y escucha el motor (patrón B), sin ciclo entre módulos. No se construye ahora.
- Sin librería: ninguna de npm cubre tablas editables, estado por fila, guardas por rol ni el registro de acciones por contexto. Evaluadas y descartadas: xstate, robot3, json-rules-engine (no ejecuta acciones, sin exists, misma prioridad en paralelo), @gorules/zen-engine (binario nativo, modelo JDM), json-logic-engine.
- Diseño que se copia: separación hecho/operador/almanac de json-rules-engine (cada hecho se calcula una vez por evaluación); semántica COLLECT / RULE ORDER de DMN como nombre de la evaluación acumulativa; definición por nombre e implementación en un registro aparte (XState).
- Bucles: por defecto, una acción no vuelve a disparar reglas (Jira, Drools no-loop). Aplica al encadenado de T-140.
- Aprobaciones (contabilidad → jefe X o Y → área y nacional): fuera de alcance. Si llega, es un módulo aparte de automation (como Approval Processes de Salesforce) que se enchufa a la máquina con una guarda por nombre (columna opcional guardCode en la transición). No se construye ahora.
- Etiquetas de tipo «issues» (Orion): son atributos del elemento, no estados paralelos. El motor las lee como un hecho más.

## Abierto para /opsx:propose

- Tablas: base de 6 (rule, rule_condition, rule_action con parámetros jsonb, mailbox, destination_code, pivote destination_code_mailbox). Hasta 9 si el registro vuelca su catálogo al arrancar (rule_entity, rule_field, rule_action_type) para que las pantallas generadas muestren desplegables en lugar de códigos de texto. Sin decidir.
- El registro de campos, operadores y acciones es código (inscripción al arrancar por un puerto en @bridges, como TOOLS_STATE_MACHINE_REGISTRAR). El historial de ejecuciones es del consumidor (F14), no del motor.
- No existe entidad de buzones ni puerto de envío de correo; solo el transporte SMTP de @aurora/modules/mailer. La acción de reenvío es T-138.

Línea base de tests (add-rules-engine 1.3, 2026-10-01): `pnpm --filter aurora-back test` sobre el árbol limpio tras `pnpm cli:build` → 301 ficheros, 2726 tests en verde.

## Evidencia de los criterios de aceptación (add-rules-engine, 2026-10-01)

Rutas relativas a backend/. E2E = test/acceptance/fixture/rules-engine-capability.e2e-spec.ts (53/53 en verde contra la aplicación real, lanzado por el propietario). RUN = src/@app/automation/shared/functions/automation-rules-engine-run.function.ts.

- #1 El núcleo no conoce campos ni acciones: el registro (automation-rules-engine-registry.service.ts) solo lo llena el puerto AUTOMATION_RULES_ENGINE_REGISTRAR; MOVE_TO_STATE solo existe si el consumidor lo pide. E2E «holds only what an entity declared».
- #2 Operadores EXISTS, NOT_EXISTS, EQUALS y NOT_EQUALS inscritos por el mismo puerto (automation-rules-engine-built-in-operators.registration.ts); un operador nuevo (STARTS_WITH) funciona sin tocar el evaluador. E2E de operadores y de STARTS_WITH.
- #3 Evaluación acumulativa regla a regla por prioridad y rowId (RUN, D6). E2E de orden, empate por rowId y regla posterior que ve el efecto de una anterior.
- #4 Diez tablas automation_rules_engine_* con pantallas generadas; parameters (jsonb) se edita en un área de texto escrita a mano que solo acepta un objeto JSON (rules-engine-action-parameters.ts y su spec). E2E «configures a rule through the API».
- #5 Re-evaluar re-ejecuta: E2E «re-runs the actions on every call» cuenta dos ejecuciones reales (COUNT_RUN) y ninguna con la regla desactivada; el resultado por regla y acción lo devuelve el puerto AUTOMATION_RULES_ENGINE_EVALUATOR.
- #6 Una acción que falla no impide las demás: un savepoint por acción (automation-rules-engine-evaluator.adapter.ts). E2E «failure in the middle of a run».
- #7 MOVE_TO_STATE usa AUTOMATION_STATE_MACHINE_READER y AUTOMATION_STATE_MACHINE_TRANSITIONER (automation-rules-engine-move-to-state.service.ts), solo con transiciones automáticas. E2E de MOVE_TO_STATE aceptado, rechazado y sin cambio.
- #8 Pivote destination-code ↔ mailbox; resolución por código y por valor de campo (automation-rules-engine-destination-resolver.service.ts). E2E de destinos.

Puertas: conformidad con la spec (todos los escenarios implementados), /security-review (sin hallazgos altos ni medios), judgment-day con dos jueces (2 hallazgos verificados y corregidos; ronda 2 limpia: APPROVED).

## Pendientes (no son trabajo de esta tarea)

- Skill propia de automation (design D15): sería un artefacto nuevo y necesita el consentimiento del propietario por la puerta de artefactos arquitectónicos. Hoy la máquina de estados se documenta en catalyst-tools y el motor en blueprint/automation/CONTEXT.md.
- Tras /opsx:archive: /business-rules:promote de las 10 reglas BR-AUTOMATION-RULES-ENGINE y, después, las citas @rule opcionales (tarea 11.4).
- 12.1 y 12.2 quedan sin marcar: back:lint, hr:lint-barrels y tsc fallan en el árbol completo por errores anteriores a este cambio (29 ficheros con errores de tsc, ninguno del cambio); el cambio no añade ninguno.

## Registro de ejecución

- **Modo:** supervisada — crea módulos y puertos nuevos en automation y su e2e aplica migraciones en la base de datos compartida
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #377
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-30 13:29
---
Decidido en el explore del 2026-09-30: máquina de estados y motor de reglas viven en un contexto nuevo automation. T-134 debe ejecutarse después de T-224 (mover la máquina de estados de tools a automation). Las dependencias de T-134 están congeladas por estar In Progress; este comentario registra el orden. La etiqueta bc:rules-engine queda desfasada: el contexto es automation.
---

created: 2026-10-01 11:06
---
PR mergeado: tarea completada.
---

created: 2026-10-01 11:52
---
Done escrito a mano revertido a In Progress: la rama task/T-134 existe pero GitHub no reporta su PR como mergeada (estado: OPEN).
---

created: 2026-10-01 11:56
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
