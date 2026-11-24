---
id: T-371
title: >-
  El asistente lee el formulario abierto, explica sus campos y rellena los
  selectores de opciones fijas
status: Done
assignee: []
created_date: '2026-11-05T20:23:00Z'
updated_date: '2026-11-11T11:04:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:tools
milestone: m-30
dependencies:
  - T-370
  - T-378
  - T-379
priority: medium
type: feature
ordinal: 243001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el asistente abre el formulario de una acción guiada, pero no sabe qué tiene el formulario ni puede ayudar dentro de él: el usuario no sabe qué le falta, qué significa cada opción, y tiene que marcar a mano lo que ya dijo en la conversación («quiero express»).

Evidencia: T-338 aplazó la fase B (relleno) a add-guided-action-prefill; ToolsAssistantAction solo lleva actionId, kind, label, route y tourId; ningún formulario generado acepta valores desde fuera (exploración 2026-11-08, ver notas).

Hecho cuando:
- Cada formulario generado de un módulo con hasAssistant: true se registra en AssistedFormService (@aurora/modules/assisted-form/), que expone snapshot(), patch() y focus() sobre su signalForm.
- Con cada pregunta, el chat envía la foto del formulario abierto: valores, errores y obligatorios vacíos; de password, encrypted y campos con hasAssistant: false solo su estado, nunca su valor. La foto no se guarda en el turno.
- El asistente explica cualquier campo; solo escribe selectores de opciones fijas (enum, booleano) cuando el usuario lo pide, de forma directa, resaltando el campo y anunciándolo. Texto y relaciones los rellena el usuario.
- Foco (texto y relación) con focusBoundControl() y resaltado temporal con formFieldBindings()[0].element. El resaltado se quita al cambiar el valor, al resaltar otro campo, al enviar otra pregunta o al cerrar el formulario. Sin temporizador.
- Al proponer una acción, el modelo da valores solo para los campos de su prefill (actions.yaml); el backend valida la lista permitida; el ejecutor abre el formulario, espera su registro y llama a patch(); AssistedFormService valida cada valor contra las opciones del formulario abierto.
- GuidedActionRunner sale de manual/ a @aurora/modules/guided-action/. La paleta de comandos no usa el relleno.
- Se deroga BR-TOOLS-ASSISTANT-USAGE-002 y se crean dos reglas: acciones con prefill (sustituye a la 002) y asistencia dentro del formulario.
Change OpenSpec: add-guided-action-prefill (bloque 3 de 3). Depende de T-378 (memoria y diálogos) y T-379 (catálogo promovido, hasAssistant, prefill).

Test command: pnpm --filter aurora-back test src/@app/tools/assistant-usage/

Files to touch:
- openspec/changes/add-guided-action-prefill/
- backend/src/@app/tools/assistant-usage/
- backend/src/@app/tools/anthropic/
- backend/src/@api/tools/assistant-usage/
- frontend/src/@aurora/modules/
- frontend/src/app/domains/admin/apps/tools/assistant/
- blueprint/tools/business-rules/
- packages/cli/src/templates/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un formulario generado con hasAssistant: true se registra en AssistedFormService y el asistente recibe su foto sin el valor de password, encrypted ni campos con hasAssistant: false
- [x] #2 El asistente escribe un selector de opciones fijas cuando el usuario lo pide, lo resalta y lo anuncia; nunca escribe texto ni relaciones y nunca guarda
- [x] #3 El asistente pone el foco o resalta el campo que explica, y el resaltado se quita con las cuatro condiciones acordadas
- [x] #4 Al proponer una acción, solo se rellenan campos de su prefill; el backend valida la lista y AssistedFormService descarta un valor que no está entre las opciones del formulario
- [x] #5 La paleta de comandos no usa el relleno
- [x] #6 BR-TOOLS-ASSISTANT-USAGE-002 derogada y las dos reglas nuevas escritas; procesos de tools revisados con /processes:check — sin cambios | actualizados <ids>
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
## Exploración /opsx:explore (2026-11-08) — decisiones con el usuario

Reparto: el trabajo original se parte en tres changes SDD (framework): T-378 assistant-conversation-memory (memoria + diálogos), T-379 promote-guided-action-catalog (catálogo, hasAssistant, prefill, base generada) y este T-371 add-guided-action-prefill, que depende de los dos. Tareas laterales: T-376 (prefijo catalyst- en las tres skills -guard), T-377 (29 listas en diálogo sin main-action), T-380 (*.aurora.yaml -> *.module.yaml).

