---
id: T-94
title: Cerrar la toma de cuenta vía update bulk de partner-contact
status: Done
assignee: []
created_date: '2026-09-15 18:30'
updated_date: '2026-09-16 20:46'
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
Problema: la cadena de toma de cuenta IAM a través de partner-contact sigue abierta después de T-82.

CRÍTICO — toma de control de cualquier cuenta IAM. El update bulk de partner-contact escribe el payload directamente en el repositorio sin pasar por el servicio de aprovisionamiento. El field schema de partner-contact no marca readOnly en ningún campo, así que accountId, isUser e isPrincipal son escribibles por el cliente en esa vía. Un llamante con businessPartnerPortal.partnerContact.update puede, en dos pasos, apuntar un contacto de su propio tenant a la cuenta de otra persona, administrador incluido, y después, con un update individual que traiga password, resetear la contraseña de esa cuenta. La guarda F1 de la rama true a true del servicio fuerza payload.accountId igual a previousContact.accountId, así que protege contra la manipulación del payload, pero NO contra un accountId ya envenenado en la base de datos. syncAccount del adaptador no comprueba la procedencia de la cuenta que recibe.

Fuera de alcance, por decisión funcional del 2026-09-16: la lectura de contactos a través de relations desde los endpoints estándar de business-partner. business-partner es un catálogo común a toda la holding, con hasTenant false por diseño; el portal de proveedores solo usa los endpoints con sufijo -tenant. Detalle en las notas.

