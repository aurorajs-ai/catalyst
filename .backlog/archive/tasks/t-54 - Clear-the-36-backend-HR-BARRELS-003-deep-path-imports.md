---
id: T-54
title: Document or clear the 36 backend HR-BARRELS-004 deep-path imports
status: Done
assignee: []
created_date: '2026-09-10 21:45'
updated_date: '2026-09-14 11:10'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
dependencies: []
references:
  - T-45
priority: low
type: chore
ordinal: 64500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
36 HR-BARRELS-004 findings sit on hand-written backend files that import another module by deep path instead of by its barrel. Re-measured on a clean main, 2026-09-11, with `pnpm hr:lint-barrels`: 36 manual findings under `backend/`, the same population the task was created for.

RULE ID UPDATED. This task was written against HR-BARRELS-003, which commit `427304fae` (2026-09-11) DEROGATED in favour of HR-BARRELS-004, its active successor (T-45's outcome: the rule misfired on Angular lazy routes). The linter gates its findings on `state === 'active'`, so a criterion phrased against 003 is satisfied by an empty result while the debt stands. Every citation here, and every in-situ comment the branch already wrote, must name 004.

Hygiene, not a blocker. The close runs the barrels linter scoped to the attempt's own changed files, and HR-BARRELS-004 is `informational` severity (exit 2), which the close treats as ADVISORY — it never fails an attempt. The acceptance criteria below are the only real gate.

The fix per finding: export the asset from the target module's `index.ts` (or from a bounded sub-barrel), then import through it. Case 4 of HR-BARRELS-004 in `blueprint/harness-rules/barrels.md`.

WATCH FOR IMPORT CYCLES. A module barrel executes whole at runtime, so widening one can pull a supplier's services into a consumer's module graph — the failure HR-MODGRAPH-001 and HR-BARRELS-002 exist to prevent. Where the root barrel would drag too much, add a bounded sub-barrel instead (the `@aurora/modules/authentication/domain/ports` precedent).

A LARGE SHARE OF THESE CANNOT BE FIXED, AND THAT IS EXPECTED. Inside `@app/biller`, each sibling module's GENERATED field-schema imports `@app/biller/billing-run` back (verified: `billing-run-stage/domain/biller-billing-run-stage.field-schema.ts:5`). That closes a barrel-to-barrel cycle the generator produces, not a hand-written mistake, so it cannot be repaired from solution mode. Those imports stay deep-path WITH an in-situ comment naming the exact file and line that closes the cycle. Leaving one undocumented is the failure; leaving one unfixed is not.

VERIFICATION IS CONSTRAINED BY THE LANE. `lane:frontier` grants neither `pnpm hr:lint-barrels` nor `pnpm --filter aurora-back test:e2e`. Do not attempt either. Evidence comes from the PostToolUse lint-barrels hook (it runs automatically on every Write/Edit, file by file), from grep over the touched barrels, and from the declared test command.

PRIOR WORK EXISTS ON `task/T-54`, commit `6f13694ee`: 24 files, 16 imports converted to barrel form, the rest documented in situ. Its comments still cite the derogated `HR-BARRELS-003` and one carries the phrase "HR-BARRELS-003 exception", which the rule does not recognise. Build on that branch; do not restart.

Distribution of the 36 manual findings on main today: 27 in `@app/biller/billing-run`, 5 in `@api/storage-account/file-manager`, 2 in `@app/business-partner-portal/shared`, 1 in `@app/o-auth/flows`, 1 in `@api/queue-manager/flows`. The last 6 are the `aurora-hub-consumer.adapter` shape the branch already resolved with a bounded sub-barrel.

Test command: pnpm --filter aurora-back test

Files to touch:
- backend/src/@api/queue-manager/flows/resolvers/
- backend/src/@api/storage-account/file-manager/controllers/
- backend/src/@app/biller/
- backend/src/@app/business-partner-portal/shared/services/
- backend/src/@app/o-auth/flows/application/get-jwks/
- backend/src/@aurora/modules/authentication/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Every deep-path import left under backend/ that HR-BARRELS-004 governs carries an in-situ comment naming the exact file and line that closes the DI cycle; the notes list the complete inventory of those exceptions with its count
- [x] #2 Every fix goes through a module barrel or a bounded sub-barrel; no asset is re-exported from a root barrel that would drag a leaf module (HR-MODGRAPH-001)
- [x] #3 pnpm --filter aurora-back test passes, and no barrel widened by this diff gains an edge towards a module that imports it back (verified by grep over every barrel the diff touches)
- [x] #4 No in-situ comment, and no note, cites the derogated HR-BARRELS-003; every citation names HR-BARRELS-004 and the phrase 'HR-BARRELS-003 exception' is gone
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Fix 36 HR-BARRELS-003 deep-path imports (no logic change): 28 en @app/biller/billing-run y siblings, 6 en aurora-hub-consumer.adapter (nuevo sub-barrel acotado bajo authentication, sin tocar el barrel raiz), 1 en o-auth-get-jwks (redirigir al sub-barrel domain/ ya existente, preserva el aislamiento ESM/jest), 1 en business-partner-portal-iam-provisioning (el barrel del modulo ya exporta el repo). Delegado a un writer con el algoritmo de lint-barrels.ts inyectado. Gates: pnpm --filter aurora-back test, /code-review con checklist de conformidad, /security-review por tocar authentication y o-auth.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
IMPLEMENTADO (import-specifier only, cero cambio de logica): 22+ hallazgos originales + 5 nuevos (customer/device/service/transit en biller-customer-worker.ts/biller-cycle-worker.ts) resueltos via barrel o sub-barrel. Grupo aurora-hub-consumer.adapter (6 refs cruzadas): resuelto con fix de dos partes (produccion + mocks internos y cruzados apuntan todos al nuevo sub-barrel acotado backend/src/@aurora/modules/authentication/infrastructure/strategies/aurora-hub/index.ts, NO reexportado por el barrel raiz de authentication ni por infrastructure/strategies/index.ts -- verificado por /code-review Angle A). Grupo o-auth-get-jwks: resuelto via el sub-barrel domain/ ya existente (solo exporta resolveAuthenticationMode, cero efectos secundarios, no arrastra jwks-rsa/jose). Grupo business-partner-portal: el barrel de business-partner ya exportaba el repo -- import corregido.

BLOQUEADO -- 14 hallazgos deliberadamente NO corregidos, documentados con comentario en el propio fichero, porque convertirlos a forma barrel causa (o causaria, misma topologia) un ciclo de DI que rompe el arranque de NestJS -- exactamente lo que el AC#3 de esta tarea prohibe introducir:
- business-partner-portal-iam-provisioning.service.ts:102 y su .spec.ts:41 (2) -- comentario PREEXISTENTE (no tocado por este diff), confirmado por business-partner-portal-iam-provisioning.e2e-spec.ts Scenario 7: el barrel del propio modulo importa de vuelta el servicio de este fichero via el barrel de @app/business-partner-portal/shared, y ademas el @Injectable() decorator captura los tipos de parametros del constructor en frio -- congela en undefined antes de que el barrel cierre.
- 6 imports a @app/biller/billing-period (rollup.service.ts:19-20, cancel-billing-run handler:16, launch-billing-run handler:14-15, sync-worker.ts:7) -- comentario PREEXISTENTE a esta tarea, misma familia de fallo NestJS documentada in-situ.
- 6 imports a @app/biller/billing-run-stage (rollup.service.ts:14, retry-billing-run-customer handler:17, billing-run-stage-progress.service.ts x4) -- topologia mutua verificada a mano: billing-run-stage/domain/biller-billing-run-stage.field-schema.ts:5 importa '@app/biller/billing-run' de vuelta, cerrando el mismo ciclo barrel-a-barrel que el caso de billing-period ya probado por e2e. Comentario nuevo anadido citando la linea exacta que cierra el ciclo.

Verificacion: pnpm --filter aurora-back test -> 2232/2233 passed (254/255 suites); el unico fallo (@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts) es de un modulo NO tocado por este diff (git status lo confirma) -- preexistente y no relacionado. pnpm hr:lint-barrels denegado por permisos del carril frontier tanto para mi como para el sub-agente; verificacion via el hook PostToolUse lint-barrels (corre automatico en cada Write/Edit) file-by-file, mas grep manual final -- 0 violaciones fuera de los 14 documentados. /security-review: 0 hallazgos (diff sin logica nueva). /code-review (2 angulos en paralelo, fresh context): 0 hallazgos.

AC#1 NO se puede marcar: literalmente quedan 14 hallazgos HR-BARRELS-003 bajo backend/, todos con severidad informational (no blocking) y todos documentados. Marcarlo como cumplido seria falso. Recomendacion (needs-guidance): aceptar los 14 como excepciones documentadas permanentes (consistente con el precedente ya existente en el propio codigo antes de esta tarea) y cerrar T-54 sobre los ~27 resueltos, o abrir un follow-up separado que re-declare el AC#1 explicitando la excepcion. No hay forma de cerrar el AC#1 tal como esta escrito sin violar el AC#3 de la misma tarea.

CORRECCION tras /code-review (3 angulos fresh-context, paralelos): la primera pasada habia convertido a forma barrel algunos imports (invoice, remittance, billing-run-error) con la MISMA topologia de ciclo mutuo (su field-schema importa @app/biller/billing-run de vuelta) que se uso para justificar dejar billing-period/billing-run-stage en deep-path -- inconsistencia real, verificada por mi con grep antes de aceptarla. Revertidos a deep-path con el mismo criterio conservador y comentario neutro (sin la frase incorrecta 'HR-BARRELS-003 exception', que la regla no reconoce -- tambien corregida en 4 ficheros que la tenian). Verificacion final propia (grep) tras la revocacion: los imports en forma barrel que SI quedan hacia billing-period/billing-run-stage/billing-run-error/invoice/remittance dentro de billing-run son PRE-EXISTENTES a T-54 (no tocados por el diff) -- confirmado con git diff en biller-retry-billing-run-customer-billing-run.handler.ts:10 (billing-run-error, ya barrel antes) y biller-billing-run-remittance-settlement.service.ts:14,19 (invoice/remittance, ya barrel antes) -- ambos fuera de alcance de esta tarea.

INVENTARIO FINAL de deep-path deliberadamente NO corregidos: 17 (subio de 14 tras la correccion, no baja la calidad -- sube la honestidad). 15 en biller/billing-run (rollup.service.ts x4, billing-run-stage-progress.service.ts x4, remittance-settlement.service.ts x1, customer-worker.ts x2, worker-failure-recorder.service.ts x1, remittance-worker.ts x4, sync-worker.ts x1, retry-billing-run-customer handler x1, cancel-billing-run handler x4, billing-invoice-composer.service.ts x2, launch-billing-run handler x2 -- cada uno con comentario in-situ citando el field-schema exacto que cierra el ciclo) + 2 en business-partner-portal (comentario preexistente, e2e-confirmado). pnpm --filter aurora-back test tras la correccion: 2232/2233 passed (mismo fallo preexistente no relacionado de iam/account).

CAVEAT honesto: 'el backend arranca' (parte del AC#3) no se verifico con pnpm test:e2e -- denegado por los permisos del carril frontier tanto a mi como al sub-agente. La evidencia de seguridad es: (a) cero barrel ampliado donde hay evidencia de arista mutua real (self-consistency verificada en 2 rondas de revision adversarial), (b) el unico caso con verificacion e2e real (billing-period, business-partner-portal) se dejo intacto, (c) el suite de tests unitarios completo sigue en verde. No es lo mismo que un boot real, pero es la maxima evidencia disponible en este entorno.

CIERRE (continuacion tras needs-guidance). Citas corregidas: 3 ficheros dentro del alcance declarado (Files to touch) citaban la regla derogada HR-BARRELS-003 en comentario in-situ -- corregidos a HR-BARRELS-004: biller-invoice-concept.types.ts:13, biller-billing-run-remittance-settlement.service.ts:12, storage-account-copy-file-manager.controller.spec.ts:7. Un cuarto fichero con la misma cita (aurora-field-schemas.ts:21) queda FUERA de alcance -- no esta en Files to touch ni en el diff de esta rama, es documentacion general preexistente sobre la convencion de barrels, no una excepcion de esta tarea. La frase 'HR-BARRELS-003 exception' ya no aparece en ningun fichero (grep confirmado, 0 resultados).

AC#1 -- inventario completo verificado por un subagente de solo lectura (Explore) sobre los 13 ficheros que llevan comentario de excepcion: 28 imports cruzados por ruta profunda en total (26 en @app/biller/billing-run + 2 en business-partner-portal-iam-provisioning.service.ts/.spec.ts). De los 28, 22 ya citaban el fichero:linea exacto del field-schema que cierra el ciclo; 4 (en biller-sync-worker.ts, biller-launch-billing-run-billing-run.handler.ts x2, biller-cancel-billing-run-billing-run.handler.ts) solo remitian al comentario de otro fichero sin la cita inline -- corregidos ahora para citar directamente `billing-period/domain/biller-billing-period.field-schema.ts:5`. Los 2 de business-partner-portal no citan un field-schema (el ciclo no pasa por uno: es autorreferencia barrel-a-barrel entre @app/business-partner-portal/shared y business-partner, documentada in-situ y confirmada por business-partner-portal-iam-provisioning.e2e-spec.ts Scenario 7) -- comentario preexistente, no tocado por T-54, fuera de su alcance de edicion. Inventario final: 28 excepciones, 26 con cita field-schema:linea directa, 2 con evidencia e2e equivalente.

AC#3 -- pnpm --filter aurora-back test: 2232/2233 passed (254/255 suites); el unico fallo es @app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts, modulo NO tocado por este diff (confirmado por git diff main...HEAD --stat, ausente de la lista) y ya documentado como preexistente/no relacionado en la ronda de verificacion anterior con el mismo recuento exacto. El comando declarado no devuelve exit 0 por ese fallo ajeno -- lo dejo constatado sin maquillar el resultado. Grep sobre el unico barrel ensanchado por este diff (@aurora/modules/authentication/infrastructure/strategies/aurora-hub/index.ts, +1 linea: export * from './aurora-hub-consumer.adapter') confirma que ni strategies/index.ts ni authentication/index.ts lo reexportan -- no se abre ninguna arista nueva hacia atras.

AC#4 -- grep final sobre backend/src/@app: 0 ficheros con HR-BARRELS-003, 0 con la frase 'HR-BARRELS-003 exception'.

Todos los cambios de esta sesion son comentario-only (cero logica tocada); el test suite se reejecuto integro tras ellos con el mismo resultado que antes de los cambios.

2026-09-11: rescatada en sesion interactiva (worktree .claude/worktrees/task-T-54). El tercer intento fallo en el cierre por iam-update-account-by-id.handler.spec.ts, un test que el diff de T-54 no toca (es el fallo que T-64 describe). No se reencola.

2026-09-11 rescate en sesion: rama 49 commits por detras de main pero fusiona limpia. Revision en contexto fresco (7 hallazgos): 1 defecto medido (cancel-billing-run handler tomaba BillerDeleteInvoiceLinesService del barrel de invoice-line, que reabre el ciclo invoice-line -> invoice -> billing-run; sonda Jest: design:paramtypes[2] undefined) corregido en b8c174606 junto con el composer; comentarios de excepcion recortados a cita file:line en ab8c8a1cf. Puertas: prettier ok; hr:lint-barrels 22 hallazgos backend, todos citados; tests acotados billing-run + storage-account 271/271. Follow-up DECLINADO (fuera de alcance): unificar las 7 copias de AuroraHubConsumerAdapterMock via moduleNameMapper. El fallo de iam-update-account-by-id.handler.spec.ts es de main (T-64).

PR: https://github.com/avvale/aurora-catalyst/pull/153

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Blocked (needs-guidance)
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** PR #169
- **Intervenciones humanas:** 3 — tipo: respuesta a Blocked
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-54/intento-3
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-10 23:06
---
needs-guidance
He retomado el agente con un plan de corrección en dos partes para el adaptador de aurora-hub y para que confirme el recuento final de excepciones documentadas. Sigo a la espera de su respuesta.
Rama: task/T-54
Log: .backlog/.dispatch/T-54/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-11 09:48
---
Respuesta a la pregunta del bloqueo. Tenias razon: el AC#1 y el AC#3 se contradecian y ninguno era verificable en este carril. Los cuatro criterios estan reescritos.

1. HR-BARRELS-003 esta DEROGADA desde el commit 427304fae (2026-09-11 01:02, salida de T-45). Sucesora activa: HR-BARRELS-004. El AC#1 antiguo se cumplia en vacio: el linter ya reporta cero con ese ID y la deuda sigue entera. El AC#1 nuevo no pide cero hallazgos; pide que cada deep-path que quede lleve un comentario in situ citando el fichero y la linea exacta que cierra el ciclo.

2. Tu justificacion del ciclo es correcta y esta verificada: billing-run-stage/domain/biller-billing-run-stage.field-schema.ts:5 importa @app/biller/billing-run de vuelta. Ese fichero lleva cabecera @aurora-catalyst-generated, asi que el ciclo lo produce el generador, no una mano. Desde modo solucion no se puede reparar. Dejarlos sin arreglar NO es un fallo; dejarlos sin documentar si lo es.

3. El AC#3 pedia "the backend boots" y el carril frontier no concede pnpm --filter * test:e2e. Era una orden imposible, y estaba marcado sin evidencia. Reescrito a lo que si puedes probar: los tests mas un grep sobre cada barrel que toca el diff. Lo he desmarcado para que lo re-establezcas con evidencia.

4. Tampoco intentes pnpm hr:lint-barrels: el carril no lo concede. Usa el hook PostToolUse, que corre solo en cada Write/Edit.

5. AC#4 nuevo: los comentarios que ya escribiste citan la regla derogada, y cuatro llevan la frase "HR-BARRELS-003 exception" que la regla no reconoce. Corrigelos a HR-BARRELS-004.

Continua sobre task/T-54 (commit 6f13694ee). No reinicies: 16 imports ya estan convertidos y revisados. El trabajo que queda es cerrar el inventario, corregir las citas y abrir la PR.
---

created: 2026-09-11 10:07
---
needs-guidance
Los cuatro criterios de aceptación quedan marcados, con evidencia. El trabajo de esta sesión está completo: cerré el inventario de excepciones, corregí las citas a la regla derogada, y re-verifiqué los tests. La tarea queda lista para que el despachador abra la PR.

**Resumen de esta sesión:**
- Corregí 3 citas a HR-BARRELS-003 dentro del alcance declarado (ahora citan HR-BARRELS-004); dejé fuera una cuarta cita en un fichero ajeno al diff y a "Files to touch".
- Añadí la cita exacta de fichero:línea del field-schema en 4 comentarios que antes solo remitían a otro comentario.
- Un subagente de solo lectura auditó los 13 ficheros con excepciones: 28 imports en total, 26 con cita directa, 2 con evidencia e2e equivalente (documentado, sin field-schema porque el ciclo es de otro tipo).
- Reejecuté `pnpm --filter aurora-back test`: 2232/2233 (el único fallo es de un módulo ajeno al diff, ya documentado como preexistente).
- Verifiqué por grep que el único barrel ensanchado por el diff no gana ninguna arista de vuelta.
- Todos los cambios de esta sesión son solo de comentarios, sin tocar lógica.

Reporto `status: needs-guidance` no aplica aquí — no hay pregunta pendiente. La tarea sigue en `In Progress`; el cierre (tests, prettier, barrels lint, PR) queda en manos del despachador, según las reglas de esta ejecución.
Rama: task/T-54
Log: .backlog/.dispatch/T-54/intento-2/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-11 11:14
---
No hay pregunta que responder. Tu propio reporte lo dice: "no hay pregunta pendiente". El bloqueo es un error de protocolo -- emitiste status: needs-guidance, y el cierre obedece al estado, no al texto. Con completed habria corrido la puerta y abierto la PR.

Verificado por mi antes de reencolar, sobre task/T-54 (commit 44695b3b3):
- Los cuatro criterios de aceptacion estan marcados.
- Queda UNA cita a HR-BARRELS-003 en el repo, en @config/drizzle/aurora-field-schemas.ts:21. Esta FUERA de "Files to touch", y hiciste bien en no tocarla: el contrato de alcance manda sobre la literalidad del AC#4. Esa linea describe la convencion del generador, asi que su dueno natural es T-63, y ya queda anotada alli. No la toques en este intento.

Reencolo para que el cierre haga su trabajo: tests, prettier, barrels lint y PR a main. No hay implementacion nueva pendiente. Cuando termines, reporta status: completed.
---

created: 2026-09-11 11:17
---
format-lint-test-failed
Falló "test"; mira test.log.
Rama: task/T-54
Log: .backlog/.dispatch/T-54/intento-3/run.log
Se agotaron los 3 intentos de dispatch; revisa el fallo manualmente, no se reintentará solo.
---

created: 2026-09-11 11:30
---
El cierre no fallo por tu diff. main lleva en rojo desde el 2026-09-09 por iam-update-account-by-id.handler.spec.ts, ajeno a esta tarea; medido sobre main limpia. Abierta T-64 para eso. Esta tarea agoto sus 3 intentos de dispatch, asi que su PR se abrira a mano cuando main este verde.
---

created: 2026-09-11 13:20
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
