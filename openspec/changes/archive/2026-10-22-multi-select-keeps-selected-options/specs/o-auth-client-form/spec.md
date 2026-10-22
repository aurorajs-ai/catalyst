## MODIFIED Requirements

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
