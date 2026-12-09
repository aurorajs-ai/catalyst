---
id: T-82
title: >-
  Recalcular dTenants al emitir token y activar el aislamiento por tenant en
  partner-contact
status: Done
assignee: []
created_date: '2026-09-14 10:16'
updated_date: '2026-09-15 23:34'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:iam'
milestone: m-2
dependencies:
  - T-65
references:
  - openspec/changes/add-tenant-scope-decorators/design.md
priority: high
type: feature
ordinal: 31500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: dTenants es la frontera de autorización de @TenantConstraint/@TenantPolicy, pero solo se escribe al crear o actualizar la cuenta. Cada business-partner crea un tenant hijo que no entra en el dTenants de ninguna cuenta, así que activar hasTenant deja a los administradores sin acceso.
Evidencia: pnpm db:query en T-65: 0 de 3 cuentas con businessPartnerPortal.partnerContact.create tenían el tenant de alguno de los 2 partners. El recálculo al emitir token existe solo para dPermissions (backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts, opción refreshPermissions). hasAddChildTenants es un flag transitorio del payload y no se persiste. T-65 revirtió la activación; su test de aislamiento pasó 14/14 activado en task/T-65, commit b2c6bc081.
Hecho cuando: dTenants se recalcula al emitir token igual que dPermissions, hasAddChildTenants se persiste, y partner-contact corre con hasTenant: true con su test de aislamiento en verde.

Test command: pnpm --filter aurora-back test

Files to touch:
- blueprint/iam/account.aurora.yaml
- backend/src/@app/iam/account/
- backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts
- backend/src/@app/o-auth/flows/application/create-token/
- blueprint/business-partner-portal/partner-contact.aurora.yaml
- backend/src/@app/business-partner-portal/shared/services/
- backend/test/acceptance/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 hasAddChildTenants se persiste en IamAccount (YAML y migración) y create y update lo guardan
- [x] #2 La emisión de token (password, refresh y authorization-code) recalcula dTenants desde los tenants directos de la cuenta más sus descendientes actuales si hasAddChildTenants; persiste solo si cambia y es tolerante a fallos, igual que dPermissions
- [x] #3 Un test demuestra que una cuenta con hasAddChildTenants ve un tenant hijo creado después de su último guardado tras emitir un token nuevo, y que una cuenta sin el flag no lo ve
- [x] #4 partner-contact vuelve a hasTenant: true y el test de aislamiento recuperado de task/T-65 (commit b2c6bc081) pasa, incluidos los casos de businessPartnerId ajeno en create y update
- [x] #5 Se reincorpora la guarda de provisión que compara el tenant del partner con dTenants, y un test demuestra que un administrador crea un contacto en un partner creado después de su login previo tras renovar el token
- [x] #6 Un update de partner-contact rechaza cambiar businessPartnerId a un partner fuera del alcance del llamante (hoy re-cuelga el contacto bajo otro tenant y el borrado de ese partner desaprovisiona la cuenta ajena)
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Vía SDD (path:sdd). El cambio referenciado (add-tenant-scope-decorators) está ARCHIVADO el 2026-09-14, así que no hay tasks.md que aplicar: T-82 abre una propuesta OpenSpec nueva que ejecuta el seguimiento que su D11 dejó escrito.

