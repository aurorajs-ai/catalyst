# o-auth-client-form Specification

## Purpose

This capability defines the contract for the `<au-client-form>` component that gestiona la creación y edición de `OAuthClient`s desde la UI admin. Cubre qué controles expone el formulario, cómo recibe sus catálogos auxiliares (applications, scopes), la semántica de inicialización/edición, y la responsabilidad de los hosts (route resolver + container) en cargar y mapear los catálogos antes de pasarlos al componente DUMB.

## Requirements

### Requirement: El form de o-auth/client SHALL exponer un selector múltiple de scopes

El componente `<au-client-form>` SHALL renderizar un control basado en
`<au-multiple-search-select>` enlazado al `FormControl` `scopeOptions` del `signalForm`. El
control SHALL ocupar `col-span-12` y aparecer en la plantilla entre el campo `redirect` y los
campos de TTL (`accessTokenLifetimeSeconds`, `refreshTokenLifetimeSeconds`), conservando el
orden de declaración del schema.

El control SHALL persistir un `string[]` con los códigos de los scopes seleccionados. El form
SHALL emitir ese array tal cual via `output save` cuando el usuario confirma, sin transformar
los códigos ni envolverlos en otro shape.

#### Scenario: Form en modo `new` renderiza el campo vacío

- **WHEN** el usuario abre el diálogo en modo `new`
- **THEN** el disparador del `<au-multiple-search-select>` para `scopeOptions` muestra el
  placeholder y no hay ningún scope seleccionado
- **AND** el `FormControl` `scopeOptions` tiene valor `[]`

#### Scenario: Form en modo `edit` rehidrata los scopes guardados

- **WHEN** el host pasa `initial = { ..., scopeOptions: ['READ', 'WRITE'] }` en modo `edit`
- **THEN** el disparador del `<au-multiple-search-select>` muestra las etiquetas de `READ` y
  `WRITE` (tomadas de las opciones), y el grupo "Selected options" del panel las lista

#### Scenario: Form en modo `edit` con `scopeOptions = null` normaliza a array vacío

- **WHEN** el host pasa `initial = { ..., scopeOptions: null }` en modo `edit`
- **THEN** el `FormControl` `scopeOptions` toma el valor `[]`
- **AND** no se emite error de validación

#### Scenario: Submit emite el array de códigos

- **WHEN** el usuario selecciona `READ` y `WRITE` y dispara `submit`
- **THEN** el `output save` emite un payload cuya propiedad `scopeOptions` es exactamente
  `['READ', 'WRITE']`

### Requirement: El form SHALL recibir el catálogo de scopes como `Option[]` desde el host

El componente `<au-client-form>` SHALL declarar un input `scopeOptions =
input<Option[]>([])` (nombre distinto al control del FormGroup mediante el binding del
template). El componente NO SHALL conocer el shape del aggregate `OAuthScope`. El host SHALL
ser responsable de mapear `OAuthScope[]` a `Option[]` con `value = scope.code` y
`label = '[' + scope.code + '] ' + scope.name`.

Si el catálogo está vacío, el control SHALL renderizar con un mensaje configurable mediante
`[emptyMessage]` (key i18n `o-auth.client.NoScopes` o equivalente local).

#### Scenario: Host pasa Option[] derivado del aggregate

- **WHEN** el host construye `scopes.map(s => ({ value: s.code, label: '[' + s.code + '] ' + s.name }))`
  y lo pasa al input
- **THEN** el dropdown del multi-select muestra cada opción con su label formateado
- **AND** seleccionar una opción coloca su `value` (el `code`) en el `FormControl`

#### Scenario: Catálogo vacío muestra empty message

- **WHEN** el host pasa `[]` como `scopeOptions`
- **THEN** el dropdown del multi-select renderiza únicamente el `emptyMessage`
- **AND** el usuario no puede seleccionar ningún chip

### Requirement: El resolver de la ruta de client SHALL cargar el catálogo de scopes en paralelo

El resolver de la ruta de detalle de client (`client.resolvers.ts`) SHALL emitir, además de
la carga del propio client y de la lista de applications, una query que recupere todos los
`OAuthScope[]` activos del system, y SHALL exponer el resultado en el route data como
`scopes` (o equivalente) para que el container `<client-detail>` pueda consumirlo de forma
síncrona al inicializar.

La carga SHALL ejecutarse en paralelo con las demás queries del resolver. La ruta NO SHALL
mostrar la pantalla de detalle hasta que las tres cargas (client, applications, scopes) hayan
resuelto.

#### Scenario: Resolver dispara las queries en paralelo

- **WHEN** el usuario navega a la ruta `o-auth/client/:id`
- **THEN** el resolver dispara la query de detalle del client, la query de applications y la
  query de scopes en paralelo
- **AND** la ruta solo se activa cuando las tres han resuelto

#### Scenario: Container consume scopes desde el route data

- **WHEN** el `<client-detail>` se inicializa
- **THEN** lee el catálogo de `OAuthScope[]` desde el `ActivatedRoute.data` (o el equivalente
  reactivo) sin disparar otra petición
- **AND** mapea ese array a `Option[]` y lo pasa al `<au-client-form>`

### Requirement: La UI SHALL equiparar `[]` y `NULL` a "sin restricciones"

A nivel UI, el form NO SHALL exponer ningún toggle ni control adicional para distinguir el
valor `null` del valor `[]` en `scopeOptions`. Ambos significan "sin restricciones" para
producto. El form SHALL trabajar siempre con `string[]`. Si el backend distingue ambos
estados en sus reglas de autorización, esa distinción es transparente para la UI.

#### Scenario: Usuario deselecciona todos los scopes

- **WHEN** el usuario tenía scopes seleccionados y los borra todos
- **THEN** el `FormControl` `scopeOptions` toma el valor `[]`
- **AND** el `output save` emite `scopeOptions: []`

#### Scenario: Inicialización con NULL termina como array vacío

- **WHEN** el `initial` recibido por el form tiene `scopeOptions = null`
- **THEN** el form lo normaliza a `[]` antes de aplicar el reset
- **AND** no aparece error de validación

### Requirement: El schema YAML SHALL declarar el widget de `scopeOptions` como DOC INTENT

El archivo `blueprint/o-auth/client.module.yaml` SHALL incluir en el campo `scopeOptions` un
bloque `widget` con `type: multiple-search-select` y `span: 12`. Esta declaración SHALL ser
exclusivamente documental en este change: el codegen NO SHALL ser regenerado, dado que el
generador actual no sabe construir un multi-select alimentado por un aggregate distinto.

#### Scenario: YAML contiene el widget declarado

- **WHEN** un futuro lector inspecciona `blueprint/o-auth/client.module.yaml`
- **THEN** encuentra en `scopeOptions` un bloque `widget` con
  `type: multiple-search-select` y `span: 12`

#### Scenario: Codegen NO se ejecuta en este change

- **WHEN** se aplican los cambios de este change
- **THEN** no se ejecuta `catalyst generate` ni se sobreescribe el archivo
  `client-form.component.ts` desde el generador
- **AND** el archivo `@aurora-catalyst-generated` se edita manualmente con los cambios de
  template e inputs descritos en los requirements anteriores
