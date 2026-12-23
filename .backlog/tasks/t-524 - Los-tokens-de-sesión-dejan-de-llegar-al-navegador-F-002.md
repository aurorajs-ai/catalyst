---
id: T-524
title: Los tokens de sesión dejan de llegar al navegador (F-002)
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-22T19:48:15Z'
updated_date: '2026-12-23T18:27:40Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:o-auth
  - bc:tools
milestone: m-25
dependencies: []
references:
  - openspec/changes/adopt-full-bff-browser-session
  - https://www.rfc-editor.org/rfc/rfc10017
  - https://github.com/aurorajs-ai/catalyst/pull/24
priority: high
type: enhancement
ordinal: 396001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: los tokens de acceso y de refresco viven en `localStorage`. Un script inyectado en el front (XSS) puede copiarlos y usar la sesión desde otro equipo.
Evidencia: hallazgo F-002 del pentest de 2026-12-18 (medio, 4.2), en `token-store.service.ts:84` y `:145`.
Solución acordada: BFF completo (RFC 10017 §6.1). El navegador recibe solo una cookie de sesión HttpOnly. El backend guarda los tokens cifrados y los renueva. Vale para el modo local y para los satélites.
Artefactos nuevos permitidos: el módulo `browser-session` en `o-auth` (tabla y migración) y un puerto en `@aurora/modules/authentication` con su adaptador en `@bridges/o-auth`. Se retira el paquete `authorization-code`; su código pasa a `o-auth`.
Fuera de alcance: F-001 (CSP y cabeceras).
Hecho cuando: ningún token llega al navegador y el login funciona en modo local y en modo satélite.

Test command: pnpm --filter aurora-back test src/@api/o-auth/

Files to touch:
- blueprint/o-auth/
- blueprint/hub/CONTEXT.md
- blueprint/packages/identity.yaml
- blueprint/packages/authorization-code.yaml
- backend/src/@api/o-auth/
- backend/src/@app/o-auth/
- backend/src/@api/authorization-code/
- backend/src/@bridges/o-auth/
- backend/src/@bridges/providers/
- backend/src/@aurora/modules/authentication/
- backend/src/@api/tools/assistant-voice/gateways/
- backend/src/@api/mcp/
- backend/src/main.ts
- backend/test/acceptance/o-auth/
- frontend/src/@aurora/modules/authentication/
- frontend/src/@aurora/modules/graphql/
- frontend/src/app/domains/auth/
- frontend/src/app/domains/admin/
- mobile/src/environments/
- mobile/README.md
- packages/cli/
- scripts/packager/
- scripts/dev.ts
- scripts/dev-ports.ts
- scripts/manual/record.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Tras iniciar sesión en modo local, ni el almacenamiento del navegador ni ninguna respuesta que recibe contienen un token de acceso o de refresco
- [x] #2 Lo mismo se cumple en un satélite (OAUTH_STRATEGY=aurora-hub) con el hub en otro sitio
- [x] #3 Una petición con la cookie de sesión y sin la cabecera propia, o con un Origin no permitido, se rechaza
- [x] #4 La sesión del navegador termina a las 12 horas del inicio, y cada proyecto puede configurar ese máximo
- [x] #5 Cerrar sesión, desactivar la cuenta o cambiar su contraseña termina la sesión del navegador en la petición siguiente
- [x] #6 Suplantar una cuenta y volver a la propia funciona sin que el navegador reciba un token
- [x] #7 La voz del asistente funciona con la cookie de sesión
- [x] #8 La app móvil, el servidor MCP y las integraciones siguen funcionando con Bearer
- [x] #9 El paquete authorization-code ya no existe y las rutas /auth/* funcionan desde o-auth
- [x] #10 Procesos y reglas de negocio de o-auth revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #11 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #12 Manual de o-auth revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #13 Manual de tools revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #14 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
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
Grupos 1 a 3 de 10 implementados (14 de 56 tareas). Grupo 3 pendiente de commit.

Grupo 4 de 10 implementado (20 de 56 tareas). Medición de la tarea 4.6, resolver una sesión (lectura indexada y descifrado): mediana 1,28 ms y p95 1,57 ms (segunda ronda 1,13 y 1,36). El descifrado RSA-2048 supone 0,71 ms de mediana. Referencia con Bearer: GET /auth/verify 0,89 ms de mediana y 1,48 ms de p95. Método: 2000 llamadas secuenciales por ronda tras 200 de calentamiento, unas 10 000 filas, PostgreSQL 18 en Docker, Apple M3 Max. La resolución se mide dentro del proceso y las peticiones Bearer por HTTP local.

Grupo 5 de 10 implementado (24 de 56 tareas): la cookie de sesión autentica peticiones REST y GraphQL.

Grupo 6 de 10 implementado (32 de 56 tareas): login, estado, cierre e impersonación con sesión de navegador; revocación por cuenta y limpieza diaria.

Grupo 7 de 10 implementado (34 de 56 tareas): el socket de voz acepta la cookie de sesión y la comprueba en cada mensaje.

Grupo 8 de 10 implementado (42 de 56 tareas): el frontend usa el estado de sesión del backend y ya no guarda tokens. Falta probarlo en un navegador.

