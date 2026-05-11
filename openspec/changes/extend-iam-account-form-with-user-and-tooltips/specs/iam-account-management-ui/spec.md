## ADDED Requirements

### Requirement: Form combinado por tipo de cuenta

El form de `iam/account` SHALL renderizar dos bloques: un bloque ACCOUNT siempre visible y un bloque USUARIO visible solo cuando el control `type` tiene valor `USER`. El control `username` MUST permanecer en un único `formControlName` y MUST renderizarse dentro del bloque ACCOUNT cuando `type === 'SERVICE'` y dentro del bloque USUARIO cuando `type === 'USER'`, mediante `@if` mutuamente excluyente.

#### Scenario: Selección de tipo USER muestra bloque usuario y reposiciona username

- **WHEN** el usuario abre el form en modo NEW y selecciona `Usuario` en el campo `Tipo`
- **THEN** el bloque USUARIO aparece con los campos `Nombre*`, `Apellidos*`, `Usuario*`, `Idioma`, `Contraseña`, `Repetir contraseña*`, y el campo `Usuario*` ya no aparece en el bloque ACCOUNT

#### Scenario: Selección de tipo SERVICE muestra username en bloque account

- **WHEN** el usuario abre el form en modo NEW y selecciona `Servicio` en el campo `Tipo`
- **THEN** el campo `Usuario*` aparece dentro del bloque ACCOUNT y el bloque USUARIO no se renderiza

#### Scenario: Cambio de tipo en NEW limpia y reaplica validators

- **WHEN** el usuario tiene tipo `USER` con datos en `Nombre`, `Apellidos`, `Contraseña` y cambia el tipo a `SERVICE`
- **THEN** los validators required de `name`, `surname`, `password`, `repeatPassword` se eliminan, los controles del bloque USUARIO se ocultan, y el form puede revalidarse sin esos campos

### Requirement: Tipo inmutable en modo edición

El control `type` MUST estar deshabilitado cuando el form se abre en modo `edit`. El campo deshabilitado SHALL aparecer renderizado pero no interactivo, y su valor MUST excluirse del payload enviado al servidor en operaciones de update.

#### Scenario: Tipo no editable al editar cuenta existente

- **WHEN** el usuario abre el form en modo `edit` para una cuenta con `type === 'USER'`
- **THEN** el selector de tipo muestra `Usuario` pero está deshabilitado, y al guardar cambios el payload de la mutación no incluye el campo `type`

### Requirement: Validación async de unicidad de email y username

Los controles `email` y `username` SHALL declarar `updateOn: 'blur'` y registrar async validators que consultan respectivamente `iam/account/check-unique-email` y `iam/account/check-unique-username`. La lógica MUST devolver `null` cuando la API responde que el valor está disponible, y `{ uniqueEmail: true }` o `{ uniqueUsername: true }` cuando la API responde que está tomado. En modo edición las llamadas MUST incluir el valor original como `avoidEmails` o `avoidUsernames` para que el backend ignore el propio registro. Errores de red MUST devolver `null` (no bloquear) y registrarse en consola.

#### Scenario: Email único en NEW

- **WHEN** el usuario escribe `nuevo@example.com` en el campo email y pierde foco
- **THEN** se dispara la query `iamCheckUniqueEmailAccount` con `{ email: 'nuevo@example.com', avoidEmails: [] }`, el ícono suffix muestra spinner mientras está PENDING y check verde cuando termina sin error

#### Scenario: Email duplicado en NEW

- **WHEN** el usuario escribe `existente@example.com` en el campo email y la API responde que está tomado
- **THEN** el control queda inválido con `{ uniqueEmail: true }`, el ícono suffix muestra exclamación, y el mensaje localizado de email duplicado aparece como `hlm-field-error`

#### Scenario: Email original en EDIT no se marca como duplicado

- **WHEN** el usuario abre el form en modo edit con `email = 'usuario@empresa.com'` y guarda sin modificarlo
- **THEN** la query async se llama con `avoidEmails: ['usuario@empresa.com']` y el control permanece válido