Fases previstas:
1. Investigación de base: forma del adaptador iam-account-loader (opción refreshPermissions), rutas de emisión de token por grant type, estado de dTenants/hasAddChildTenants en YAML y Drizzle, y recuperación del test de aislamiento y de la guarda de provisión del commit b2c6bc081.
2. /opsx:propose — cambio nuevo con proposal, design, delta spec y tasks.
3. /opsx:apply en modo Automático, con TDD activo (tier:complex).
   3.1 Persistir hasAddChildTenants en blueprint/iam/account.aurora.yaml + migración Drizzle; create y update lo guardan (AC1).
   3.2 Recalcular dTenants al emitir token, junto a dPermissions: tenants directos + descendientes si hasAddChildTenants; persistir solo si cambia; tolerante a fallos (AC2) + test (AC3).
   3.3 Regenerar iam/account y partner-contact con el CLI ya compilado en este slot; reconciliar los .origin siguiendo D10, incluido re-apuntar las #region customizations de los tres handlers al parámetro posicional account (handlerMeta.currentAccount deja de poblarse).
   3.4 Volver partner-contact a hasTenant: true y restaurar partner-contact-tenant-scoping.e2e-spec.ts desde b2c6bc081 (AC4).
   3.5 Reincorporar assertPartnerTenantInCallerScope + test de partner creado tras el login previo (AC5).
   3.6 Rechazar el cambio de businessPartnerId a un partner fuera del alcance en update (AC6).
4. Puertas: /security-review (el diff toca iam/, o-auth/ y la frontera de autorización) y judgment-day (tier:complex), ambas en contexto fresco.

Reglas de harness aplicables: HR-CODEGEN-001 (reconciliar .origin, nunca módulo paralelo), HR-PERSISTENCE-001 (Obj.diffAtomic en el update), HR-BRIDGES-001/002 (el loader vive en @bridges), HR-BARRELS-004.
Reglas de negocio en juego: BR-BPP-003 (ciclo de vida de la cuenta; el tenantId se fuerza desde el partner padre — origen del defecto del AC6) y BR-BPP-004 (unicidad del principal).
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Investigación de base, medida y no supuesta.

Punto único de enganche. Los tres grant types PASSWORD, REFRESH_TOKEN y AUTHORIZATION_CODE llaman al mismo puerto con la misma opción refreshPermissions true. Call sites: o-auth-create-token-password.service.ts:61, o-auth-create-token-refresh.service.ts:90 y o-auth-create-token-authorization-code.service.ts:108. No existe grant CLIENT_CREDENTIALS en este repo. Por tanto el recálculo de dTenants dentro de IamAccountLoaderAdapter.loadById alcanza los tres sin tocar los servicios ni el composite handler.

Patrón a replicar en iam-account-loader.adapter.ts: detección de cambio con Obj.diff, que es detección y no payload de update, así que HR-PERSISTENCE-001 no aplica; escritura solo si cambia; fail-soft por defecto y fail-closed en la variante strict. mapToAuthenticatedAccount lee hoy dTenants del snapshot almacenado, sin recálculo alguno.

Confirmado con evidencia: hasAddChildTenants no existe en blueprint/iam/account.aurora.yaml ni como columna en iam-drizzle-account.schema.ts. Vive solo como campo transitorio del DTO y del input GraphQL, leído una vez en los handlers de create y update y descartado.

La expansión de descendientes está duplicada literalmente en iam-create-account.handler.ts:133-150 y en iam-update-account-by-id.handler.ts:160-180. El recorrido real es Obj.getNestedObjectsFromParentId, en packages/core-back/src/domain/shared/obj.ts:276. No existe servicio dedicado.

Recuperables del historial: el commit de reversión es beffb8686. La guarda assertPartnerTenantInCallerScope vive en b2c6bc081, en business-partner-portal-iam-provisioning.service.ts líneas 623-645. El e2e de aislamiento vive en b2c6bc081, en partner-contact-tenant-scoping.e2e-spec.ts, 651 líneas y 4 grupos describe. Ninguno de los dos está hoy en el árbol.

Desviación detectada en el comando de test declarado. backend/package.json fija rootDir src y limita roots a src y scripts, así que pnpm --filter aurora-back test no descubre backend/test/acceptance. Los criterios 3, 4, 5 y 6 describen comportamiento que solo prueba un e2e, porque TenantConstraint y TenantPolicy son decoradores de método sobre el resolver generado y exigen arrancar el AppModule real. El comando declarado es contrato y no se toca. Resolución adoptada: llevar la mayor prueba posible a specs unitarios bajo backend/src, que sí corren con el comando declarado, y restaurar además el e2e, ejecutándolo aparte con test:e2e como evidencia adicional.

