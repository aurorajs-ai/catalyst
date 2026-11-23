---
id: T-433
title: Canal de voz para el asistente con perfil local y perfil servicio
status: Done
assignee: []
created_date: '2026-11-21T23:13:00Z'
updated_date: '2026-11-23T16:35:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:tools
milestone: m-34
dependencies: []
references:
  - T-408
documentation:
  - >-
    .backlog/docs/doc-16 -
    PRD-—-Canal-de-voz-del-asistente-perfil-local-y-perfil-servicio.md
priority: medium
type: feature
ordinal: 305001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el asistente de tools solo funciona por texto. Se quiere un canal de voz con puertos y adaptadores, elegible por configuración y por pieza: perfil local (sin internet) y perfil servicio (ElevenLabs + Claude).

Evidencia: requisitos completos en el PRD (doc-16). Choques medidos con el código el 2026-11-22: el repo no tiene NATS ni microservicios (un único backend NestJS); el frontend es Angular 22, no 21; los componentes son Spartan, no `au-*`. Se resuelven con el usuario en `/openspec-explore`.

Hecho cuando: el change de OpenSpec está diseñado con el plan por fases aprobado, y las fases están creadas como subtareas de esta tarea.

Test command: pnpm --filter aurora-back test src/@app/tools/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Plan por fases aprobado por el usuario en /openspec-explore, con ficheros, dependencias nuevas y su licencia, riesgos y forma de prueba de cada fase
- [x] #2 APIs, SDKs, modelos y licencias de ElevenLabs, Anthropic, vad-web, openWakeWord, whisper.cpp/mlx-whisper, SpeechBrain y sherpa-onnx verificados en su documentación actual
- [x] #3 Choques del PRD con el código (NATS, Angular 21, componentes au-*) decididos por el usuario y registrados en el design.md
- [x] #4 Cada fase creada como subtarea de esta tarea, en el hito m-34
- [x] #5 Ninguna operación con efectos se ejecuta por voz sin la confirmación programática existente
- [x] #6 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #7 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #8 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #9 La sesión de voz se abre y se cierra manualmente desde el asistente, replicando el modelo de Claude Desktop para Mac (verificado en su documentación actual); la palabra de activación queda aplazada a T-435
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
Diseño (2026-11-22): change `openspec/changes/add-assistant-voice-channel` completo y válido (`openspec validate --strict`). Fases creadas como subtareas en m-34: T-433.1 (F1, perfil servicio) y T-433.2 (F2, perfil local). Aplazadas con su motivo: T-434 operaciones con efectos + confirmación + verificación del hablante; T-435 palabra de activación; T-436 métricas y batería comparativa (antes del piloto); T-437 clasificador de relevancia (solo tras incidencia en piloto). Artefactos A1 (módulo `assistant-voice`) y A4 (batería de contrato por puerto) consentidos por el usuario. Choques del PRD (NATS/Python, Angular 21, `au-*`) decididos y registrados en design.md (D1) y proposal.md.

Cierre de la tarea madre (2026-11-23). PRs #759 (T-433.1) y #761 (T-433.2) fusionadas en `task/T-433`; las 46 tareas de `tasks.md` marcadas; `origin/main` fusionada en la rama sin conflictos (4c331381d; ningún fichero tocado en los dos lados).
- #5: la voz no añade operaciones ni otro camino de pregunta (D1, D2). Medido: el handler `ask-assistant` no cambia en la rama; en `tools-assistant.service.ts` solo cambian los dos campos de estado de los modos de escucha.
- #6: procesos de `tools` sin cambios (T-433.1 y T-433.2). Reglas: enunciados sin cambios; referencias de implementación de BR-TOOLS-ASSISTANT-USAGE-003/-004/-005/-006 actualizadas al builder compartido (D11); 3 reglas nuevas declaradas en proposal.md para `/business-rules:promote` tras archivar.
- #7: manual actualizado en `docs/manual/{es,en}/04-asistente.md`, sección «Hablar con el asistente» (T-433.1); F2 sin cambios visibles.
- #9: la sesión se abre y se cierra a mano (gesto sobre el botón y chat); sin palabra de activación y sin cierre por silencio (spec `tools-assistant-voice`, requisito de sesión, escenario «Silence does not close the session»). Palabra de activación aplazada a T-435.

Business rules promovidas (commit 9dfd1a1a6, archivo 2026-11-23-add-assistant-voice-channel): BR-TOOLS-ASSISTANT-USAGE-007 (oferta y vida de la sesión de voz), BR-TOOLS-ASSISTANT-USAGE-008 (la transcripción se pregunta por el camino escrito), BR-TOOLS-ASSISTANT-USAGE-009 (solo se pronuncia un turno guardado de la cuenta del token). Las tres en active/blocking.

AC #8: documentación técnica actualizada con catalyst-docs-from-spec (modo A, archivo 2026-11-23-add-assistant-voice-channel) — PR de docs avvale/aurora-catalyst-docs#15: concepto «assistant-voice-channel» y guía «enable-voice-in-the-assistant» (EN y ES); pnpm build y check:links pasan. Citas @rule de BR-TOOLS-ASSISTANT-USAGE-007/008/009 añadidas en el commit 3c8449785.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #763
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-23T13:21:00Z

---

Bloqueado: la tarea está declarada mode:supervised — necesita una persona en sesión, nunca se despacha a un worker headless. Dos salidas: trabájala en una sesión interactiva, o quítale la etiqueta y ponle la otra en el MISMO edit — backlog task edit <id> --remove-label mode:supervised --add-label mode:headless — y vuelve a encolarla (--add-label por sí solo AÑADE, no sustituye, y dejaría las dos etiquetas mode: puestas a la vez).

---

created: 2026-11-23T16:35:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