#### Scenario: Fallo de red no bloquea el form

- **WHEN** la API `check-unique-email` devuelve un error de red
- **THEN** el async validator devuelve `null`, el control se marca como válido y el form puede enviarse

### Requirement: Bloque password con confirmación, generador y toggle

Cuando `type === 'USER'` y modo `new`, los controles `password` y `repeatPassword` MUST aplicar los siguientes validators:

- `password`: required, minLength 8, maxLength 30, validator de complejidad que requiere al menos un dígito, un carácter especial, una minúscula y una mayúscula.
- `repeatPassword`: required, maxLength 30, match validator contra `password` que se reevalúa cuando `password` cambia.

En modo `edit` los mismos controles MUST aplicar los validators de complejidad y match pero SIN required (vacío equivale a "no cambiar la contraseña"). El bloque MUST incluir un botón "Generar contraseña" que invoca `createPassword` con configuración fija (length 10, numbers, symbols, lowercase, uppercase, exclude predefinido, strict) y setea ambos controles. El bloque MUST incluir un botón toggle que alterna el `type` del input entre `password` y `text`.

#### Scenario: Password cumple reglas en NEW

- **WHEN** el usuario escribe `Abc12345!` en el campo password
- **THEN** los validators de complejidad devuelven null, el medidor de fortaleza marca todas las reglas como cumplidas, el control es válido

#### Scenario: Password no cumple regla de mayúscula

- **WHEN** el usuario escribe `abc12345!` en el campo password
- **THEN** el validator devuelve `{ passwordRule: { failed: ['upperCase'] } }`, el medidor de fortaleza marca la regla "mayúscula" como pendiente, el control es inválido

#### Scenario: RepeatPassword no coincide

- **WHEN** el usuario escribe `Abc12345!` en password y `Abc12345?` en repeatPassword
- **THEN** repeatPassword es inválido con `{ matchOther: true }`, el mensaje localizado aparece como `hlm-field-error`

#### Scenario: Edición de password en password sin tocar repeat

- **WHEN** el usuario en modo edit escribe `NuevoPass1!` en password sin modificar repeatPassword (vacío)
- **THEN** repeatPassword se marca inválido por el match validator hasta que el usuario lo rellene

#### Scenario: Generador de password rellena ambos campos

- **WHEN** el usuario hace click en el botón "Generar contraseña"
- **THEN** los controles `password` y `repeatPassword` reciben el mismo valor generado y ambos se marcan como dirty

#### Scenario: Toggle de visibilidad cambia type del input

- **WHEN** el usuario hace click en el botón toggle de visibilidad
- **THEN** el atributo `type` del input password alterna entre `password` y `text`, sin perder el valor introducido

### Requirement: Selector de cliente condicional

El campo `clientId` SHALL renderizarse solo en modo `new` y solo cuando la lista filtrada de clientes (filtrada por `grantType` según el tipo de cuenta seleccionado) tenga más de un elemento. Cuando la lista filtrada tenga exactamente un elemento, ese cliente MUST autoseleccionarse en el control y el campo SHALL ocultarse. La lista de clientes disponibles MUST cargarse desde el resolver con `where: { isActive: true }`. El filtro por tipo MUST mapear `USER → grantType: PASSWORD` y `SERVICE → grantType: CLIENT_CREDENTIALS`.

#### Scenario: Múltiples clientes activos para tipo USER

- **WHEN** el usuario selecciona tipo `USER` y hay tres clientes con `grantType === 'PASSWORD'` activos
- **THEN** el selector `Cliente` aparece con los tres clientes como opciones

#### Scenario: Un único cliente activo para tipo SERVICE

- **WHEN** el usuario selecciona tipo `SERVICE` y solo hay un cliente con `grantType === 'CLIENT_CREDENTIALS'` activo
- **THEN** el selector `Cliente` se oculta y el control `clientId` se establece automáticamente al id de ese cliente

#### Scenario: Cliente no se renderiza en modo edit