Fase SDD de planificación cerrada. Cambio nuevo: openspec/changes/refresh-dtenants-on-token-issuance. Los 4 artefactos validan en modo estricto.

Capacidades. Nueva: iam-account-tenant-denormalization, que fija el contrato del cache denormalizado dTenants. Modificadas: account-loader-permission-refresh, business-partner-portal-iam-provisioning y tenant-scope-decorators, esta última para retirar la salvedad de que ningún agregado corre hasTenant true.

Decisiones de diseño que condicionan la ejecución.
D1. El recálculo vive en IamAccountLoaderAdapter.loadById, no en los tres servicios de grant, porque los tres pasan por ese único punto.
D2. Opción nueva refreshTenants en vez de ampliar refreshPermissions. Los costes difieren: el refresco de permisos consulta los roles de la cuenta, el de tenants lee la tabla de tenants entera. Y la severidad strict es una decisión por denominalización, no compartida.
D3. Se incluye también el flujo de impersonation, que emite token por el mismo puerto. El criterio 2 enumera tres grants; el Hecho cuando de la tarea dice emisión de token, y dejar fuera la cuarta puerta sería aplicar un control de seguridad a tres de cuatro. Queda marcado como extensión deliberada y revertible.
D4. La derivación se extrae a backend/src/@app/iam/shared/functions/, junto a su gemela iam-create-permissions-from-roles.function.ts, que el loader ya importa. No es artefacto arquitectónico nuevo: es un fichero en un directorio existente siguiendo el patrón del fichero de al lado.
D8. Regeneran DOS módulos, no uno. iam/account regenera porque cambia su YAML, y es radio de impacto nunca medido: su create handler lleva una guarda de escalada de privilegios. Un conjunto de .origin distinto al esperado es condición de parada, no un detalle de reconciliación.

Corrección aplicada al plan: las tareas que decían commitear antes de regenerar se han reescrito. El despachador es dueño de git, así que el punto de recuperación se establece de otro modo: entrar a la primera regeneración con solo el YAML modificado, y copiar a un scratch del slot el trabajo a mano antes de la segunda.

Fase 1, guardas y línea base. Medido en el slot.

Rama task/T-82, árbol limpio. Línea base con el comando declarado: 256 suites, 2275 tests, todos verdes, 34.9 s, exit 0. Ningún fallo previo. db:check no reporta drift. El generador responde: catalyst-cli 1.1.1 con el comando generate disponible, y packages/cli/dist está construido en este slot.

HALLAZGO QUE CONDICIONA EL CRITERIO 4. El carril deniega pnpm --filter aurora-back test:e2e, con y sin filtro de fichero. No es falta de base de datos: el generador y db:check sí se conceden. Es el conjunto de permisos del carril frontier, que concede el comando declarado de la tarea y no el runner de aceptación.

Consecuencia. El criterio 4 pide que el test de aislamiento recuperado de b2c6bc081 PASE, y ningún runner de este slot puede ejecutarlo. La suite se restaura igualmente, porque el siguiente intento o una persona sí pueden correrla. Pero para que el criterio tenga alguna evidencia, las garantías que esa suite demuestra tienen que ser demostrables además con el comando declarado.

Vía adoptada. TenantConstraint y TenantPolicy son decoradores de método: envuelven descriptor.value, así que se disparan en una llamada directa al método igual que a través de HTTP. Es la misma propiedad que catalyst-backend-testing documenta para ApplySchema, Format y EmitEvent. Se añade por tanto un spec de aislamiento a nivel unitario bajo backend/src, que el comando declarado sí descubre, invocando directamente los métodos del resolver generado y cubriendo las cuatro garantías: lectura sin filtro propio queda acotada, escritura a tenant ajeno rechazada, constraint del llamante que estrecha y nunca cancela incluida la disyunción or, y dTenants vacío que no casa con nada. No sustituye al e2e sobre transportes reales y el informe final lo dirá así.

