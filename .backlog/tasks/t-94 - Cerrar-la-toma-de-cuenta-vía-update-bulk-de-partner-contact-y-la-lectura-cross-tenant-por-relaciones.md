---
id: T-94
title: >-
  Cerrar la toma de cuenta vía update bulk de partner-contact y la lectura
  cross-tenant por relaciones
status: Blocked
assignee: []
created_date: '2026-09-15 18:30'
updated_date: '2026-09-15 23:44'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:business-partner-portal'
milestone: m-2
dependencies: []
references:
  - T-82
priority: high
type: bug
ordinal: 2000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la puerta de seguridad de T-82 encontró dos vulnerabilidades PREVIAS a T-82 en la superficie de partner-contact. T-82 no las introduce, pero tampoco las cierra, y la primera es crítica.

1. CRÍTICO — toma de control de cualquier cuenta IAM. El update bulk de partner-contact escribe el payload directamente en el repositorio sin pasar por el servicio de aprovisionamiento, así que salta la regla de que solo el aprovisionamiento fija accountId y salta assertPartnerTenantInCallerScope. Los campos accountId, isUser, businessPartnerId e isPrincipal no son readOnly. Un llamante con businessPartnerPortal.partnerContact.update puede, en dos pasos, apuntar un contacto de su propio tenant a la cuenta de otra persona (un administrador incluido) y luego, con un update individual que traiga password, resetear la contraseña de esa cuenta: el servicio toma payload.accountId desde el contacto guardado y llama a syncAccount, que no comprueba procedencia. Variantes de la misma vía: desaprovisionar cuentas del portal de otro tenant, re-alojar un contacto bajo un partner ajeno sin la guarda, y saltar la unicidad del contacto principal.

2. ALTO — lectura cross-tenant de contactos. business-partner sigue con hasTenant false y sus lecturas aceptan un query del cliente con relations. Pidiendo relations contacts se obtienen los contactos de todos los tenants, con email, teléfono y accountId. Esto anula en la práctica el aislamiento de partner-contact que T-82 activa: el criterio 4 de T-82 se cumple para el propio módulo, pero no protege la travesía por relaciones.

Evidencia verificada a mano en la rama task/T-82: business-partner-portal-update-partner-contacts.handler.ts:34 llama a updateService.main sin aprovisionamiento; el field schema de partner-contact no marca readOnly en accountId, isUser, businessPartnerId ni isPrincipal; business-partner-portal-iam-provisioning.service.ts hace payload.accountId = previousContact.accountId en la rama true a true y llama a syncAccount; iam-account-provisioner.adapter.ts syncAccount no comprueba clientId ni tenant.

Coordinación: toca ficheros que T-82 modifica, en particular el servicio de aprovisionamiento. Conviene partir de T-82 una vez mergeada, o coordinar la rama para no pisarse.

Hecho cuando: ninguna de las dos vías funciona y un test reproduce cada una y demuestra que falla.

Test command: pnpm --filter aurora-back test

Files to touch:
- cliter/business-partner-portal/partner-contact.aurora.yaml
- backend/src/@app/business-partner-portal/partner-contact/application/update/business-partner-portal-update-partner-contacts.handler.ts
- backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts
- backend/src/@bridges/iam/account/adapters/iam-account-provisioner.adapter.ts
- cliter/business-partner-portal/business-partner.aurora.yaml
- backend/src/@api/business-partner-portal/business-partner/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El update bulk de partner-contact no puede escribir accountId, isUser, businessPartnerId ni isPrincipal: o esos campos no son escribibles por el cliente, o la operación bulk se rechaza cuando los trae
- [ ] #2 syncAccount del aprovisionador de cuentas verifica la procedencia antes de sincronizar: la cuenta pertenece al cliente OAuth del portal y al tenant del contacto
- [ ] #3 Un test reproduce la cadena de toma de cuenta completa (accountId ajeno por bulk y después update individual con password) y demuestra que la contraseña de la cuenta víctima no cambia
- [ ] #4 Una lectura de business-partner con relations contacts no devuelve contactos de un tenant fuera del alcance del llamante, y un test lo demuestra
- [ ] #5 La revisión de seguridad en contexto fresco no deja hallazgos confirmados sobre esta superficie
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
Via SDD. Paso 1 investigar la superficie con un sub-agente lector. Paso 2 escribir los artefactos OpenSpec del cambio close-partner-contact-account-takeover. Paso 3 aplicar con TDD test primero. Paso 4 security-review en contexto fresco. Paso 5 judgment-day con dos jueces. Nota de entorno: el binario openspec existe en Library pnpm bin pero el PATH del despachador no lo incluye, asi que los comandos opsx no arrancan en el carril frontier. Los artefactos se escriben a mano con el mismo esquema spec-driven.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
INTENTO ABORTADO POR FALLO DE ENTORNO. No se ha escrito ni una linea de codigo. Ningun criterio de aceptacion queda tildado. Causa primera: el slot de worktree dispatch-a fue BORRADO DEL DISCO a mitad del intento. Confirmado por medicion: una llamada a ls contra el directorio devolvio que el working directory fue borrado y el shell se recupero a la home del usuario. Los dos sub-agentes lectores que estaban mapeando la superficie perdieron el acceso a la vez y reportaron lo mismo de forma independiente. Sin worktree no hay codigo que editar ni test que correr.