Decisiones:
1. Mecanismo: puente vivo AssistedFormService en @aurora (no core-front: core-front solo tiene piezas sin UI y los formularios importan de '@aurora'). Se descartó el estado de navegación (entrega única) y escribir en el DOM (salta la validación del modelo).
2. SRP: guided-action/ (ejecutor, movido desde manual/) y assisted-form/ (registro de formularios). El nombre evita 'bridge' (choca con @bridges del backend).
3. Solo se rellenan selectores de opciones fijas (enum, booleano). Relaciones fuera: necesitan resolver un nombre a un id con permisos (igual que update).
4. Foco/resaltado con API pública de Signal Forms 22: focusBoundControl() y formFieldBindings()[n].element (@publicApi 22.0). Sin ids ni data-* nuevos. Pendiente de prototipo: focusBoundControl() en un control no nativo (hlm-select).
5. hasAssistant: true en el módulo, hasAssistant: false en la propiedad; password/encrypted siempre excluidos. Motivo de la declaración: la foto sale hacia el proveedor de IA (RGPD, contratos, secretos que el tipo no delata como key-value.value con type SECRET).
6. Escritura directa cuando el usuario lo pide, con resaltado y anuncio; sin botón de confirmación (regla de oro 2).
7. La foto del formulario no se guarda en el turno.
8. prefill: lo declara actions.yaml; backend valida lista permitida; AssistedFormService valida valores contra el formulario vivo (sirve también para pantallas propias como el motor de reglas, que se registran a mano o no participan).
9. Reglas: derogar BR-TOOLS-ASSISTANT-USAGE-002 (su 'como máximo navega, abre y lanza el recorrido' deja de ser cierto) y crear dos reglas nuevas.

Medido en el navegador (localhost:4200, iam/tenant en diálogo): el clic en el chat cae en cdk-overlay-backdrop, el diálogo se cierra y se pierde lo escrito; el foco por código en el chat sí funciona con el diálogo abierto. Lo resuelve T-378.

## Evidencia de los criterios (2026-11-11, rama task/T-371)

- #1: plantilla __module_name__-form.component.ts.eta (registro en el constructor solo con hasAssistant: true; isMasked = isMaskedReadProperty || hasAssistant: false); tests assisted-form-registration.test.ts («registers the form…», «marks password, encrypted and hasAssistant: false properties as masked»); assisted-form.service.spec.ts «carries no value or options for masked fields»; el turno guardado no lleva la foto (handler spec).
- #2: assisted-form.service.ts patch() solo escribe enum/boolean no enmascarados ni desactivados, con opción exacta, y marca el campo como modificado; tests «never writes text, relation or masked fields», «a disabled field is dropped»; el chat anuncia desde el valor real del formulario («announces the value the form holds…»); sin ruta de guardado («sends no mutation and no query»).
- #3: focus() con focusBoundControl() y primer descendiente tabulable (medido en el navegador, spike D4); las cuatro condiciones de retirada y «is not removed by the passing of time» en assisted-form.service.spec.ts.
- #4: compile.ts computePrefill { field, options } (9 tests «guided actions prefill»); handler «keeps the values of the fields the action declares and drops the others»; patch() «drops a value outside the options»; runner «waits for the form to register, then patches it».
- #5: command-palette.component.ts llama runner.run(action) sin prefill (spec: run.mock.calls[0][1] undefined).
- Puertas: conformidad con la spec 73/77 + 4 parciales corregidos; /security-review sin altas (límite de tamaño de la foto descartado por el dueño); judgment-day APPROVED en ronda 2; /code-review high revisado; tests: back tools 663, manual 91, compile 86, front @aurora/modules 786, asistente 84, cli 5148, packager 510; ng build OK; Prettier limpio.
- Seguimiento: T-386 (formulario embebido).

- #6: BR-TOOLS-ASSISTANT-USAGE-002 derogada (promote de 2026-11-11-add-guided-action-prefill); BR-TOOLS-ASSISTANT-USAGE-004 (acciones con relleno) y 005 (asistencia dentro del formulario) escritas y active en blueprint/tools/business-rules/assistant-usage.md; pnpm br:validate: 0 errores, 0 warnings; /processes:check de tools: sin cambios.

- PR #685 a main (main fusionada; CI local en verde, incluida la compilación de un proyecto nuevo con identity y reporting).

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #685
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-10T09:37:00Z

---

Cambio de la decisión 8 (exploración de T-379, 2026-11-10): prefill ya NO lo declara actions.yaml. La compilación del manual lo calcula desde el YAML del módulo (hasAssistant: true en el módulo; campos enum y boolean sin hasAssistant: false ni readOnly) y lo escribe en la acción compilada (manual.<lang>.json). La lista permitida del backend y AssistedFormService leen ese valor compilado. Pantallas propias sin module.yaml (p. ej. el motor de reglas) no participan hasta que haya una necesidad real.

---

created: 2026-11-11T11:04:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