- **WHEN** el usuario abre el form en modo `edit` para una cuenta existente
- **THEN** el selector `Cliente` no se renderiza, independientemente del número de clientes disponibles

### Requirement: Tenants con autoselección y campos relacionados

El control `tenantIds` SHALL renderizarse solo cuando hay más de un tenant disponible. Cuando solo hay uno, ese tenant MUST autoseleccionarse en el control y el campo SHALL ocultarse junto al checkbox `Añadir tenants hijos`. Cuando hay múltiples tenants, el control MUST exponer multiselect con búsqueda local y el checkbox `Añadir tenants hijos` SHALL renderizarse adyacente.

#### Scenario: Multi-tenant disponible

- **WHEN** el resolver carga 5 tenants disponibles
- **THEN** el selector `Tenants*` aparece como multiselect, el checkbox `Añadir tenants hijos` aparece a su lado

#### Scenario: Single-tenant autoseleccionado

- **WHEN** el resolver carga exactamente 1 tenant
- **THEN** el selector `Tenants*` y el checkbox `Añadir tenants hijos` no se renderizan, el control `tenantIds` contiene `[<id-del-único-tenant>]`

### Requirement: Visibilidad condicional de tags y scopes por opciones

Los selectores `tags` y `scopes` SHALL renderizarse solo cuando sus respectivas listas de opciones tengan al menos un elemento. La lista de tags se obtiene del resolver. La lista de scopes deriva del cliente seleccionado: cuando `clientId` cambia, scopeOptions MUST actualizarse al `client.scopeOptions` del cliente elegido. En modo NEW sin cliente seleccionado, scopeOptions MUST ser un array vacío y el selector MUST estar oculto. En modo EDIT, scopeOptions MUST inicializarse desde `account.client.scopeOptions`.

#### Scenario: Sin tags configurados en el sistema

- **WHEN** el resolver devuelve un array vacío de tags
- **THEN** el selector `Tags` no se renderiza

#### Scenario: Cliente seleccionado expone scopes

- **WHEN** el usuario selecciona un cliente cuyo `scopeOptions` contiene tres entradas
- **THEN** el selector `Scopes` aparece con esas tres opciones disponibles

#### Scenario: Cambio de cliente actualiza scopes

- **WHEN** el usuario tenía cliente A seleccionado con dos scopeOptions y cambia a cliente B con cero scopeOptions
- **THEN** el selector `Scopes` se oculta y el valor del control `scopes` se vacía

### Requirement: iam/user UI standalone deshabilitada

La UI standalone del agregado `iam/user` (route `/iam/user`, navegación, list, form, detail, columns) SHALL eliminarse. La gestión de usuarios MUST realizarse exclusivamente a través del form combinado en `iam/account`. Los APIs backend del agregado `iam/user` permanecen intactos para usos programáticos. **BREAKING** para cualquier referencia previa a `/iam/user` desde links externos o navegación lateral.

#### Scenario: Navegación lateral sin entrada Usuarios

- **WHEN** el usuario expande el grupo `Iam` en la navegación
- **THEN** la entrada `Cuentas` aparece pero ninguna entrada `Usuarios` se renderiza

#### Scenario: Acceso directo a /iam/user

- **WHEN** un usuario navega manualmente a `/iam/user`
- **THEN** el router responde con la pantalla de "ruta no encontrada" o redirige al listado de cuentas (decisión menor a resolver en implementación)

### Requirement: Lista de cuentas con celdas compactas para relaciones

El listado de `iam/account` SHALL renderizar las columnas `tenants`, `tags` y `scopes` como celdas compactas que muestran un icono representativo, un badge con el count cuando hay items, y un tooltip con los nombres concatenados al pasar el cursor. Los iconos SHALL ser distintos por columna (tenants, tags, scopes). El listado MUST incluir `user`, `tenants` y `client` en el constraint del query con `required: false` para no excluir cuentas SERVICE.

#### Scenario: Cuenta con tres tenants