Fase 2, incidente de regeneración resuelto sin escalar.

Medido. Añadir UNA propiedad escalar al YAML de iam/account y regenerar produce 24 ficheros .origin, más 3 reescritos en silencio sin .origin: iam-account.dto.ts, iam-update-accounts.dto.ts e iam.seed.ts. Solo un puñado de hunks pertenecen al cambio. El resto es deriva acumulada, y parte de ella es destructiva: las propuestas de los seis ficheros de create y update-by-id borran la guarda de escalada de privilegios, la validación de unicidad, el chequeo de inmutabilidad de tipo y el parámetro currentAccount. Otros nueve ficheros de additionalApis se reescriben a la firma genérica queryStatement y constraint. El schema Drizzle cuela un rowId generatedByDefaultAsIdentity. iam.seed.ts gana 12 permisos de los pivotes roleAccount y tenantAccount.

Diagnóstico. No es deriva nueva de plantilla. iam/account es hasTenant false, así que el generador nunca emite el parámetro CurrentAccount para ese módulo. El CurrentAccount que hoy lleva su cadena de create y update es el workaround MANUALLY MAINTAINED que el diseño archivado ya documenta en su D10. El .origin que lo quita es el generador acertando sobre su propia salida. No hay decisión arquitectónica que consultar, así que el orquestador resuelve y no escala.

Resolución. Regla de rechazo por defecto en vez de 24 juicios sueltos: restaurar a HEAD todo lo que tocó el regen y aplicar a mano solo la propiedad nueva. Un worker despachado no puede hacer git checkout, así que la restauración se hace leyendo con git show HEAD y reescribiendo con Write. Se rechaza también el hunk del repositorio que añade throw error tras console.error: la skill de catalyst-cli lo cita como mejora genuina, pero cambia la propagación de errores del repositorio de cuentas dentro de un cambio sobre alcance por tenant, y eso pide su propio cambio con sus propios tests.

Criterio de aceptación de la reconciliación, mecánico y verificable: toda línea añadida o quitada del diff de iam/account debe mencionar hasAddChildTenants o has_add_child_tenants, con el lock del módulo y la migración generada como únicas excepciones. Cualquier hunk que no la mencione es deriva que sobrevivió.

## Registro de ejecución

