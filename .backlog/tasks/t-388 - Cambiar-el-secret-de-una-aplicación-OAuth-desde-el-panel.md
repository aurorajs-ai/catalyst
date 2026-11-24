---
id: T-388
title: Cambiar el secret de una aplicación OAuth desde el panel
status: Done
assignee: []
created_date: '2026-11-11T11:08:00Z'
updated_date: '2026-11-11T12:34:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:headless
  - bc:o-auth
dependencies: []
references:
  - https://github.com/avvale/aurora-catalyst/pull/686
priority: medium
type: bug
ordinal: 260001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un administrador que pierde el secret de una aplicación CLIENT_SECRET_BASIC (por ejemplo, la integración de SAP) no puede poner uno nuevo desde el panel. El formulario muestra el campo solo en el modo «nueva» y, al guardar, siempre quita el secret del envío; parece que tampoco se puede crear una aplicación CLIENT_SECRET_BASIC desde el panel.

Evidencia: frontend/src/app/domains/admin/apps/o-auth/application/features/application-form.component.ts:121 (campo solo en `new`) y :231 (descarta `secret` en el submit). El backend ya acepta un secret nuevo en el update y conserva el guardado si no llega (backend/src/@app/o-auth/application/application/update/o-auth-update-application-by-id.handler.ts:37) y rechaza crear una aplicación confidencial sin secret (create/o-auth-create-application.handler.ts:29).

Hecho cuando: desde el panel se crea una aplicación CLIENT_SECRET_BASIC con su secret y se reemplaza el secret de una existente, sin mostrar nunca el guardado.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/
- packages/cli/test/codegen/frontend/
- blueprint/o-auth/application.module.yaml
- blueprint/o-auth/.locks/front/application.lock.json
- frontend/src/app/domains/admin/apps/o-auth/application/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Crear una aplicación CLIENT_SECRET_BASIC desde el panel envía el secret y la aplicación se guarda
- [x] #2 En el modo de edición, un administrador puede escribir un secret nuevo y el update lo envía
- [x] #3 En el modo de edición, si el campo del secret queda vacío, el update no envía secret y el backend conserva el guardado
- [x] #4 Ninguna pantalla muestra el secret guardado (la API lo devuelve vacío)
- [x] #5 /security-review pasado sobre el diff, sin hallazgos confirmados abiertos
- [x] #6 Procesos y reglas de negocio de `o-auth` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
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
Evidencia de los criterios (rama task/T-388, commits b4e76ab96 y b60e12bd5):
- #1: la aplicación 'aaa' (CLIENT_SECRET_BASIC) se creó desde la app del worktree el 2026-11-11 a las 12:41 con secret guardado (db:query sobre o_auth_application). El submit conserva un secret no vacío (application-form.component.ts:226-234).
- #2: el campo se muestra en los dos modos (application-form.component.ts:121-137) y el submit envía un secret no vacío; el backend lo hashea en el update (@ApplySchema). Verificado por lectura del juez y por los tests de la plantilla; la edición no se ejecutó en el navegador.
- #3: un secret vacío sale del payload en los dos modos (application-form.component.ts:229-231); el update conserva el guardado (o-auth-update-application-by-id.handler.ts:37-48, Obj.diffAtomic). Tests de la plantilla en encrypted-field-form.test.ts. La edición no se ejecutó en el navegador.
- #4: el fragmento OAuthApplicationFields no pide secret (application.graphql.ts) y PasswordTypeHandler.format devuelve undefined; el formulario arranca vacío (application-form.component.ts:205).
- #5: /security-review sin hallazgos que superen confianza 8.
- #6: /processes:check o-auth sin cambios; /business-rules:check o-auth sin cambios (BR-OAUTH-APPLICATION-003 casos 1-3 ya describen el comportamiento).
- Verificación: judgment-day aprobado (1 juez + re-juicio del delta); /code-review medium: 2 hallazgos verificados y corregidos (layout declarado en el YAML, comentario fusionado). pnpm cli:test: 5157 passing, lint 0 errores. tsc del frontend limpio.
- Fuera de alcance: retirar isMaster va en T-389.

PR: avvale/aurora-catalyst#688

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #688
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-11T12:34:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