- **WHEN** una fila representa una cuenta con tenants `[Tenant A, Tenant B, Tenant C]`
- **THEN** la celda `Tenants` muestra el icono de tenant con badge `3` y al hacer hover el tooltip muestra `Tenant A, Tenant B, Tenant C`

#### Scenario: Cuenta SERVICE en listado

- **WHEN** existe una cuenta con `type === 'SERVICE'` y `user === null`
- **THEN** esa cuenta aparece en el listado con la celda de nombre y apellidos vacía y el resto de campos visibles

#### Scenario: Cuenta sin tags

- **WHEN** una fila representa una cuenta con `tags === []`
- **THEN** la celda `Tags` muestra solo el icono sin badge y el tooltip está vacío o no aparece

### Requirement: Resolvers cargan relaciones necesarias por modo

El resolver del modo `new` SHALL cargar en paralelo: tenants disponibles, roles disponibles, tags disponibles y clientes activos (filtrados por `isActive: true`). El resolver del modo `edit` SHALL cargar la cuenta por id con relaciones expandidas (`client`, `user`, `roles`, `tenants`) además de las listas disponibles para los selectores. El resolver del listado MUST incluir `user`, `tenants` y `client` en el constraint con `required: false` (LEFT JOIN) y devolver además los tenants disponibles para el filtro de columna.

#### Scenario: Resolver new precarga relaciones

- **WHEN** el usuario navega a `/iam/account/new`
- **THEN** el resolver devuelve `{ tenantOptions, roleOptions, tagOptions, clientOptions }` antes de renderizar el form

#### Scenario: Resolver edit expande user nested

- **WHEN** el usuario navega a `/iam/account/edit/:id` para una cuenta con `type === 'USER'`
- **THEN** el resolver devuelve la cuenta con `user: { id, name, surname, langId }` correctamente populado, además de las listas de selectores

#### Scenario: Resolver edit para SERVICE devuelve user null

- **WHEN** el usuario navega a `/iam/account/edit/:id` para una cuenta con `type === 'SERVICE'`
- **THEN** el resolver devuelve la cuenta con `user: null` y el form lo trata como bloque USUARIO no aplicable

### Requirement: Sanitización del payload antes del submit

Antes de enviar el payload al servidor, el form MUST eliminar el control `repeatPassword` del subgrupo `user` para que no forme parte del DTO. Los valores de `email` y `username` MUST normalizarse a minúsculas en el payload. Los controles deshabilitados (como `type` en EDIT) MUST excluirse del payload (comportamiento por defecto de `formGroup.value` para controles deshabilitados).

#### Scenario: Submit en NEW USER excluye repeatPassword

- **WHEN** el usuario completa el form en NEW USER y hace click en Crear
- **THEN** el payload enviado a `iamCreateAccount` contiene `user: { name, surname, langId, password, isTwoFactorAuthenticationEnabled }` sin `repeatPassword`

#### Scenario: Submit en EDIT excluye type

- **WHEN** el usuario edita una cuenta y hace click en Actualizar
- **THEN** el payload enviado a `iamUpdateAccountById` no contiene la propiedad `type`

#### Scenario: Email se normaliza a minúsculas

- **WHEN** el usuario escribe `Usuario@Empresa.COM` en el campo email
- **THEN** el payload enviado contiene `email: 'usuario@empresa.com'`

### Requirement: Estado de carga del submit con finalize

El submit del form MUST gestionar su propio signal de loading. El loading SHALL activarse al iniciar la mutación y desactivarse vía `finalize` para garantizar reset incluso ante errores. Mientras `loading() === true` el botón de submit MUST mostrar spinner y permanecer disabled.

#### Scenario: Submit exitoso resetea loading

- **WHEN** el usuario envía el form y la mutación responde 200
- **THEN** loading vuelve a false y la navegación procede al listado

#### Scenario: Submit fallido también resetea loading

- **WHEN** el usuario envía el form y la mutación lanza un error
- **THEN** loading vuelve a false (vía finalize), el botón se reactiva, y el toast de error aparece (gestionado por GRAPHQL_ERROR_HANDLER)