- **Modo:** supervisada — el intento headless agotó el límite de sesión en la fase 2 de 4, y se eligió supervisión en vez de partir la tarea por criterios
- **Resultado del intento 1:** Blocked (límite de sesión en mitad de la reconciliación de los `.origin`; ningún criterio marcado)
- **Rondas de corrección:** 6 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 9 — tipo: otra (decisiones de alcance en cada puerta, incluido el rescate de la rama)
- **Fallos de entorno:** cuota
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-82/intento-1 y PR #223
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-14 22:30
---
ac-check-failed
Quedan criterios sin marcar con evidencia:
- AC #1: hasAddChildTenants se persiste en IamAccount (YAML y migración) y create y update lo guardan
- AC #2: La emisión de token (password, refresh y authorization-code) recalcula dTenants desde los tenants directos de la cuenta más sus descendientes actuales si hasAddChildTenants; persiste solo si cambia y es tolerante a fallos, igual que dPermissions
- AC #3: Un test demuestra que una cuenta con hasAddChildTenants ve un tenant hijo creado después de su último guardado tras emitir un token nuevo, y que una cuenta sin el flag no lo ve
- AC #4: partner-contact vuelve a hasTenant: true y el test de aislamiento recuperado de task/T-65 (commit b2c6bc081) pasa, incluidos los casos de businessPartnerId ajeno en create y update
- AC #5: Se reincorpora la guarda de provisión que compara el tenant del partner con dTenants, y un test demuestra que un administrador crea un contacto en un partner creado después de su login previo tras renovar el token
- AC #6: Un update de partner-contact rechaza cambiar businessPartnerId a un partner fuera del alcance del llamante (hoy re-cuelga el contacto bajo otro tenant y el borrado de ese partner desaprovisiona la cuenta ajena)
Rama: task/T-82
Log: .backlog/.dispatch/T-82/intento-1/run.log
Rutas de la lista blanda tocadas por el intento (requieren lectura humana): packages/cli/dist/ai/adapters/base.adapter.d.ts, packages/cli/dist/ai/adapters/base.adapter.js, packages/cli/dist/ai/adapters/claude.adapter.d.ts, packages/cli/dist/ai/adapters/claude.adapter.js, packages/cli/dist/ai/adapters/codex.adapter.d.ts, packages/cli/dist/ai/adapters/codex.adapter.js, packages/cli/dist/ai/adapters/copilot.adapter.d.ts, packages/cli/dist/ai/adapters/copilot.adapter.js, packages/cli/dist/ai/adapters/gemini.adapter.d.ts, packages/cli/dist/ai/adapters/gemini.adapter.js, packages/cli/dist/ai/adapters/inquirer-prompt.adapter.d.ts, packages/cli/dist/ai/adapters/inquirer-prompt.adapter.js, packages/cli/dist/ai/adapters/opencode.adapter.d.ts, packages/cli/dist/ai/adapters/opencode.adapter.js, packages/cli/dist/ai/domain/composer.d.ts, packages/cli/dist/ai/domain/composer.js, packages/cli/dist/ai/domain/reader.d.ts, packages/cli/dist/ai/domain/reader.js, packages/cli/dist/ai/domain/skills-indexer.d.ts, packages/cli/dist/ai/domain/skills-indexer.js, packages/cli/dist/ai/domain/skills-scanner.d.ts, packages/cli/dist/ai/domain/skills-scanner.js, packages/cli/dist/ai/domain/templates.d.ts, packages/cli/dist/ai/domain/templates.js, packages/cli/dist/ai/domain/types.d.ts, packages/cli/dist/ai/domain/types.js, packages/cli/dist/ai/factories/provider.factory.d.ts, packages/cli/dist/ai/factories/provider.factory.js, packages/cli/dist/ai/ports/generator.port.d.ts, packages/cli/dist/ai/ports/generator.port.js, packages/cli/dist/ai/ports/prompt.port.d.ts, packages/cli/dist/ai/ports/prompt.port.js, packages/cli/dist/ai/services/ai-setup.service.d.ts, packages/cli/dist/ai/services/ai-setup.service.js, packages/cli/dist/commands/add/index.d.ts, packages/cli/dist/commands/add/index.js, packages/cli/dist/commands/ai/setup.d.ts, packages/cli/dist/commands/ai/setup.js, packages/cli/dist/commands/deploy/index.d.ts, packages/cli/dist/commands/deploy/index.js (y 3172 más)
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

author: orquestador
created: 2026-09-15 06:57
---
Rama limpiada a mano. Commit `63163ab98` sobre `task/T-82`, ya en el remoto.

Por que. El intento 1 agoto el limite de sesion en mitad de la reconciliacion de los `.origin`, y el despachador auto-guardo el arbol sucio en `64241816e`. Ese commit no contenia implementacion: el loader de cuenta, los flujos de o-auth y partner-contact seguian sin tocar, no habia columna en el schema Drizzle, ni migracion, ni tests.

Que se ha quitado. 48 ficheros `.origin`, 24 bajo `backend/src` y 24 bajo el scaffold del generador en `packages/cli/src/templates/backend/packages/iam/`. Ese segundo grupo es el hallazgo que nadie vio: la regeneracion escribio dentro del arbol de plantillas del CLI, que ya existe en main con 615 ficheros. Restaurados ademas `backend/src/@app/iam/iam.seed.ts` (12 permisos de los pivotes roleAccount y tenantAccount, deriva ajena a este cambio), el lock del modulo y tres ficheros reales del scaffold.