Evidencia, medida en main después de mergear T-82 (PR #223, merge 32bbbb9aa, 2026-09-16 01:33):
- business-partner-portal-update-partner-contacts.handler.ts llama a updateService.main sin aprovisionamiento; solo rechaza businessPartnerId.
- El field schema de partner-contact tiene cero apariciones de readOnly.
- business-partner-portal-iam-provisioning.service.ts llama a accountProvisioner.syncAccount sin comprobar procedencia. El patrón que falta ya existe en el método privado deprovisionContactAccount, que carga la cuenta y compara clientId antes de desaprovisionar.

Lo que T-82 YA cerró, y que esta tarea no repite: el update bulk rechaza businessPartnerId con ConflictException; assertPartnerTenantInCallerScope existe y se usa en tres puntos del servicio de aprovisionamiento.

Hecho cuando: la cadena de toma de cuenta no funciona, y un test la reproduce y demuestra que falla.

Test command: pnpm --filter aurora-back test

Files to touch:
- backend/src/@app/business-partner-portal/partner-contact/application/update/business-partner-portal-update-partner-contacts.handler.ts
- backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts
- backend/src/i18n/
- backend/test/acceptance/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El update bulk de partner-contact no puede escribir accountId, isUser ni isPrincipal: o esos campos no son escribibles por el cliente, o la operación bulk se rechaza cuando los trae
- [x] #2 syncAccount del aprovisionador de cuentas verifica la procedencia antes de sincronizar: la cuenta pertenece al cliente OAuth del portal y al tenant del contacto
- [x] #3 Un test reproduce la cadena de toma de cuenta completa, accountId ajeno por bulk y después update individual con password, y demuestra que la contraseña de la cuenta víctima no cambia
- [x] #4 La revisión de seguridad en contexto fresco no deja hallazgos confirmados sobre esta superficie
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

INTENTO 3. IMPLEMENTACION PARCIAL Y BLOQUEO DE ENTORNO NUEVO, DISTINTO DE LOS ANTERIORES.

LO ENTREGADO Y VERIFICADO.

Criterio 1, cerrado y probado. El handler de update bulk de partner-contact rechaza ahora accountId, isUser e isPrincipal con el mismo ConflictException, la misma forma de mensaje traducible y la misma estructura que ya usaba para businessPartnerId, y nombra la propiedad ofensora. Ficheros, business-partner-portal-update-partner-contacts.handler.ts lineas 49 a 71, con claves i18n nuevas en backend barra src barra i18n barra en y es. Evidencia red a green. Antes del arreglo, 5 pruebas fallaban con Received promise resolved instead of rejected, Resolved to value corchetes vacios, es decir el payload se aceptaba y el update corria. Despues, 8 de 8 en verde. Medido tambien que NO existe handler de create bulk, porque createBatch esta en excludedOperations del YAML, asi que no hay una segunda via de la misma forma.

Criterio 2, cerrado y probado. El servicio de aprovisionamiento comprueba la procedencia antes de sincronizar, en el metodo privado assertAccountProvenance, lineas 626 a 673, con la cita @rule BR-BPP-003, y se llama en la linea 447, justo antes del unico punto que alcanza syncAccount, la linea 449. Carga la cuenta por el puerto que ya estaba inyectado y compara el cliente OAuth contra la clave configurada del portal y la pertenencia DIRECTA de tenant contra el tenant PERSISTIDO del contacto. Evidencia red a green. Antes, 4 pruebas fallaban, tres con Received promise resolved instead of rejected porque la sincronizacion pasaba, y una con Number of calls 0 porque el cargador ni se consultaba. Despues, 62 de 62 en verde.

Dos refinamientos de diseno que la propuesta no habia previsto y que conviene conocer. Uno, la comparacion de tenant usa la pertenencia DIRECTA de la cuenta contra el tenant PERSISTIDO del contacto. Contra el tenant efectivo rechazaria todo re-parentado legitimo, porque mover la cuenta al tenant nuevo es justo lo que hace la sincronizacion. Contra el conjunto EXPANDIDO dejaria pasar una cuenta cuyo tenant directo es un ancestro, la de un administrador. Dos, una cuenta que ya no existe tambien se rechaza. En el deprovision eso significa que no hay nada que borrar, aqui significa que un accountId colgado no puede probar su procedencia.

Estado medido de las pruebas ahora mismo, comando declarado acotado a esos dos ficheros, 70 de 70 en verde.

BLOQUEO DE ENTORNO QUE PARA EL CRITERIO 4, Y CON EL, EL INTENTO ENTERO.

El criterio 4 exige acotar por tenant las relaciones cargadas en eager. Eso vive en el decorador TenantConstraint, que esta en packages barra core-back. El codigo esta escrito y sus propias pruebas pasan. Lo que no se puede es VERIFICARLO desde el backend.

Causa, medida y no deducida. backend resuelve el paquete core-back por su punto de entrada publicado, o sea por dist, y la configuracion de jest del backend NO tiene ningun mapeo a src para ese paquete. Lo comprobe leyendo el bloque moduleNameMapper entero de backend barra package.json, que mapea @api, @app, @aurora, @bridges y @config, y nada mas. Por tanto el backend compila contra el dist, que es anterior a mi cambio. El error exacto que devuelve el comando de prueba declarado es TS2353, Object literal may only specify known properties, and tenantRelations does not exist in type TenantConstraintOptions, sobre business-partner-portal-find-business-partner-by-id.controller.ts linea 40.

El arreglo es un comando, pnpm --filter arroba aurorajs.dev barra core-back build, cuyo script es rimraf dist y tsc. El carril frontier NO lo concede. Lei frontier.settings.json entero. Concede pnpm cli:build para el generador, pnpm --filter asterisco test, prettier --check, tsc --noEmit y los db dos puntos. Ninguna de esas formas EMITE. tsc --noEmit type-checkea pero no escribe dist. Lo intente yo mismo y el permiso lo denego.

Conclusion. NINGUNA tarea que cambie un paquete de packages barra y necesite que backend o frontend compilen contra ese cambio es ejecutable en el carril frontier hoy. Es el mismo genero de defecto que el PATH del intento 1, y bloquea por si solo el comando de prueba declarado, asi que ningun cierre puede pasar.

LO QUE QUEDA ESCRITO Y SIN VERIFICAR, para que el reintento no lo rehaga.

En packages barra core-back, TenantConstraint gana dos opciones OPCIONALES, queryStatementIndex y tenantRelations, esta ultima una lista de relacion mas targetProperty mas isArray mas nullable. Una relacion se acota solo si el endpoint la DECLARA Y el llamante la PIDE, asi que la forma de la respuesta la sigue decidiendo el llamante. La conjuncion se construye a mano y el where absorbido se quita del query statement, para que la fusion profunda de aguas abajo, que combina arrays POR INDICE, no empalme el and del llamante con el del servidor. Hay ademas una guarda que falla CERRADA si queryStatementIndex apunta a algo que no es un query statement, porque en caso contrario la relacion se quedaria sin acotar en silencio. Pruebas del paquete, 974 de 974 en verde, con 25 casos del decorador de los que 9 se vieron fallar antes del arreglo.

En backend, sin compilar. Los ocho ficheros de transporte de las cuatro lecturas de business-partner reciben la cuenta y la declaracion, acotando la raiz y la relacion contacts, y sus cuatro handlers reciben la cuenta. Los doce ficheros de transporte de las SEIS lecturas de partner-contact reciben la declaracion espejo de la arista businessPartner. Eran seis, no cuatro, la propuesta partia de un inventario incompleto. El YAML de business-partner se queda en hasTenant false a proposito, con el motivo escrito en el propio fichero.

HALLAZGO ABIERTO, para decidir antes del reintento. Los endpoints de ESCRITURA de partner-contact tambien aceptan un constraint del cliente y ninguno declara relaciones, asi que un llamante puede pedir relations businessPartner ahi y leer un partner ajeno en el valor de retorno de la mutacion. Misma forma de fuga, superficie distinta, cinco endpoints por dos transportes. No lo he tocado, para no ampliar mas una superficie que nadie puede compilar en este carril.

Criterios 3, 4 y 5 sin tildar. El 3 y el 4 necesitan pruebas de aceptacion que arrancan la aplicacion entera, asi que caen por el mismo error de compilacion. El 5, la revision de seguridad, no se ejecuta sobre un arbol que no compila.

SESIÓN SUPERVISADA DEL 2026-09-16. DECISIÓN FUNCIONAL: LA SEGUNDA VULNERABILIDAD NO EXISTE, Y EL CRITERIO 4 SALE DE LA TAREA.

business-partner es un catálogo común a toda la holding, con hasTenant false por diseño. Su tenantId es la clave 1:1 con el IamTenant que el partner amplía, no una columna de acotado. Los empleados del back-office ven todos los partners y, a través de la relación contacts, sus contactos. Filtrar por sociedad es una decisión de interfaz, no una frontera de seguridad. El portal de proveedores llega a sus datos solo por los endpoints con sufijo -tenant, que sí acotan por tenant, y el rol de contacto del portal solo tiene permisos sobre esos endpoints. Leer contactos por relations desde los endpoints estándar es el comportamiento buscado. Regla de oro del proyecto, en la sección Philosophy del CLAUDE.md raíz, PR 238: el YAML declara y el framework no infiere.

Por eso se revirtió todo el acotado de relaciones: las opciones tenantRelations y queryStatementIndex de TenantConstraint en core-back, los decoradores manuales de las cuatro lecturas de business-partner, las declaraciones espejo de partner-contact, la cuenta añadida a los handlers de lectura de business-partner y las pruebas 6.2 y 6.3. El cambio de OpenSpec se reduce a la toma de cuenta. Los hallazgos HIGH-1 y HIGH-2 de la revisión de seguridad caen con la misma decisión: son comportamiento por diseño del back-office.

Estado medido tras la reversión: backend compila; core-back 962 de 962; unitarias del backend 2576 de 2576; aceptación de business-partner-portal 43 de 43. Los criterios 1, 2 y 3 están implementados y probados. Las tres pruebas clave se verificaron por mutación: fallan al quitar su arreglo.

PENDIENTE: revisión de seguridad y judgment-day sobre la superficie que queda; decidir el hallazgo MEDIUM-1, el desaprovisionamiento solo compara el cliente OAuth y no el tenant; y tres observaciones de arquitectura para comentar con el humano.

CIERRE DE LA SESIÓN SUPERVISADA DEL 2026-09-16, CON EVIDENCIA POR CRITERIO.

Criterio 1. El update bulk de partner-contact rechaza accountId, isUser, isPrincipal y tenantId por presencia de la clave, con ConflictException y la clave provisioningOwnedPropertyBulkNotAllowed, que nombra la propiedad. tenantId se añadió por decisión del humano: es el ancla de la comprobación de procedencia y solo se mueve por el update individual. Fichero business-partner-portal-update-partner-contacts.handler.ts, prueba unitaria con un caso por propiedad que comprueba también el nombre en el error.

Criterio 2. assertAccountProvenance en el servicio de aprovisionamiento compara el cliente OAuth y la pertenencia DIRECTA de la cuenta al tenant persistido del contacto, justo antes de la única llamada a syncAccount. Pruebas unitarias separadas para cliente ajeno, tenant ajeno y cuenta inexistente.

Criterio 3. Escenario 8 de business-partner-portal-iam-provisioning.e2e-spec.ts. Paso uno, el bulk rechaza accountId y la fila queda con account_id nulo. Paso dos, con el accountId envenenado a mano, el update individual con password se rechaza con foreignAccountNotAllowed; la víctima guarda un hash bcrypt real, el hash no cambia, la contraseña original sigue validando con bcrypt.compareSync igual que el login y la del atacante no valida. Verificado por mutación: las tres pruebas clave fallan al quitar su arreglo.

Criterio 4. Revisión de seguridad en contexto fresco sobre la superficie reducida: ningún hallazgo alto ni medio. Un LOW sobre el desaprovisionamiento, que solo compara el cliente OAuth, queda ACEPTADO por el humano: borrar un contacto borra su usuario y su cuenta. El INFO sobre tenantId en bulk se cerró.

judgment-day con dos jueces. Ronda 1, los dos coincidieron en que la prueba no demostraba que la víctima sigue autenticándose, y el juez B señaló que la propuesta no declaraba la extensión de la fila 9 de BR-BPP-005. Ambos verificados y corregidos. Ronda 2, un juez sobre el delta encontró que la palabra derogation en la línea de BR-BPP-005 hacía que promote.ts la clasificara como deroga; verificado reproduciendo la lógica de clasificación, corregido y medido otra vez: ahora la clasifica como extiende. JUDGMENT APPROVED.

Estado final medido: backend compila; unitarias 2577 de 2577; aceptación de business-partner-portal 43 de 43; prettier limpio sobre el diff; openspec validate estricto válido. El lint completo de barrels falla en un fichero del frontend ajeno a este diff, anterior a la rama.

PENDIENTE TRAS EL MERGE: archivar el cambio de OpenSpec y ejecutar business-rules promote; la acción extiende de BR-BPP-005 exige añadir a mano a la fila 9 las cuatro propiedades y la clave provisioningOwnedPropertyBulkNotAllowed.

PR abierta: https://github.com/avvale/aurora-catalyst/pull/239, rama task/T-94. El espejo del packager se regeneró antes del push y no produjo cambios.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Blocked (needs-guidance)
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: respuesta a Blocked
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-94/intento-3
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

created: 2026-09-16 06:25
---
needs-guidance
## status: needs-guidance

**T-94 entrega los criterios 1 y 2. El criterio 4 queda escrito pero no verificable, y eso para el intento.**

### Lo cerrado y probado

**Criterio 1.** El update bulk de `partner-contact` rechaza `accountId`, `isUser` e `isPrincipal`, con el mismo `ConflictException` que ya usaba para `businessPartnerId`. Antes del arreglo, 5 pruebas fallaban con `Resolved to value: []`: el payload se aceptaba. Ahora 8 de 8 en verde.

`readOnly` no servía, y lo medí antes de descartarlo. Vale para `accountId`, pero `isUser` es la señal que el cliente **debe** mandar para pedir acceso al portal, e `isPrincipal` es un campo de negocio editable. Un remedio que cierra un campo y rompe dos funciones no es un remedio.

**Criterio 2.** El servicio de aprovisionamiento comprueba la procedencia antes de sincronizar. Compara el cliente OAuth y la pertenencia directa de tenant. Antes, 3 pruebas fallaban porque la sincronización pasaba. Ahora 62 de 62 en verde.

Un matiz que la propuesta no previó: la comparación usa el tenant **persistido** del contacto, no el efectivo. Contra el efectivo rechazaría todo re-parentado legítimo.

### El bloqueo

El criterio 4 vive en el decorador `TenantConstraint`, dentro de `packages/core-back`. El código está escrito y sus 974 pruebas pasan. Pero `backend` compila contra el **dist** de ese paquete, y su `moduleNameMapper` no tiene ningún mapeo a `src`. Lo verifiqué leyendo el bloque entero.

El comando de prueba declarado falla así:

```
TS2353: 'tenantRelations' does not exist in type 'TenantConstraintOptions'
```

El arreglo es un comando: `pnpm --filter @aurorajs.dev/core-back build`. **El carril frontier no lo concede.** Leí `frontier.settings.json` entero: concede `cli:build` para el generador, `test`, `prettier --check`, `tsc --noEmit` y los `db:`. Ninguna forma emite. Lo intenté y el permiso lo denegó.

Ninguna tarea que cambie un paquete de `packages/` y necesite que `backend` compile contra ese cambio es ejecutable hoy en este carril. Es el mismo género de defecto que el `PATH` del intento 1.

### La pregunta

¿Concedes en el carril frontier una regla de build para los paquetes del workspace, o prefieres que el criterio 4 se resuelva sin tocar `core-back`?

**Mi hipótesis: concede la regla.** La alternativa exige una primitiva nueva dentro de `backend/src/`, duplicando un mecanismo del framework en la aplicación. Eso es una decisión arquitectónica que necesita tu consentimiento, así que tampoco la puedo tomar yo. Además la regla desbloquea toda tarea futura sobre `packages/`, no solo esta.

Una forma acotada bastaría: `Bash(pnpm --filter * build)`.

### Un hallazgo que conviene decidir antes del reintento

Los endpoints de **escritura** de `partner-contact` también aceptan un `constraint` del cliente sin declarar relaciones. Un llamante puede pedir `relations: businessPartner` ahí y leer un partner ajeno en el retorno de la mutación. Misma fuga, otra superficie: 5 endpoints por 2 transportes. No lo toqué, para no ampliar una superficie que nadie puede compilar aquí.

### Resumen de habilidades

| Skill usada | Papel desempeñado |
| --- | --- |
| `catalyst-delegation` | Contratos de los cuatro sub-agentes |
| `openspec-propose` | Los cuatro artefactos del cambio |
| `openspec-apply-change` | Ejecución de las tareas 1.1 a 5.3 |
| `business-rules-guard` | Análisis BR-BPP-001 a 005 |
| `harness-rules-guard` | Declaración COMPLY de ocho reglas |
| `catalyst-field-schema` | Semántica de `readOnly` y `sanitizeRecord` |
| `catalyst-nestjs-primitives` | Extensión de `TenantConstraint` |
| `catalyst-query-dsl` | Traducción de `relations` a Drizzle |
| `catalyst-backend-testing` | Forma de las pruebas red→green |

Rama: `task/T-94`. El código queda en el árbol para que el reintento no lo rehaga.
Rama: task/T-94
Log: .backlog/.dispatch/T-94/intento-3/run.log
Se agotaron los 3 intentos de dispatch; revisa el fallo manualmente, no se reintentará solo.
---

created: 2026-09-16 06:44
---
Respuesta al bloqueo del intento 3. No concedo por ahora la regla de build en el carril frontier, y tampoco muevo el criterio 4 fuera de core-back: el diseno de tocar TenantConstraint es el correcto y no se toca. La tarea pasa a via supervisada. En sesion interactiva el comando pnpm --filter arroba aurorajs.dev barra core-back build si esta permitido, asi que el bloqueo desaparece sin cambiar nada del carril. Se continua sobre la misma rama task slash T-94, con el codigo del intento 3 ya commiteado. El hallazgo abierto sobre los endpoints de escritura de partner-contact no entra aqui: sera tarea propia con ref a T-94. La carencia del carril frontier queda registrada aparte para decidirla en frio.
---

created: 2026-09-16 20:46
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
