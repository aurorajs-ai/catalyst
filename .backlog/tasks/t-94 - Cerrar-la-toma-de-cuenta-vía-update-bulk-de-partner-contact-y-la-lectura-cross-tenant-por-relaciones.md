---
id: T-94
title: >-
  Cerrar la toma de cuenta vía update bulk de partner-contact y la lectura
  cross-tenant por relaciones
status: In Progress
assignee: []
created_date: '2026-09-15 18:30'
updated_date: '2026-09-16 05:44'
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
Problema: dos vulnerabilidades anteriores a T-82 siguen abiertas en la superficie de partner-contact. T-82 cerró una parte de la primera, pero la cadena de toma de cuenta sigue viva y la lectura cross-tenant por relaciones no está tocada.

1. CRÍTICO — toma de control de cualquier cuenta IAM. El update bulk de partner-contact escribe el payload directamente en el repositorio sin pasar por el servicio de aprovisionamiento. El field schema de partner-contact no marca readOnly en ningún campo, así que accountId, isUser e isPrincipal son escribibles por el cliente en esa vía. Un llamante con businessPartnerPortal.partnerContact.update puede, en dos pasos, apuntar un contacto de su propio tenant a la cuenta de otra persona, administrador incluido, y después, con un update individual que traiga password, resetear la contraseña de esa cuenta. La guarda F1 de la rama true a true del servicio fuerza payload.accountId igual a previousContact.accountId, así que protege contra la manipulación del payload, pero NO contra un accountId ya envenenado en la base de datos. syncAccount del adaptador no comprueba la procedencia de la cuenta que recibe.

2. ALTO — lectura cross-tenant de contactos. business-partner sigue con hasTenant false y sus cuatro lecturas aceptan query y constraint del cliente. Pidiendo relations contacts se obtienen los contactos de todos los tenants, con email, teléfono y accountId. El decorador TenantConstraint solo escribe en el where de la tabla RAÍZ: no toca el bloque relations ni el with de Drizzle en ningún camino de código. Por tanto el aislamiento que T-82 activó en partner-contact no cubre la travesía por relaciones.