Que se conserva. La propiedad `hasAddChildTenants` en `blueprint/iam/account.aurora.yaml`, su reflejo en `iam-account.dto.ts` y `iam-update-accounts.dto.ts`, y los 7 artefactos de la propuesta OpenSpec `refresh-dtenants-on-token-issuance`. El diff contra la base de fusion queda en 11 ficheros, todos del cambio.

CORRECCION sobre el carril. Escribi antes que el carril frontier no concede la reconciliacion de `.origin`. Es falso, y lo mido: `scripts/backlog/lanes/frontier.settings.json` concede `Bash(node packages/cli/bin/run.js:*)` y `Bash(catalyst:*)`, sin ningun deny de por medio. Las 9 denegaciones del log salen de la cadena que el worker envio: el comando empezaba por una barra invertida y un salto de linea antes de `node`, y el emparejamiento es por prefijo, asi que la regla concedida no aplicaba. No hay nada que cambiar en el carril. El reintento solo tiene que invocar el comando sin adornos delante.

Sigue Blocked. Falta decidir el alcance: el intento gasto 12,36 dolares sin salir de la fase 2 de 4. Partir la tarea por criterios es una opcion antes de reencolar.
---

author: orquestador
created: 2026-09-15 07:17
---
Apunte para el reintento, sobre el espejo del packager.

Precision al comentario anterior. `packages/cli/src/templates/backend/**` no es un arbol cualquiera: es un ESPEJO generado de `backend/` por `node scripts/packager/publish.mjs`, con puerta de CI propia (Check mirror to source drift). Lo que se midio en el intento 1 es que `catalyst generate` escribe tambien ahi: una sola ejecucion de `generate back module --name=iam/account --force`, sin ninguna llamada al packager en toda la sesion, dejo 24 `.origin` en `backend/src` y 24 identicos byte a byte en el espejo.

Consecuencia de mi limpieza. Restaure los tres ficheros del espejo a HEAD y conserve el cambio de los DTO en `backend/`. El espejo queda por tanto desincronizado a proposito: regenerarlo ahora seria prematuro, porque el cambio real todavia no existe. El packager se ejecuta al FINAL, justo antes de abrir la PR, y entonces reproduce el espejo correcto.

Que tiene que hacer el reintento. Reconciliar solo el arbol real bajo `backend/`, restaurar a HEAD cualquier ruta del espejo que toque la regeneracion, y cerrar con `node scripts/packager/publish.mjs` mas `git status` limpio sobre los tres directorios espejados. Sin ese ultimo paso la puerta de CI tumba la PR.

La guia ya lo explica: se ha anadido la seccion correspondiente a `.claude/skills/catalyst-cli/references/origin-conciliation.md` en la PR 207.
---

author: orquestador
created: 2026-09-15 08:05
---
Se retoma en modo SUPERVISADO, no por despacho. El orquestador interactivo conduce las fases y delega la ejecucion; no hay limite de sesion que corte a mitad de una reconciliacion.

Pasa a In Progress a mano, asi que queda fuera del alcance del despachador mientras dure. La rama es la misma, `task/T-82`, ya limpia en el commit `63163ab98`.

Alcance: la tarea entera, sin partir. La supervision es lo que sustituye a la division por criterios que se estaba considerando.
---

author: orquestador
created: 2026-09-15 23:14
---
Criterios marcados con evidencia, en la rama `task/T-82`, cabeza `a6d8d6a58`. Medido con el comando declarado y con las dos suites de aceptacion ejecutadas de verdad.

AC #1 — `blueprint/iam/account.aurora.yaml` declara `hasAddChildTenants` boolean, `nullable: false`, `defaultValue: false`. La migracion `20260915113209_add-iam-account-has-add-child-tenants` emite `ALTER TABLE iam_account ADD COLUMN has_add_child_tenants boolean DEFAULT false NOT NULL`. La columna llega al schema Drizzle, al field schema y a los DTO de create y update. Los dos handlers lo persisten, y sus specs afirman sobre el payload guardado.

