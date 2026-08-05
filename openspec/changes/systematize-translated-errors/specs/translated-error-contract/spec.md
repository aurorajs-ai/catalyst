## ADDED Requirements

### Requirement: Forma del cuerpo de un error traducido

Todo error del backend que transporte una clave i18n MUST llevar en su cuerpo `statusCode`, `message`, `translation` y, cuando la clave tenga interpolaciones, `params`. El `statusCode` del cuerpo MUST coincidir con el status HTTP real de la excepción. `statusCode` es una precondición del transporte, no metadato opcional: `HttpException` copia el objeto del cuerpo verbatim sin rellenarlo, el driver de Apollo sólo publica `extensions.originalError` cuando `response.statusCode` es truthy, y el gate del frontend descarta el error cuando `typeof statusCode !== 'number'`. `message` es la vía de degradación obligatoria: `HttpException.initMessage` sólo lee `response.message`, así que sin él `exception.message` degrada al nombre de la clase troceado tanto en el log del servidor como en el `GraphQLError` publicado y en el cuerpo REST del mismo handler. El nombre del campo de interpolaciones MUST ser `params`; `placeholders` MUST NOT aparecer en ningún cuerpo, porque ningún consumidor del repositorio lo lee.

#### Scenario: Cuerpo completo llega al cliente

- **WHEN** un handler lanza un error traducido con `statusCode`, `message`, `translation` y `params`
- **THEN** el driver de GraphQL publica el cuerpo íntegro en `extensions.originalError`
- **AND** el gate `hasOriginalError` del frontend lo acepta y el error produce un toast

#### Scenario: Cuerpo sin statusCode no llega

- **WHEN** un cuerpo con `translation` omite `statusCode`
- **THEN** el driver de GraphQL no publica `extensions.originalError`
- **AND** el frontend descarta el error y no se muestra ningún mensaje al usuario

#### Scenario: El statusCode del cuerpo no puede divergir del status de la excepción

- **WHEN** se inspecciona cualquier cuerpo de error traducido del backend
- **THEN** su `statusCode` es igual al status HTTP que devuelve `exception.getStatus()`
- **AND** no existe ningún cuerpo que declare un `statusCode` distinto del status de su propia excepción

#### Scenario: params, nunca placeholders

- **WHEN** se inspecciona cualquier cuerpo de error traducido del backend
- **THEN** las interpolaciones viajan en `params`
- **AND** ningún cuerpo declara `placeholders`

### Requirement: Mecanismo único de construcción del cuerpo

El backend SHALL construir todo cuerpo de error traducido mediante una única fábrica publicada por `@aurorajs.dev/core-back`, cuyo único dato de entrada de status es un `HttpStatus`. La fábrica SHALL derivar de ese status tres cosas — la clase de excepción concreta que instancia, el `statusCode` del cuerpo y el campo `error` (reason phrase) — de modo que cuerpo y transporte no puedan divergir. La fábrica SHALL devolver la excepción en lugar de lanzarla, para que el `throw` permanezca explícito en el punto de llamada y para que los mappers que devuelven una excepción sigan siendo expresables. La excepción devuelta MUST ser una instancia de la subclase estándar de NestJS correspondiente al status, preservando `instanceof` para el código que lo narrowea y para los tests existentes. El tipo del detalle MUST NOT admitir un campo `placeholders`, de forma que su uso sea un error de compilación y no una convención escrita. Los status soportados SHALL formar un conjunto cerrado declarado en un mapa: un status no mapeado MUST fallar en compilación en lugar de degradar a una excepción genérica.

#### Scenario: El status es el único dato de entrada

- **WHEN** se construye un error traducido con status `HttpStatus.CONFLICT`
- **THEN** la excepción devuelta es un `ConflictException`
- **AND** su cuerpo declara `statusCode: 409` y `error: 'Conflict'`

#### Scenario: instanceof se preserva

- **WHEN** se construye un error traducido con status `HttpStatus.NOT_FOUND`
- **THEN** la excepción devuelta satisface `instanceof NotFoundException`

#### Scenario: message alimenta exception.message

- **WHEN** se construye un error traducido con un `message` dado
- **THEN** `exception.message` es ese mensaje, no el nombre de la clase troceado

#### Scenario: placeholders no compila

- **WHEN** un punto de llamada pasa un literal de objeto con la clave `placeholders`
- **THEN** la compilación de TypeScript falla por propiedad excedente

#### Scenario: Status no mapeado no compila

- **WHEN** un punto de llamada solicita un status que el mapa no declara
- **THEN** la compilación de TypeScript falla en lugar de producir una excepción genérica

### Requirement: Convención de nombres de la clave i18n de error

Toda clave `translation` de un error de bounded context SHALL tener la forma `<bc-kebab>.error.<camelCase>`, donde `<bc-kebab>` es el nombre del bounded context en kebab-case y coincide exactamente con el nombre del directorio bajo `frontend/public/i18n/`. El primer segmento de la clave es el alias de scope de Transloco, y la configuración del panel fija `scopes: { keepCasing: true }`, por lo que un primer segmento en camelCase referencia un scope que no existe y la clave MUST NOT usarlo. Esta convención es la misma que ya fija `field-schema-generator` para las claves derivadas del `FieldSchema`. Una clave global no ligada a un bounded context SHALL vivir en el bundle raíz `frontend/public/i18n/<lang>.json` y su primer segmento MUST resolver contra ese bundle.