Grupo 9 de 10: 47 de 56 tareas. Una aplicación nueva con identity compila, arranca e inicia sesión. La 9.4 sigue abierta: falta vaciar OAUTH_APPLICATION_SECRET en la plantilla .env del CLI.

Cierre de sesión corregido en commit aparte: si POST /auth/logout falla, /sign-out avisa y ofrece reintentar, y solo navega al emisor tras la confirmación del backend. Frontend 4882, CLI 5801 y empaquetador 616 en verde. Pendiente 9.4 (vaciar el secreto de la plantilla .env).

Grupo 9 en 378e33cc8a; cierre de sesión en e7380fcad1. Grupo 10: 10.1 probada en Chrome (inicio, renovación, suplantación, dos pestañas, cierre con fallo y reintento; de voz, solo la autenticación del socket), 10.2 probada con satélite en 127.0.0.1 y hub en localhost, 10.3 probada (móvil por HTTP, MCP y client credentials 40/40, suite móvil 350). En curso: conformidad con la especificación y revisión de seguridad.

Grupo 10: 10.4 y 10.5 cerradas. Backend 9660, frontend, packager 616 y CLI 5801 en verde; validadores en verde. La conformidad con la especificación y la revisión de seguridad han terminado y sus correcciones están en commits. Quedan la decisión sobre el límite de peticiones del endpoint de tokens, los jueces y la revisión final.

Evidencias de los criterios (rama task/T-524, commit a1ba39aebf):
#1 Navegador Chrome contra pnpm dev: sin JWT ni campos de token en red, almacenamiento ni cookies legibles; browser-session-sign-in.e2e-spec.ts.
#2 Chrome con el satélite en 127.0.0.1 y el hub en localhost: login, renovación y cierre sin fugas; browser-session-hub.e2e-spec.ts.
#3 browser-session-requests.e2e-spec.ts y las pruebas de la guarda.
#4 Máximo de 43200 s, configurable con OAUTH_BROWSER_SESSION_TTL_SECONDS; browser-session-renewal.e2e-spec.ts y browser-session-requests.e2e-spec.ts.
#5 y #6 browser-session-impersonation.e2e-spec.ts; suplantación y vuelta probadas en Chrome.
#7 Sin marcar: el socket se autentica con la cookie (assistant-voice-browser-session.e2e-spec.ts), falta una conversación hablada.
#8 Flujo PKCE de la app móvil por HTTP, suite móvil 350, e2e de MCP y client-credentials. Sin teléfono físico.
#9 blueprint/packages sin authorization-code; package-catalog.test.ts; /auth/* servido por o-auth.
#10 Procesos de o-auth: sin cambios. Reglas: BR-OAUTH-APPLICATION-003 se deroga, BR-OAUTH-ACCESSTOKEN-004 y BR-OAUTH-CREDENTIAL-005 se extienden, y las nuevas declaradas en proposal.md se promueven tras el archivado.
#11 Procesos de tools: sin cambios. Reglas: BR-TOOLS-ASSISTANT-USAGE-012 se extiende tras el archivado.
#12 Manual de o-auth: sin cambios (solo describe pantallas de administración que no cambian).
#13 Manual de tools: sin cambios.
Revisión final: dos jueces sin hallazgos; /code-review high con 7 hallazgos, 2 corregidos y 5 descartados con motivo; segundo juicio sin hallazgos.

#7 Conversación hablada en Chrome contra pnpm dev, con ElevenLabs y Anthropic reales y tokens de acceso de 60 s: dos preguntas de la misma conversación separadas 106 s, ambas guardadas, y el servidor renovó el token de la sesión entre ellas. Repetido con audio sintético (pausas de 30 s y 75 s): respuestas con audio y sin tokens en el navegador.
Incidencia sin reproducir: en un intento anterior la segunda pregunta no se detectó y las barras de nivel no se movieron (el navegador no recibía sonido). Causa no determinada; T-524 no cambia la captura del micrófono.

## Registro de ejecución

- **Modo:** supervisada — cambio de autenticación y sesión, tier complex
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #24

- Archivado y promoción de reglas (PR #26): nuevas BR-OAUTH-BROWSERSESSION-001 a -005, BR-IAM-ACCOUNT-025 y BR-OAUTH-APPLICATION-004 (sucede a -003, derogada). Con referencia nueva: BR-OAUTH-ACCESSTOKEN-004, BR-OAUTH-CREDENTIAL-005, BR-IAM-ACCOUNT-016 y BR-TOOLS-ASSISTANT-USAGE-012. Queda la documentación técnica (AC #14).

- Documentación técnica actualizada en aurorajs-ai/docs#66 (AC #14): concepto «Sesión de navegador», guía de actualización y páginas corregidas, en inglés y español. Build, enlaces y tests sin errores.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-23T17:52:10Z

---

PR mergeado: tarea completada.

---

created: 2026-12-23T17:52:10Z

---

rama task/T-524 NO borrada: conserva commits que no están en origin/main (posible push de rescate sobre una PR ya mergeada — T-6.3). Revísala a mano antes de borrarla.

---
<!-- COMMENTS:END -->