SEGUNDO DEFECTO DE ENTORNO, anterior e independiente del borrado, y bloqueante por si solo para toda tarea path:sdd en el carril frontier. El binario openspec existe en la ruta Library barra pnpm barra bin del usuario. El PATH del despacho no incluye ese directorio: el plist de launchd fija un PATH explicito con nvm, local barra bin, homebrew y los directorios de sistema, y nada mas. El carril frontier concede la forma Bash openspec sin ruta. Esa forma no resuelve y devuelve command not found. Las dos formas alternativas quedan denegadas por no casar con el patron concedido: la ruta absoluta al binario, y el prefijo PATH igual a delante del comando. Resultado medido: ningun comando opsx puede arrancar en el carril frontier, asi que la via SDD que la etiqueta path:sdd impone no es ejecutable. El mismo agujero afecta al binario catalyst, que vive en ese mismo directorio y tambien esta concedido sin ruta. Arreglo sugerido para el humano: anadir la ruta Library barra pnpm barra bin al PATH del plist, o conceder en el carril la forma con ruta absoluta.

HALLAZGOS VERIFICADOS ANTES DEL BORRADO. Sirven al reintento y corrigen la descripcion de la tarea en dos puntos. CONFIRMADO: el handler de update bulk de partner-contact no inyecta el servicio de aprovisionamiento y llama al update service, que escribe directo al repositorio. CORRECCION UNO: readOnly SI es una puerta real y uniforme. La aplica la funcion sanitizeRecord de core-back a traves del decorador ApplySchema, y RECHAZA la peticion con BadRequest en vez de descartar el campo en silencio. El handler bulk lleva ApplySchema igual que el individual, con el mismo field schema y operacion update. Por tanto el defecto NO es que el bulk salte la puerta readOnly. El defecto es que ninguno de los cuatro campos esta marcado readOnly en el schema, asi que la puerta no engancha en NINGUNA de las dos vias. Punto de diseno abierto para el reintento: marcar esos campos readOnly cerraria tambien la escritura legitima que hace el propio servicio de aprovisionamiento si esa escritura pasa por ApplySchema. Hay que medir por donde escribe el servicio antes de elegir readOnly como remedio.

CORRECCION DOS: la funcion assertPartnerTenantInCallerScope NO EXISTE en el codigo actual. La descripcion de T-94 dice que el bulk se la salta. Lo medido es otra cosa: se escribio una vez y se revirtio junto con la activacion de hasTenant true en partner-contact, porque comparaba contra un dTenants caducado y habria rechazado a los propios administradores. Consta en el design del cambio archivado add-tenant-scope-decorators. La via correcta de leer el problema es que la guarda que habria cubierto esto no existe en ninguna via, no que exista y se sortee. CONFIRMADO sobre el aprovisionador: syncAccount del adaptador no comprueba procedencia y confia en el accountId que recibe. El patron de comprobacion YA EXISTE una capa mas arriba, en el metodo privado deprovisionContactAccount del servicio de aprovisionamiento, que carga la cuenta y compara su clientId contra el esperado antes de desaprovisionar. Ese mismo patron no se aplica antes de la llamada a syncAccount. Esa asimetria es el hueco a cerrar, y el criterio dos ya tiene precedente interno que copiar. Dato util: syncAccount recibe el accountId, un saco de atributos, la cuenta llamante y las opciones de repositorio. No recibe ni tenant ni clientId de la cuenta destino, asi que la comprobacion exige fontaneria nueva o hacerla en el servicio como en el deprovision.