#### Scenario: Bounded context con guion preserva el kebab-case

- **WHEN** el bounded context es `gap-finder`
- **THEN** sus claves de error empiezan por `gap-finder.error.`
- **AND** no existe ninguna clave que empiece por `gapFinder.error.`

#### Scenario: El primer segmento es un directorio real

- **WHEN** se inspecciona cualquier clave de error de bounded context lanzada por el backend
- **THEN** su primer segmento corresponde a un directorio existente bajo `frontend/public/i18n/`

#### Scenario: Clave global en el bundle raíz

- **WHEN** el error lo emite el framework y su clave no pertenece a ningún bounded context
- **THEN** la clave resuelve contra `frontend/public/i18n/<lang>.json`, no contra un directorio de scope

### Requirement: La clave i18n de todo error lanzado existe en los bundles del frontend

Toda clave `translation` lanzada por el backend MUST existir en `en.json` y en `es.json` del bundle que le corresponde. La clave se resuelve CLIENT-side por Transloco desde `frontend/public/i18n/`, nunca desde `backend/src/i18n/` — ese árbol alimenta a `nestjs-i18n` para las plantillas de correo y no participa en el pipeline de errores. Una clave que el backend lanza y el frontend no tiene degrada el toast a la clave cruda, que es un mensaje ilegible para el usuario; por eso el catálogo del frontend es la mitad portante del contrato y no documentación complementaria.

#### Scenario: Clave presente en los dos idiomas

- **WHEN** un handler lanza un error con la clave `tools.error.migrationUpScriptMissing`
- **THEN** esa clave existe en `frontend/public/i18n/tools/en.json`
- **AND** existe en `frontend/public/i18n/tools/es.json`

#### Scenario: Clave ausente en un solo idioma

- **WHEN** una clave lanzada por el backend existe en `en.json` pero no en `es.json`
- **THEN** el contrato se considera incumplido, igual que si faltase en los dos

### Requirement: Guard estático del contrato en integración continua

El repositorio SHALL incluir un test estático que escanee las fuentes del backend y falle cuando un cuerpo de error traducido incumpla el contrato. El guard MUST verificar tres cosas por cada cuerpo con clave `translation`: que el cuerpo lleva `statusCode`, que no usa `placeholders`, y que su clave resuelve en `en.json` y en `es.json` del bundle correspondiente exigiendo que el primer segmento sea un directorio real. La verificación de existencia de la clave cruza la frontera entre workspaces — productor en el backend, consumidor en los assets del frontend — por lo que el guard SHALL vivir en el tooling de repositorio y no dentro de un workspace, y MUST NOT delegarse a una regla de lint, que no puede leer los bundles del otro workspace. El filtro de rutas del workflow que lo ejecuta MUST incluir las fuentes del backend y los bundles i18n del frontend: un guard que no se dispara ante el cambio que puede romperlo produce confianza falsa.

#### Scenario: Cuerpo nuevo sin statusCode falla en CI

- **WHEN** un pull request añade un cuerpo con `translation` y sin `statusCode`
- **THEN** el guard falla y el workflow queda en rojo

#### Scenario: Clave nueva sin entrada en los bundles falla en CI

- **WHEN** un pull request añade un cuerpo con una clave `translation` que no existe en los bundles del frontend
- **THEN** el guard falla y el workflow queda en rojo

#### Scenario: Cambio sólo en el backend dispara el guard

- **WHEN** un pull request modifica únicamente ficheros bajo `backend/src/`
- **THEN** el workflow que ejecuta el guard se dispara por su filtro de rutas

#### Scenario: Renombrar una clave del bundle falla en CI

- **WHEN** un pull request renombra una clave en `frontend/public/i18n/<bc>/es.json` que el backend sigue lanzando
- **THEN** el guard falla, en lugar de degradar el toast a la clave cruda en silencio

### Requirement: El mecanismo y su guard se envían en el scaffold generado

La fábrica y el guard SHALL estar disponibles en toda aplicación generada por el CLI de Catalyst. La fábrica SHALL publicarse en `@aurorajs.dev/core-back`, de modo que una app generada la consuma por el barrel público que ya usa. El guard SHALL incluirse en los globs que el packager copia al scaffold, junto con el script npm que lo ejecuta, de modo que la app generada herede el invariante en vez de poder reintroducirlo. Una lista de globs del packager MUST estar representada en el filtro de rutas del workflow de drift del scaffold, para que el mirror committeado no pueda quedar obsoleto en silencio.

#### Scenario: App generada dispone de la fábrica

- **WHEN** se genera una aplicación nueva con el CLI
- **THEN** su backend puede construir errores traducidos importando la fábrica desde `@aurorajs.dev/core-back`

#### Scenario: App generada hereda el guard

- **WHEN** se genera una aplicación nueva con el CLI
- **THEN** el scaffold incluye el test de contrato y el script npm que lo ejecuta