AC #2 — opcion `refreshTenants` en `account-loader.port.ts`, recalculo en `IamAccountLoaderAdapter.loadById` con su propio try/catch, independiente del de permisos. Escribe solo si cambia, comparando conjuntos ordenados. Tolerante a fallos por defecto, con variante estricta. Las cuatro puertas de emision lo piden: password, refresh, authorization-code y el flujo de impersonation.

AC #3 — casos (b) y (c) del spec del adaptador: una cuenta con el flag ve el tenant hijo creado despues de su ultimo guardado tras emitir token; una cuenta sin el flag no lo ve. Ocho casos en total cubren tambien que sin la opcion no se emite consulta, que un recalculo igual no escribe, y que los dos refrescos son independientes.

AC #4 — `partner-contact` vuelve a `hasTenant: true`. La suite de aislamiento recuperada de `b2c6bc081` se EJECUTO: `partner-contact-tenant-scoping.e2e-spec.ts`, 14 de 14. No es el sustituto unitario: es la suite sobre transportes reales. El spec unitario que la refuerza tambien esta, y cubre las mismas cuatro garantias sin base de datos. Los casos de `businessPartnerId` ajeno en create y en update estan dentro de esos 14.

AC #5 — `assertPartnerTenantInCallerScope` reinstaurada y endurecida: falla cerrado ante una cuenta ausente en vez de reventar. Corre antes del forzado del tenant, que es lo que convierte un id sin verificar en escalada. La suite de aprovisionamiento IAM se EJECUTO: 27 de 27, e incluye el caso del administrador que actua sobre un partner creado despues de su login previo.

AC #6 — el update por id rechaza mover un contacto a un partner fuera del alcance, comprobando los dos extremos del movimiento, y cuando el movimiento es valido fuerza el tenant del partner destino. El update EN BLOQUE rechaza `businessPartnerId` por completo: las filas que casa una consulta en bloque pueden pertenecer a partners distintos, asi que no hay un destino unico contra el que comprobar, y ningun flujo legitimo mueve contactos en bloque.

DoD #1 — `pnpm --filter aurora-back test`, tal cual: 268 suites, 2399 tests, exit 0.
DoD #2 — prettier limpio sobre los 26 ficheros cuya deriva introduce este cambio, medido fichero a fichero contra la base. Quedan tres sin formatear porque ya no conformaban antes: el artefacto generado de tipos GraphQL, cuyo formateo moveria casi diez mil lineas, y los dos ficheros de traduccion de IAM. El linter de barriles pasa: sus avisos no son bloqueantes.
DoD #3 — este comentario.

Verificacion adicional que el comando declarado no cubre: `tsc --noEmit` sale 0, y el arbol `backend/test` solo entra ahi. El espejo del packager esta regenerado, sin ningun `.origin` colado.
---

author: orquestador
created: 2026-09-15 23:16
---
PR #223 abierta contra main: https://github.com/avvale/aurora-catalyst/pull/223

La tarea se queda en In Progress a proposito. El reconciliador la mueve a Done cuando la PR se mergee; marcarla a mano aqui provocaria el mismo conflicto de rama fantasma que ya documenta el tablero.

Dos tareas nacidas de la revision de seguridad de este cambio, ambas en To Do y en el mismo milestone:
- T-94, toma de control de cualquier cuenta IAM por el update en bloque de partner-contact mas un reseteo de contrasena, y lectura cross-tenant de contactos por las relaciones de business-partner. Previas a T-82.
- T-96, la cuenta autenticada se cachea 5 minutos sin invalidacion. Previa tambien, y afecta por igual a la guarda de roles que ya existia.

Aviso de despliegue, escrito tambien en el cuerpo de la PR: la consulta al hub incluye ahora `hasAddChildTenants`. Contra un hub sin actualizar, GraphQL rechaza la consulta entera y falla toda peticion autenticada bajo esa estrategia. El hub va primero.
---

created: 2026-09-15 23:34
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