SOBRE LA SEGUNDA VULNERABILIDAD, la lectura cross-tenant. CONFIRMADO y con un matiz que decide el diseno. El decorador TenantConstraint solo escribe en el where de la tabla RAIZ de la consulta: construye una clausula sobre la propiedad de tenant del agregado y la combina con AND sobre el where del llamante. No toca el bloque relations ni el with de Drizzle en ningun camino de codigo. Es decir, acotar por tenant NUNCA se propaga a las relaciones cargadas en eager. Ademas hoy el decorador no esta aplicado a ninguna lectura de business-partner ni de partner-contact: los dos modulos estan con hasTenant false y sus handlers de lectura solo llevan Format. Las cuatro lecturas de business-partner, get, find, find-by-id y paginate, aceptan query y constraint del cliente tal cual. El validador de relaciones, assertKnownRelationsInWith, solo comprueba que el nombre de la relacion exista en el registro del bounded context. No hay lista blanca por endpoint, asi que cualquier relacion declarada es pedible desde cualquier lectura del agregado. INVENTARIO de aristas que alcanzan partner-contact dentro del BC: una sola pareja bidireccional, contacts desde business-partner y la inversa businessPartner desde partner-contact. Queda sin medir si algun bridge de otro BC alcanza partner-contact. SIN PRECEDENTE: ningun modulo generado corre hoy con hasTenant true, asi que no hay en el repo ningun ejemplo de lectura con relaciones acotada por tenant del que copiar el mecanismo.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-15 23:34
---
needs-guidance
## status: needs-guidance

El intento de T-94 no puede continuar. No he escrito código y ningún criterio de aceptación queda tildado.

### Dos defectos de entorno, no de la tarea

**1. El slot desapareció a mitad del intento.** El directorio `.claude/worktrees/dispatch-a` se borró del disco mientras yo trabajaba. Lo verifiqué yo mismo: el shell perdió su directorio de trabajo y se recuperó a la home. Los dos sub-agentes lectores lo detectaron a la vez, de forma independiente. Sin worktree no hay código que editar ni test que correr, y el carril prohíbe crear otro.

**2. El CLI `openspec` es inalcanzable en este carril.** Este defecto es anterior e independiente, y bloquea la tarea por sí solo. El binario existe en `~/Library/pnpm/bin/`. El `PATH` del plist de launchd no incluye ese directorio. El carril concede `Bash(openspec:*)` sin ruta, y esa forma devuelve `command not found`. Las dos alternativas quedan denegadas por no casar con el patrón concedido. **Ninguna tarea `path:sdd` es ejecutable en el carril frontier hoy.** El mismo agujero afecta al binario `catalyst`.

El arreglo es una línea: añadir `/Users/carlos/Library/pnpm/bin` al `PATH` de `scripts/backlog/dev.aurora.backlog-dispatch.plist`.

### Lo que sí queda entregado

Mapeé la superficie antes del borrado. Los hallazgos están en las notas del tablero. Dos corrigen la descripción de la tarea, y los dos cambian el diseño del arreglo:

**`readOnly` sí es una puerta real.** `sanitizeRecord` la aplica vía `@ApplySchema` y **rechaza** con `BadRequest`, no descarta el campo en silencio. El handler bulk lleva `@ApplySchema` igual que el individual. El defecto no es que el bulk salte la puerta: es que esos cuatro campos no están marcados `readOnly` en ningún sitio, así que la puerta no engancha en ninguna de las dos vías.

**`assertPartnerTenantInCallerScope` no existe.** Se escribió una vez y se revirtió junto con la activación de `hasTenant: true`, porque comparaba contra un `dTenants` caducado. El bulk no la sortea: no hay guarda que sortear.

**El criterio 2 tiene precedente interno.** `deprovisionContactAccount` ya carga la cuenta y compara `clientId` antes de desaprovisionar. Ese patrón no se aplica antes de `syncAccount`. Esa asimetría es el hueco.

**Sobre la lectura cross-tenant:** `@TenantConstraint` solo escribe en el `where` de la tabla raíz. No toca `relations` ni el `with` de Drizzle en ningún camino de código. Acotar por tenant nunca se propaga a las relaciones cargadas en eager, así que el arreglo necesita un mecanismo nuevo. Y no hay precedente: ningún módulo generado corre hoy con `hasTenant: true`.

### La pregunta

¿Arreglas el `PATH` del plist antes de re-encolar T-94, o prefieres que la tarea pase a la vía directa con la etiqueta `path:direct`?

Mi hipótesis: arregla el `PATH`. T-94 es Complex y toca una frontera de autorización, así que la vía SDD es la correcta para ella. Además el arreglo desbloquea toda tarea `path:sdd` futura, no solo esta. Si prefieres entregar el arreglo de seguridad ya, `path:direct` con la puerta `judgment-day` de dos jueces es aceptable, pero cambia la etiqueta en el tablero antes de encolar: el addendum me prohíbe reinterpretarla.
Rama: task/T-94
Log: .backlog/.dispatch/T-94/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-15 23:44
---
recuperación del push agotada: rescata a mano la rama task/T-94 en /Users/carlos/Projects/aurora/aurora-catalyst/.claude/worktrees/dispatch-a. Cuando la rama esté en el remoto, ejecuta `pnpm backlog:dispatch -- --release-slot dispatch-a` (o borra `heldForRecovery` y `recoveryAttempts` de ese slot en `.backlog/.dispatch/slots.json`).
---
<!-- COMMENTS:END -->