Evidencia, medida en main después de mergear T-82 (PR #223, merge 32bbbb9aa, 2026-09-16 01:33):
- business-partner-portal-update-partner-contacts.handler.ts llama a updateService.main sin aprovisionamiento; solo rechaza businessPartnerId.
- El field schema de partner-contact tiene cero apariciones de readOnly.
- business-partner-portal-iam-provisioning.service.ts llama a accountProvisioner.syncAccount sin comprobar procedencia. El patrón que falta ya existe en el método privado deprovisionContactAccount, que carga la cuenta y compara clientId antes de desaprovisionar. Esa asimetría es el hueco.
- cliter/business-partner-portal/business-partner.aurora.yaml declara hasTenant false, y ningún resolver de lectura de business-partner lleva TenantConstraint.

Lo que T-82 YA cerró, y que esta tarea no repite: el update bulk rechaza businessPartnerId con ConflictException; assertPartnerTenantInCallerScope existe y se usa en tres puntos del servicio de aprovisionamiento; los cuatro resolvers de lectura de partner-contact llevan TenantConstraint.

Punto de diseño abierto: marcar readOnly esos campos cerraría también la escritura legítima del propio servicio de aprovisionamiento si esa escritura pasa por ApplySchema. Mide por dónde escribe el servicio antes de elegir readOnly como remedio. Aviso sobre readOnly: sanitizeRecord de core-back lo aplica vía ApplySchema y RECHAZA la petición con BadRequest; no descarta el campo en silencio.

Sin precedente para el criterio 4: ningún módulo generado corre hoy con una lectura de relaciones acotada por tenant, así que no hay mecanismo que copiar en el repo.

Hecho cuando: ninguna de las dos vías funciona, y un test reproduce cada una y demuestra que falla.

Test command: pnpm --filter aurora-back test

Files to touch:
- cliter/business-partner-portal/partner-contact.aurora.yaml
- cliter/business-partner-portal/business-partner.aurora.yaml
- backend/src/@app/business-partner-portal/partner-contact/application/update/business-partner-portal-update-partner-contacts.handler.ts
- backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts
- backend/src/@bridges/iam/account/adapters/iam-account-provisioner.adapter.ts
- backend/src/@api/business-partner-portal/business-partner/
- backend/src/@app/business-partner-portal/business-partner/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El update bulk de partner-contact no puede escribir accountId, isUser ni isPrincipal: o esos campos no son escribibles por el cliente, o la operación bulk se rechaza cuando los trae
- [ ] #2 syncAccount del aprovisionador de cuentas verifica la procedencia antes de sincronizar: la cuenta pertenece al cliente OAuth del portal y al tenant del contacto
- [ ] #3 Un test reproduce la cadena de toma de cuenta completa, accountId ajeno por bulk y después update individual con password, y demuestra que la contraseña de la cuenta víctima no cambia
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
Intento 2, via SDD desde main. Paso 1: dos lectores en paralelo miden la superficie de escritura de partner-contact y la superficie de lectura cross-tenant de business-partner. Paso 2: opsx propose del cambio close-partner-contact-account-takeover. Paso 3: opsx apply con TDD, test primero. Paso 4: security-review en contexto fresco. Paso 5: judgment-day con dos jueces. Paso 6: tildar los cinco criterios con evidencia.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
INTENTO ABORTADO POR FALLO DE ENTORNO. No se ha escrito ni una linea de codigo. Ningun criterio de aceptacion queda tildado. Causa primera: el slot de worktree dispatch-a fue BORRADO DEL DISCO a mitad del intento. Confirmado por medicion: una llamada a ls contra el directorio devolvio que el working directory fue borrado y el shell se recupero a la home del usuario. Los dos sub-agentes lectores que estaban mapeando la superficie perdieron el acceso a la vez y reportaron lo mismo de forma independiente. Sin worktree no hay codigo que editar ni test que correr.

SEGUNDO DEFECTO DE ENTORNO, anterior e independiente del borrado, y bloqueante por si solo para toda tarea path:sdd en el carril frontier. El binario openspec existe en la ruta Library barra pnpm barra bin del usuario. El PATH del despacho no incluye ese directorio: el plist de launchd fija un PATH explicito con nvm, local barra bin, homebrew y los directorios de sistema, y nada mas. El carril frontier concede la forma Bash openspec sin ruta. Esa forma no resuelve y devuelve command not found. Las dos formas alternativas quedan denegadas por no casar con el patron concedido: la ruta absoluta al binario, y el prefijo PATH igual a delante del comando. Resultado medido: ningun comando opsx puede arrancar en el carril frontier, asi que la via SDD que la etiqueta path:sdd impone no es ejecutable. El mismo agujero afecta al binario catalyst, que vive en ese mismo directorio y tambien esta concedido sin ruta. Arreglo sugerido para el humano: anadir la ruta Library barra pnpm barra bin al PATH del plist, o conceder en el carril la forma con ruta absoluta.

HALLAZGOS VERIFICADOS ANTES DEL BORRADO. Sirven al reintento y corrigen la descripcion de la tarea en dos puntos. CONFIRMADO: el handler de update bulk de partner-contact no inyecta el servicio de aprovisionamiento y llama al update service, que escribe directo al repositorio. CORRECCION UNO: readOnly SI es una puerta real y uniforme. La aplica la funcion sanitizeRecord de core-back a traves del decorador ApplySchema, y RECHAZA la peticion con BadRequest en vez de descartar el campo en silencio. El handler bulk lleva ApplySchema igual que el individual, con el mismo field schema y operacion update. Por tanto el defecto NO es que el bulk salte la puerta readOnly. El defecto es que ninguno de los cuatro campos esta marcado readOnly en el schema, asi que la puerta no engancha en NINGUNA de las dos vias. Punto de diseno abierto para el reintento: marcar esos campos readOnly cerraria tambien la escritura legitima que hace el propio servicio de aprovisionamiento si esa escritura pasa por ApplySchema. Hay que medir por donde escribe el servicio antes de elegir readOnly como remedio.

CORRECCION DOS: la funcion assertPartnerTenantInCallerScope NO EXISTE en el codigo actual. La descripcion de T-94 dice que el bulk se la salta. Lo medido es otra cosa: se escribio una vez y se revirtio junto con la activacion de hasTenant true en partner-contact, porque comparaba contra un dTenants caducado y habria rechazado a los propios administradores. Consta en el design del cambio archivado add-tenant-scope-decorators. La via correcta de leer el problema es que la guarda que habria cubierto esto no existe en ninguna via, no que exista y se sortee. CONFIRMADO sobre el aprovisionador: syncAccount del adaptador no comprueba procedencia y confia en el accountId que recibe. El patron de comprobacion YA EXISTE una capa mas arriba, en el metodo privado deprovisionContactAccount del servicio de aprovisionamiento, que carga la cuenta y compara su clientId contra el esperado antes de desaprovisionar. Ese mismo patron no se aplica antes de la llamada a syncAccount. Esa asimetria es el hueco a cerrar, y el criterio dos ya tiene precedente interno que copiar. Dato util: syncAccount recibe el accountId, un saco de atributos, la cuenta llamante y las opciones de repositorio. No recibe ni tenant ni clientId de la cuenta destino, asi que la comprobacion exige fontaneria nueva o hacerla en el servicio como en el deprovision.

SOBRE LA SEGUNDA VULNERABILIDAD, la lectura cross-tenant. CONFIRMADO y con un matiz que decide el diseno. El decorador TenantConstraint solo escribe en el where de la tabla RAIZ de la consulta: construye una clausula sobre la propiedad de tenant del agregado y la combina con AND sobre el where del llamante. No toca el bloque relations ni el with de Drizzle en ningun camino de codigo. Es decir, acotar por tenant NUNCA se propaga a las relaciones cargadas en eager. Ademas hoy el decorador no esta aplicado a ninguna lectura de business-partner ni de partner-contact: los dos modulos estan con hasTenant false y sus handlers de lectura solo llevan Format. Las cuatro lecturas de business-partner, get, find, find-by-id y paginate, aceptan query y constraint del cliente tal cual. El validador de relaciones, assertKnownRelationsInWith, solo comprueba que el nombre de la relacion exista en el registro del bounded context. No hay lista blanca por endpoint, asi que cualquier relacion declarada es pedible desde cualquier lectura del agregado. INVENTARIO de aristas que alcanzan partner-contact dentro del BC: una sola pareja bidireccional, contacts desde business-partner y la inversa businessPartner desde partner-contact. Queda sin medir si algun bridge de otro BC alcanza partner-contact. SIN PRECEDENTE: ningun modulo generado corre hoy con hasTenant true, asi que no hay en el repo ningun ejemplo de lectura con relaciones acotada por tenant del que copiar el mecanismo.

CORRECCION DEL 2026-09-16, ANTES DEL REINTENTO. Las notas del intento 1 se midieron sobre la rama task/T-82 SIN mergear. T-82 se mergeo a main a las 01:33 del 2026-09-16, despues de aquel intento, asi que dos afirmaciones de arriba ya no valen. El intento 2 parte de main, no de la rama del intento 1: esa rama nunca llego a existir.

CADUCADO UNO: la nota dice que assertPartnerTenantInCallerScope no existe. T-82 la anadio en el commit e8e35cf27 y hoy se usa en tres puntos del servicio de aprovisionamiento.

CADUCADO DOS: la descripcion original decia que el bulk permite mover businessPartnerId. El commit 91d6cd860 lo cierra: el handler bulk lo rechaza con ConflictException. El criterio 1 se ha reducido a los tres campos que quedan.

SIGUE EN PIE, verificado sobre main el 2026-09-16: el field schema de partner-contact tiene cero readOnly; el handler bulk llama a updateService.main sin aprovisionamiento; syncAccount se invoca sin comprobar procedencia; business-partner sigue con hasTenant false y ninguno de sus resolvers de lectura lleva TenantConstraint. La cadena de toma de cuenta sigue viva: la guarda F1 de la rama true a true fuerza payload.accountId desde previousContact.accountId, lo que protege contra un payload manipulado pero no contra un accountId ya envenenado en la base de datos por el bulk.

ENTORNO ARREGLADO: el PATH del plist de launchd incluye ahora el directorio bin global de pnpm, asi que openspec y catalyst resuelven en el carril frontier. El slot dispatch-a queda liberado. Los dos defectos que abortaron el intento 1 estan cerrados.

INTENTO 3, MEDICION PREVIA AL DISENO. Dos lectores en paralelo midieron las dos superficies sobre la rama task slash T-94, que parte de f6d1e1e34, ya con T-82 mergeado. Resultados que deciden el diseno.

PUNTO ABIERTO UNO RESUELTO, sobre readOnly. sanitizeRecord rechaza la peticion con BadRequest en cuanto la CLAVE esta presente en el payload, sin mirar la operacion, y ApplySchema lo invoca siempre. Medido campo a campo. accountId SI admite readOnly, porque el servicio de aprovisionamiento escribe payload.accountId DENTRO del cuerpo de main, despues de que el decorador ya paso, y los dos services de create y de updateById no llevan decorador ninguno, asi que esa escritura legitima nunca vuelve a cruzar la puerta. isUser NO admite readOnly, porque es una senal que el cliente TIENE que mandar para pedir o revocar acceso al portal, y viaja en el mismo payload que la puerta valida primero. isPrincipal tampoco, porque es un campo de negocio editable por el cliente y el aprovisionador nunca lo escribe. Conclusion, el criterio uno se cierra con dos remedios distintos, no con uno.

PUNTO ABIERTO DOS RESUELTO, sobre el mecanismo del criterio cuatro. La traduccion de relaciones a Drizzle YA soporta un where por relacion. RelationNode.where es un campo de primera clase del DSL y translateRelationNode lo vuelca a translated.where. Es decir, el mecanismo existe y no hay que inventarlo. Lo que falta es que el predicado de tenant llegue al bloque relations, porque TenantConstraint escribe solo en el where de la raiz. Ademas business-partner sigue con hasTenant false, sin decorador de tenant en ninguna de sus cuatro lecturas, mientras que partner-contact ya corre con hasTenant true y los cuatro controladores y los cuatro resolvers llevan TenantConstraint con targetProperty tenantId, isArray false y nullable false. Las dos tablas tienen tenant_id escalar y not null, y ninguna tiene clave ajena sobre esa columna, asi que se pueden sembrar filas de otro tenant a mano en el test.

CORRECCION A LAS NOTAS ANTERIORES. La afirmacion de que ningun modulo generado corre con hasTenant true ya no vale. partner-contact lo tiene activo y con suite e2e propia en backend barra test barra acceptance barra business-partner-portal. La skill catalyst-nestjs-primitives esta desactualizada en ese punto.

INVENTARIO DE ARISTAS CERRADO. Una sola pareja bidireccional, contacts desde business-partner y businessPartner desde partner-contact, declarada en business-partner-portal.relations.ts. Ningun otro contexto acotado declara una relacion que alcance partnerContact. Medido sobre los trece ficheros de relaciones de la aplicacion y sobre bridges.

PRECEDENTE PARA EL CRITERIO DOS. deprovisionContactAccount carga la cuenta con accountLoader.loadById y compara account.clientId contra resolveRequiredConfig de la clave del cliente OAuth del portal. Los cuatro puertos ya estan inyectados en el servicio. syncAccount del adaptador recibe accountId, atributos, cuenta llamante y opciones, y no comprueba nada. La comprobacion va en el servicio, como en el deprovision, porque el adaptador del puente no puede conocer una clave de configuracion propia del portal.

FASE SDD DE PROPUESTA COMPLETADA. Cambio close-partner-contact-account-takeover creado con los cuatro artefactos, y openspec validate en modo estricto lo da por valido. Tres decisiones de diseno que conviene conocer antes de leer el codigo.

D1. El criterio uno se cierra rechazando en la via bulk, no marcando readOnly. Medido, readOnly sirve para accountId pero NO para isUser, que es la senal que el cliente tiene que mandar para pedir o revocar acceso al portal, ni para isPrincipal, que es un campo de negocio editable. Un remedio que cierra un campo y rompe dos funciones no es un remedio. El rechazo en bulk cierra los tres de forma uniforme y es el patron que ese mismo handler ya usa para businessPartnerId, documentado en la tabla de casos de BR-BPP-005.

D2 y D3. La comprobacion de procedencia va en el servicio de aprovisionamiento, no en el adaptador del puente, porque necesita la clave de configuracion del cliente OAuth del portal y un adaptador del lado proveedor no puede conocerla sin invertir la dependencia y romper HR-BRIDGES-002. A diferencia del deprovision, que se salta una cuenta ajena porque no hay nada del portal que borrar, el sync RECHAZA, porque una cuenta ajena ahi significa que el accountId almacenado esta envenenado.

D4 y D5. TenantConstraint gana una declaracion OPCIONAL de que relaciones llevan columna de tenant. Se acota una relacion solo si el endpoint la declara Y el llamante la pide, asi que la forma de la respuesta la decide el llamante. El predicado se combina a mano, nunca por la fusion profunda de aguas abajo, que combina arrays POR INDICE. Esa es la misma trampa que el predicado de la raiz ya evita.

D6, decision que conviene revisar. business-partner se queda con hasTenant false a proposito. Activarlo haria que el generador emitiera la politica de tenant en la via de CREATE exigiendo tenantId en el payload, y un create de business-partner no lo lleva, porque BR-BPP-001 lo deriva del IamTenant hijo creado en la misma transaccion. Activar la bandera romperia la creacion de partners para arreglar una fuga de lectura. Por eso el acotado de lectura se aplica a mano sobre los ficheros generados de transporte, que es justo lo que HR-CODEGEN-001 permite.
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

created: 2026-09-15 23:53
---
Respondida la pregunta del intento 1: arreglado el PATH, la tarea sigue con path:sdd.

1. PATH. He anadido /Users/carlos/Library/pnpm/bin al PATH de los dos plists, la plantilla del repo y el instalado en ~/Library/LaunchAgents. He recargado el agente de launchd y he medido la resolucion: openspec 1.11.0 y catalyst resuelven bajo ese PATH. El worker hereda el PATH del despachador, porque sanitizeInheritedEnv solo filtra ANTHROPIC_, CLAUDE_CODE_ y las credenciales. Los comandos opsx ya arrancan en el carril frontier.

2. Slot dispatch-a. No habia nada que rescatar: la rama task/T-94 no existe ni en local ni en el remoto, y el intento 1 no escribio codigo. El slot queda liberado con --release-slot dispatch-a.

3. La tarea se reintenta desde main, no desde la rama del intento 1. T-82 se mergeo despues de aquel intento, asi que he actualizado la descripcion, los criterios y las notas contra main. El criterio 1 baja de cuatro campos a tres: T-82 ya cerro businessPartnerId en el bulk. Las dos vulnerabilidades siguen abiertas; lo he verificado a mano sobre main.
---

created: 2026-09-16 00:04
---
unnamed-failure
Rama: task/T-94
Log: .backlog/.dispatch/T-94/intento-2/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-16 05:23
---
Intento 2: el arreglo del PATH funciona. El motivo del bloqueo es otro y ya ha caducado.

Medido en el log del intento 2: el worker ejecuto which openspec y openspec --version, y reporto que el binario resuelve. El defecto que aborto el intento 1 esta cerrado.

El intento 2 murio por limite de sesion de la cuenta: You've hit your session limit, resets 3:20am Europe/Madrid. No escribio codigo. La rama task/T-94 existe en el remoto con un commit WIP VACIO sobre f6d1e1e34, asi que es una base limpia para el reintento.

La hora de restablecimiento ya paso. Vuelvo a encolar en la misma rama. T-96 esta bloqueada por la misma causa y con el mismo motivo caducado.
---
<!-- COMMENTS:END -->
