---
id: T-338
title: >-
  Asistente de la herramienta en tools: políticas de uso, conversaciones y
  acciones guiadas (fase A)
status: Done
assignee: []
created_date: '2026-10-29T12:54:00Z'
updated_date: '2026-11-03T08:16:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:tools
milestone: m-30
dependencies:
  - T-327
  - T-339
documentation:
  - openspec/changes/add-help-center-assistant/proposal.md
  - openspec/changes/add-help-center-assistant/design.md
priority: low
type: feature
ordinal: 109500.5
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el usuario necesita preguntar en lenguaje natural sin saber qué pantalla tiene la respuesta, y el cliente necesita controlar quién usa el asistente y cuánto cuesta.

Evidencia: decisiones de diseño tomadas con el propietario el 2026-10-30, en openspec/changes/add-help-center-assistant/design.md.

Hecho cuando: las tres subtareas están en Done y el PR de task/T-338 llega a main.

Cambio OpenSpec: openspec/changes/add-help-center-assistant (sustituye al grupo 8 de add-in-app-user-manual, salvo la 8.4). La fase B (relleno de campos) queda aplazada al cambio futuro add-guided-action-prefill.

Test command: pnpm --filter aurora-back test src/@app/tools/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Con el interruptor apagado, el tope global o el límite del rol alcanzado no se llama al proveedor; con varios roles se aplica el límite más alto; la clave nunca sale del backend
- [x] #2 El asistente responde solo desde secciones que el usuario puede leer, cita cada sección usada y declara su cobertura (answered, partial o not_found)
- [x] #3 El chat flotante no es modal, sobrevive a la navegación y se oculta durante un recorrido
- [x] #4 Las acciones guiadas declaradas en actions.yaml abren la pantalla, el formulario y su recorrido; el modelo solo elige entre las declaradas que el usuario puede abrir y nunca se guarda nada
- [x] #5 Cada pregunta se guarda con sus señales de calidad; leerla exige tools.assistantConversation.get y se borra pasados los días configurados en tools.assistant.conversationRetentionDays
- [x] #6 Pasan /security-review y judgment-day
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
## Registro de ejecución

- **Modo:** supervisada — mode:supervised: Complex con decisiones de diseño del propietario, componentes de Spartan y revisión visual del chat
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 4 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #584
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-30T00:42:00Z

---

2026-10-30: alcance rediseñado con el propietario en sesión. El asistente pasa al BC tools (sección Assistant), con políticas de tokens por rol, conversaciones guardadas y acciones guiadas (fase A). La fase B se aplaza. Se divide en tres subtareas; la tarea vuelve a To Do porque su estado deriva de ellas.

---

created: 2026-11-01T00:32:00Z

---

Bloqueado: la tarea está declarada mode:supervised — necesita una persona en sesión, nunca se despacha a un worker headless. Dos salidas: trabájala en una sesión interactiva, o quítale la etiqueta y ponle la otra en el MISMO edit — backlog task edit <id> --remove-label mode:supervised --add-label mode:headless — y vuelve a encolarla (--add-label por sí solo AÑADE, no sustituye, y dejaría las dos etiquetas mode: puestas a la vez).

---

created: 2026-11-03T07:31:00Z

---

2026-11-03, evidencia de los criterios al abrir el PR #584:
- #1 cuota, tope y límite por rol: tools-assistant-quota.service.spec.ts (DISABLED, GLOBAL_CAP, ACCOUNT_LIMIT, máximo entre roles); clave en ANTHROPIC_API_KEY, nunca en key-value ni en respuestas (spec user-manual-assistant). Reglas BR-TOOLS-ASSISTANT-USAGE-001 y BR-TOOLS-ASSISTANT-USAGE-POLICY-001.
- #2 secciones permitidas, citas y cobertura: tools-ask-assistant-assistant-usage.handler.spec.ts y manual-catalog-section-reader.spec.ts (PR #599, #627).
- #3 chat flotante no modal: PR #603; montado por el puerto HelpAssistantEntry con carga perezosa (layout.component.spec.ts, 3 tests).
- #4 acciones guiadas: tools-guided-action-runner.service.spec.ts ('never calls a mutation other than the turn report') y el handler; regla BR-TOOLS-ASSISTANT-USAGE-002.
- #5 conversaciones y retención: tools-assistant-conversation-retention.service.spec.ts; lecturas con @Auth('tools.assistantConversation.get'); regla BR-TOOLS-ASSISTANT-CONVERSATION-001.
- #7 /security-review y judgment-day en cada subtarea (PR #588, #599, #603, #627) y dos jueces sobre la fusión con main y el puerto HelpAssistantEntry.
- DoD: pnpm --filter aurora-back test src/@app/tools/ pasa (61 ficheros, 507 tests); el commit pasa hr:lint-barrels y br:validate.
- Cambio OpenSpec archivado en openspec/changes/archive/2026-11-03-add-help-center-assistant; specs sincronizadas.

---

created: 2026-11-03T07:31:00Z

---

2026-11-03, seguimiento aplazado por decisión del propietario: se retira el criterio «El paquete Tools exige Identity en el aviso del instalador». La fusión con main sustituyó el instalador por los manifiestos (blueprint/packages/*.yaml, campo requires), y el propietario decidió no declarar requires: [identity] en tools por ahora.
Motivo: el asistente de tools depende de iam sin declararlo (relación toolsAssistantUsagePolicy.role → iamRole, imports de @app/iam/role).
Opciones a valorar: A' — sacar el asistente a un BC propio (assistant) que declare requires: [tools, identity]; u otra.
Punto de entrada: blueprint/packages/tools.yaml y blueprint/packages/identity.yaml (identity ya declara requires: [tools], así que requires: [identity] en tools crearía un ciclo que package-manifest.ts rechaza).

---

created: 2026-11-03T08:16:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
