---
id: T-497
title: Crear la base de aplicaciones móviles con Ionic
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-15T11:01:43Z'
updated_date: '2026-12-16T10:35:49Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:mobile
  - bc:fixture
milestone: m-39
dependencies: []
references:
  - https://github.com/aurorajs-ai/orion-app
  - openspec/changes/add-mobile-application-base
priority: high
type: feature
ordinal: 370001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: Catalyst no tiene base para aplicaciones móviles. Cada solución con usuarios de campo (la primera, la migración de Orion, hoy en Flutter) tendría que empezar de cero login, navegación, tema y cámara.
Evidencia: no hay ninguna mención a Ionic ni a Capacitor en el repositorio; la app de referencia es https://github.com/aurorajs-ai/orion-app (12 pantallas, procesos guiados por perfil, fotos y sesión en almacenamiento seguro).
Alcance: aplicación `mobile/` con Ionic 9, Angular 22 y Capacitor 9, organizada por perfil y proceso; login con navegador del sistema y PKCE; acceso por permisos; tema por proyecto con paleta y estilo separados; proceso de ejemplo sobre `fixture/stateful-item`.
Fuera de alcance: soporte móvil en el CLI y en `catalyst new` (el packager solo se ajusta para excluir `mobile/`), generación de pantallas, modo sin conexión, avisos push, GPS y escáner.
Hecho cuando: el proceso de ejemplo se completa de principio a fin en Android e iOS con dos estilos distintos.

Test command: pnpm --filter aurora-mobile test

Files to touch:
- mobile/
- packages/core-front/
- frontend/src/@aurora/
- blueprint/fixture/
- backend/src/@app/fixture/
- backend/src/@api/fixture/
- backend/test/acceptance/fixture/
- backend/src/database/migrations/
- scripts/packager/
- scripts/theme/
- scripts/check-peer-singleton.ts
- packages/cli/src/templates/monorepo/
- CLAUDE.md
- package.json
- pnpm-workspace.yaml
- pnpm-lock.yaml
- .mcp.json
- .claude/skills/
- .github/workflows/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La aplicación mobile/ arranca en el navegador, en el emulador de Android y en el simulador de iOS
- [x] #2 El usuario entra con el navegador seguro del sistema y PKCE, y la sesión queda en almacenamiento seguro
- [x] #3 Cada usuario ve solo los procesos que le permiten sus permisos; con uno solo, entra directo a él
- [x] #4 El proceso de ejemplo sobre stateful-item se completa con cantidad, foto, confirmación y cambio de estado
- [x] #5 Al volver a una pantalla que Ionic conserva viva, los datos están actualizados
- [x] #6 Un proyecto cambia paleta y estilo por configuración, sin editar componentes; hay dos estilos de ejemplo
- [x] #7 La skill catalyst-mobile recoge las reglas comprobadas durante la implementación
- [x] #8 Procesos y reglas de negocio de fixture revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #9 Manual de fixture revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #10 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #11 mobile-mcp queda revisado (código, permisos, telemetría) y fuera del alcance por decisión del propietario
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
## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #868
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-16T06:52:59Z

---

Revisión de mobile-mcp 1.0.22: sin código malicioso ni avisos de seguridad conocidos. Telemetría activada por defecto (se apaga con MOBILEMCP_DISABLE_TELEMETRY=1 y DO_NOT_TRACK=1). Con npx solo se fija el paquete principal; las dependencias, incluido un binario nativo sin auditar, quedan en rangos. Expone móviles en la nube de pago y mobile_batch_commands, que se salta los permisos por herramienta. Decisión del propietario (2026-12-16): queda fuera; adb y simctl cubren lo necesario, también el GPS simulado. Retomarlo si los tests de iOS frenan el trabajo.

---

created: 2026-12-16T08:17:08Z

---

Evidencia de los criterios. #1-#4: proceso completo con backend real en navegador, Android e iOS (fila en BD con cantidad, foto y estado READY); proceso cerrado durante el login en Android, verificado. #5: la lista se relee al volver y conserva la posición (119 elementos). #6: appearance.palette y appearance.style; estilos soft y sharp; test:theme 918. #7: .claude/skills/catalyst-mobile/SKILL.md. #8: sin cambios; fixture no tiene processes.yaml ni reglas propias; br:check solo señala BR-TOOLS-MIGRATION-001, por ruta. #9: sin cambios; fixture no tiene manual. #10: pendiente, se hace tras fusionar desde el cambio archivado.

---

created: 2026-12-16T09:45:51Z

---

PR mergeado: tarea completada.

---

created: 2026-12-16T09:48:22Z

---

Cambio archivado en openspec/changes/archive/2026-12-16-add-mobile-application-base (PR #869). Reglas de negocio: sin cambios. Login comprobado por el propietario en el simulador de iOS contra el entorno de desarrollo. Abiertas al archivar: 1.4 y 5.6 (necesitan un entorno desplegado), 6.4 y 8.4 (capturas sin adjuntar). Documentación técnica (#10): pendiente.

---

created: 2026-12-16T09:53:12Z

---

Criterio #10: documentación técnica actualizada en aurorajs-ai/docs#47 (un concepto y dos guías, en inglés y español).

---

created: 2026-12-16T09:57:18Z

---

Done escrito a mano revertido a In Progress: la rama task/T-497 existe pero GitHub no reporta su PR como mergeada (estado: OPEN).

---

created: 2026-12-16T10:35:49Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
