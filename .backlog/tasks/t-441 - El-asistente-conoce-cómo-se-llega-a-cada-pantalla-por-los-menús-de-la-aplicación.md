---
id: T-441
title: >-
  El asistente conoce cómo se llega a cada pantalla por los menús de la
  aplicación
status: Done
assignee: []
created_date: '2026-11-23T09:47:00Z'
updated_date: '2026-11-24T08:53:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:tools
milestone: m-34
dependencies: []
references:
  - T-433.2
  - https://github.com/avvale/aurora-catalyst/pull/769
  - https://github.com/avvale/aurora-catalyst/pull/770
  - https://github.com/avvale/aurora-catalyst-docs/pull/17
priority: medium
type: feature
ordinal: 315001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el asistente sabe en qué pantalla está una respuesta (`screen`, `route`), pero no cómo llegar a ella. A «¿cómo creo una cuenta de servicio?» contesta «en Cuentas» sin decir que está en el navbar › IAM › Cuentas. Y la navegación no es un solo menú: navbar (con sus apartados proyecto y plataforma), menú del perfil, selector de idioma y menús propios de pantallas no estandarizadas.

Evidencia: T-433.2, 12.2 (2026-11-23), pregunta por voz al asistente. El capítulo `blueprint/iam/manual/es/account.md` dice «Abre **Accounts** en el menú **IAM**» solo en la sección «Consultar las cuentas»; el buscador envía la sección «Crear una cuenta», y `tools-assistant-build-model-messages.function.ts:51-55` no pasa ningún dato de navegación. Además el manual nombra «Accounts» donde el menú en español muestra «Cuentas» (por comprobar).

Hecho cuando: cualquier sección enviada al modelo lleva el camino para llegar a su pantalla, con un mecanismo flexible que cubra los menús estandarizados y los propios de una pantalla, y el asistente lo usa en su respuesta. El diseño (dónde se declara o de dónde se lee ese contexto) se decide en SDD.

Test command: pnpm --filter aurora-back test src/@app/tools/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Cada sección del manual enviada al modelo lleva el camino de navegación de su pantalla, aunque la sección no lo mencione en su texto
- [x] #2 El mecanismo cubre los menús estandarizados (navbar con proyecto y plataforma, menú del perfil, selector de idioma) y permite aportar el contexto de menús propios de pantallas no estandarizadas
- [x] #3 Los nombres del camino coinciden con lo que el usuario ve en el idioma de la pregunta
- [x] #4 Ante «¿cómo creo una cuenta de servicio?» el asistente indica el camino hasta Cuentas además de los pasos
- [x] #5 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #6 Manual de tools revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #7 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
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
Manual de tools revisado (catalyst-user-manual): actualizado tools — retiradas las líneas de menú escritas a mano de los 14 capítulos (es y en); el camino lo escribe la compilación.

Procesos y reglas de tools revisados: /processes:check — sin cambios (solo capítulos del manual en blueprint/, ningún marcador process:/video: retirado; processes:validate y manual:compile en verde). /business-rules:check — sin cambios (BR-TOOLS-ASSISTANT-USAGE-001..009 coinciden por ruta; ninguna fija los atributos de una sección; navPath sale del manual compilado, no del cliente; br:validate 0 errores, 0 warnings).

AC #1: scripts/manual/compile.ts escribe navPath en cada sección de manual.<lang>.json (726 secciones); el builder lo envía como atributo nav= de <section> (tools-assistant-build-model-messages.function.ts). Tests: compile.test.ts y el handler de ask-assistant.
AC #2: menús estándar desde navigation-data.ts (grupos Proyectos/Plataforma); cabecera, idioma y menú del perfil con el marcador <!-- nav: key[, key] --> en docs/manual/{es,en}/01-navegacion.md; menús propios de pantalla con el mismo marcador (pestaña Contactos de legal-entity). El menú del perfil lleva el tooltip navigation.ProfileMenu en el elemento de la lista (sin aria-label, por WCAG 2.5.3); límite apuntado en design.md: el tooltip no se abre con el foco del teclado.
AC #3: los nombres salen de las claves transloco frontend/public/i18n/<scope>/<lang>.json, las mismas que pinta la UI (Plataforma > IAM > Cuentas; Menú del perfil > Cerrar sesión).
AC #4: respuesta real (claude-haiku-5-5) en la app del worktree, preguntada desde otra pantalla, 2026-11-24: «Ve a Plataforma > IAM > Cuentas y pulsa Nueva Cuenta. Elige el Tipo Servicio para una integración o un sistema automático. […]». Batería de contrato: 85 % total / 85 % ajuste / 87 % validación, búsqueda 98 %; nav-service-account solo fallaba por la acción esperada (corregido en 4cb8c542b). Los 5 fallos restantes no vienen de este cambio: T-445.
DoD: pnpm --filter aurora-back test src/@app/tools/ → 961 passed; Prettier en verde sobre los ficheros del diff (backend y frontend); hr:lint-barrels: 39 avisos, ninguno en un fichero del diff (ya estaban en main).
AC #7 se cierra tras el merge: archivar el cambio y pasar catalyst-docs-from-spec.

PR #769 abierta a main (2026-11-24), tras mezclar origin/main: 981 tests de tools y 61 del harness en verde, tsc limpio, espejo sin cambios.

AC #7: documentación técnica actualizada en aurora-catalyst-docs PR #17 (concepts/frontend/in-app-user-manual y guides/frontend/write-a-manual-chapter, en y es; build, test y check:links en verde). Archivo del cambio y sincronía de specs: PR #770 (in-app-user-manual 1 modificado + 4 nuevos; user-manual-assistant 2; user-manual-authoring 2). business-rules:promote: sin cambios (el proposal solo declara «mantiene»).

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #770
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-24T08:53:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
