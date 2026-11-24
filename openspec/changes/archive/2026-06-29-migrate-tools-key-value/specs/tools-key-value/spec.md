## ADDED Requirements

### Requirement: CRUD estándar del aggregate key-value

El BC `tools` MUST exponer el aggregate `key-value` con el CRUD estándar (create, find, find-by-id, paginate, delete) generado desde `blueprint/tools/key-value.aurora.yaml`, registrado en `@api/tools/tools.module.ts` por barrel-and-spread (HR-MODULES-001) y con los archivos generados marcados `@aurora-catalyst-generated` y editables (HR-CODEGEN-001).

#### Scenario: Módulo generado y registrado

- **WHEN** se inspecciona el backend tras `catalyst generate back module --name=tools/key-value`
- **THEN** existen `@api/tools/key-value/**` (controllers, resolvers, dto, graphql, barrel) y `@app/tools/key-value/**` (application/<op> con handlers + services, domain field-schema, infrastructure/sequelize model + repo, barrel), y `@api/tools/tools.module.ts` los registra por barrel-and-spread sin crear un shadow module

#### Scenario: Listado vía data-table

- **WHEN** un usuario abre el listado de key-value en el panel
- **THEN** la vista renderiza una data-table con las columnas del aggregate (key, type, isCached, isActive, description), con sort/filter/search/export según la configuración generada

### Requirement: Lectura de configuración cache-first

La API `getKeyValue(key)` MUST leer cache-first — comprobar la caché primero, ir a la base de datos en caso de miss, y repoblar la caché cuando el registro tenga `isCached: true`. Esto corrige el bug legacy donde `getKeyValue` nunca leía de caché.

#### Scenario: Hit de caché evita la base de datos

- **WHEN** se invoca `getKeyValue('app.feature.enabled')` y la clave ya está en caché
- **THEN** el valor se devuelve desde la caché sin consultar la base de datos

#### Scenario: Miss de caché con registro cacheable repobla la caché

- **WHEN** se invoca `getKeyValue('app.feature.enabled')`, la clave NO está en caché, y el registro en base de datos tiene `isCached: true`
- **THEN** el valor se lee de la base de datos, se devuelve al llamante, y se escribe en la caché para lecturas posteriores

#### Scenario: Miss de caché con registro no cacheable no repobla

- **WHEN** se invoca `getKeyValue('app.temp.value')`, la clave NO está en caché, y el registro tiene `isCached: false`
- **THEN** el valor se lee de la base de datos y se devuelve, pero NO se escribe en la caché

### Requirement: La lectura de configuración honra isActive

La API `getKeyValue(key)` MUST devolver únicamente valores cuyo registro tenga `isActive: true`. Un registro con `isActive: false` MUST tratarse como ausente. Esto corrige el bug legacy donde la ruta de lectura ignoraba `isActive`.

#### Scenario: Registro inactivo se trata como ausente

- **WHEN** se invoca `getKeyValue('app.deprecated.flag')` y el registro existe pero tiene `isActive: false`
- **THEN** la API trata la clave como no encontrada (no devuelve el valor inactivo)

### Requirement: Parse del valor por tipo en lectura

La API `getKeyValue(key)` MUST parsear el `value` (almacenado como texto) según el `type` del registro antes de devolverlo: BOOLEAN a booleano, NUMBER a número, OBJECT y ARRAY a JSON parseado, SECRET a su valor descifrado, STRING a cadena, y DATE / TIME / TIMESTAMP a su representación temporal apropiada. Esto corrige el bug legacy donde DATE / TIME / TIMESTAMP devolvían `undefined`.

#### Scenario: BOOLEAN se parsea a booleano

- **WHEN** se lee una clave con `type: BOOLEAN` y `value: "true"`
- **THEN** la API devuelve el booleano `true`, no la cadena `"true"`

#### Scenario: OBJECT se parsea a JSON

- **WHEN** se lee una clave con `type: OBJECT` y `value` con un JSON serializado
- **THEN** la API devuelve el objeto parseado, no la cadena JSON

#### Scenario: DATE / TIME / TIMESTAMP se parsean (fix del undefined legacy)

- **WHEN** se lee una clave con `type: DATE`, `type: TIME` o `type: TIMESTAMP`
- **THEN** la API devuelve la representación temporal apropiada, NUNCA `undefined`

#### Scenario: Tipo no contemplado falla ruidosamente

- **WHEN** la ruta de parse encuentra un `type` fuera del enum esperado
- **THEN** lanza un error explícito en lugar de devolver `undefined` silenciosamente

### Requirement: Cifrado de SECRET vía EncryptedValueObject

Los valores con `type: SECRET` MUST cifrarse al escribir y descifrarse al leer usando `EncryptedValueObject` de `@aurorajs.dev/core-back` como mecanismo canónico (que envuelve `Crypt.encryptWithAuroraPublicKey` / `decryptWithAuroraPrivateKey`), NO llamadas manuales a `Crypt` dispersas en los handlers. El cifrado MUST mantenerse coherente cuando `type` y `value` cambian juntos en una actualización, corrigiendo el caso borde del legacy.

#### Scenario: SECRET se cifra al escribir

- **WHEN** se persiste una clave con `type: SECRET` y un `value` en claro
- **THEN** el `value` almacenado en base de datos queda cifrado vía `EncryptedValueObject`, no en claro

#### Scenario: SECRET se descifra al leer

- **WHEN** se invoca `getKeyValue` sobre una clave con `type: SECRET`
- **THEN** la API devuelve el valor descifrado en claro al llamante

#### Scenario: Update que cambia type y value a la vez mantiene el cifrado correcto

- **WHEN** una actualización cambia el `type` a SECRET y el `value` en la misma operación
- **THEN** el `value` resultante queda correctamente cifrado, sin el caso borde del legacy que dejaba el valor sin cifrar o doblemente procesado

### Requirement: Escritura de configuración vía setKeyValue

La API `setKeyValue(key, value, type)` MUST persistir el valor aplicando el cifrado correspondiente al tipo (cifrando si `type: SECRET`) y MUST mantener la caché coherente con el valor escrito cuando el registro sea cacheable.

#### Scenario: setKeyValue persiste y mantiene la caché coherente

- **WHEN** se invoca `setKeyValue('app.feature.enabled', true, 'BOOLEAN')` sobre un registro `isCached: true`
- **THEN** el valor se persiste serializado y la caché refleja el nuevo valor (sin servir un valor obsoleto en la siguiente lectura)

### Requirement: API de configuración cross-BC expuesta por port

La API de configuración (`getKeyValue` / `setKeyValue`) MUST exponerse como un port con su adapter en `@bridges/tools/key-value/` (HR-BRIDGES-001), de modo que cualquier consumidor cross-BC se cablee al token del port y nunca a la clase concreta del servicio (HR-PORTS-001). El contrato del port MUST exponer la shape mínima que un consumidor necesita, sin filtrar el modelo interno del aggregate.

#### Scenario: Port y adapter viven en @bridges

- **WHEN** se inspecciona el backend
- **THEN** existe `@bridges/tools/key-value/ports/` con la interface del contrato + el token DI, y `@bridges/tools/key-value/adapters/` con el adapter que lo implementa, sin que ningún `@app/<bc>` importe `@app/tools` directamente

#### Scenario: Bridge wirea token a adapter por useExisting

- **WHEN** se inspecciona el registro del bridge
- **THEN** el provider vincula el token del port al adapter vía `useExisting` (una sola instancia singleton), y el módulo exporta solo el token/adapter, nunca el servicio interno completo

### Requirement: detailMode view para el form rico

El aggregate `key-value` MUST declarar `front.detailMode: view` en su schema para que el detalle se renderice como ruta full-page, dando espacio a los editores ricos por tipo. NO MUST usar `dialog`.

#### Scenario: Schema declara detailMode view

- **WHEN** se inspecciona `blueprint/tools/key-value.aurora.yaml`
- **THEN** `front.detailMode` es `view`, y el detalle generado se monta en una ruta full-page, no en un dialog overlay

### Requirement: Form rico con editor de value por tipo

El componente de form (`*-form.component.ts`) MUST renderizar el control del campo `value` de forma distinta según el `type` seleccionado: editor JSON con validación para OBJECT y ARRAY, switch/toggle para BOOLEAN, input numérico para NUMBER, date picker para DATE, time picker para TIME, datetime para TIMESTAMP, input de password con reveal para SECRET, y texto para STRING.

#### Scenario: BOOLEAN renderiza un switch

- **WHEN** el usuario selecciona `type: BOOLEAN` en el form
- **THEN** el control de `value` se renderiza como un switch/toggle, no como un input de texto

#### Scenario: OBJECT renderiza un editor JSON con validación

- **WHEN** el usuario selecciona `type: OBJECT` o `type: ARRAY`
- **THEN** el control de `value` se renderiza como un editor JSON que valida la sintaxis e impide guardar JSON inválido

#### Scenario: SECRET renderiza password con reveal

- **WHEN** el usuario selecciona `type: SECRET`
- **THEN** el control de `value` se renderiza como un input de password con opción de revelar el contenido

#### Scenario: DATE / TIME / TIMESTAMP renderizan pickers apropiados

- **WHEN** el usuario selecciona `type: DATE`, `type: TIME` o `type: TIMESTAMP`
- **THEN** el control de `value` se renderiza como date picker, time picker o datetime picker respectivamente

### Requirement: Selector de type con opciones i18n

El selector del campo `type` en el form MUST mostrar las opciones traducidas vía i18n, no las cadenas crudas del enum. Esto corrige el legacy que hardcodeaba los valores del enum.

#### Scenario: Opciones del selector traducidas

- **WHEN** se abre el selector de `type` en el form
- **THEN** cada opción muestra su etiqueta traducida (resuelta desde `public/i18n/tools/{en,es}.json`), no la cadena cruda del enum como `"OBJECT"` o `"SECRET"`
