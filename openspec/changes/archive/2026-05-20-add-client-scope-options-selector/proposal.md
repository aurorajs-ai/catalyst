## Why

El form de detalle de `o-auth/client` declara en su `FormGroup` un control `scopeOptions: [[]]`,
pero la plantilla NO renderiza ningún widget para editarlo, y no existe ninguna fuente que
cargue el catálogo de scopes disponibles. Funcionalmente, el campo es invisible: el usuario no
puede asociar scopes a un client desde la UI, a pesar de que el schema (`array<varchar>
nullable`) y el backend ya lo soportan. La versión legacy (`aurora/frontend/.../o-auth/client`)
sí permitía esta selección con un `mat-select multiple` alimentado por `ScopeService.scopes$`;
la nueva UI tiene una regresión funcional respecto al producto anterior.

## What Changes

- Renderizar en el template del `<au-client-form>` un `<au-multiple-search-select>` enlazado al
  `FormControl` `scopeOptions`, ubicado en la columna `span: 12` entre `redirect` y los TTL.
- Añadir al `client-form.component` un input `scopeOptions: input<Option[]>([])` para mantener
  el componente DUMB: el host es el responsable de mapear el catálogo de scopes a `Option[]`.
- Cargar el catálogo de `OAuthScope[]` desde el resolver de ruta del client (eager), espejo del
  patrón actual con `OAuthApplication[]`.
- En el container (`client-detail`), mapear inline `scopes → Option[]` con
  `value: scope.code` y `label: '['+code+'] '+name`. Decisión: NO se extiende
  `ToOptionsPipe`, porque el pipe hardcodea `value: item.id` y este caso usa el `code` como
  valor; introducir un `valueKey` opcional es trabajo de Framework mode, no de este change.
- Equiparar semánticamente `scopeOptions = []` a `NULL` ("sin restricciones") a nivel UI. El
  schema YAML declara `nullable: true` con la convención "NULL = todos los scopes
  disponibles", pero la UI solo trabaja con `string[]` para evitar un toggle adicional. El
  backend recibe `[]` y debe seguir comportándose como hoy.
- Declarar `widget: { type: multiple-search-select, span: 12 }` para `scopeOptions` en
  `blueprint/o-auth/client.aurora.yaml`. Es DOC INTENT: no se regenera en este change. El codegen
  actual no sabe construir multi-selects alimentados por un aggregate distinto, pero dejar el
  intent escrito guía la futura iteración de Framework mode.
- Añadir las traducciones de UI (`o-auth.client.ScopeOptions`, opcional `NoScopes`) al scope
  de Transloco correspondiente.

Fuera de alcance:

- Backend: el campo `scopeOptions` ya existe y se persiste correctamente. NO se toca.
- Codegen del CLI: no se modifica. El archivo de form, aunque marcado
  `@aurora-catalyst-generated`, se edita directamente en Solution mode.
- `ToOptionsPipe`: no se generaliza aquí. Si en el futuro aparecen más casos `array<string>`
  con catálogo en otro aggregate, se abre un change en Framework mode.
- Typo no relacionado en el working tree (`accessTokenLifetimeSecondsDe` en
  `client.aurora.yaml`): independiente, requiere fix aparte.

## Capabilities

### New Capabilities

- `o-auth-client-form`: contrato del componente de formulario para gestionar `OAuthClient`s
  desde la UI admin, incluyendo qué controles expone, cómo recibe sus catálogos auxiliares
  (applications, scopes) y la semántica de inicialización/edición.

### Modified Capabilities

<!-- Ninguna capability existente cubre el form de o-auth/client. Se crea una nueva. -->

## Business rules affected

None. El bounded context `o-auth` no tiene catálogo de reglas (no existe `blueprint/o-auth/business-rules/`), y este change no introduce invariantes nuevas: solo expone en UI un campo
ya persistido. Si más adelante se documentan reglas para `OAuthClient` (p.ej. "un client con
`scopeOptions = []` autoriza todos los scopes del system"), se promueven en otro change.

## Impact

- Frontend, módulo `o-auth/client`:
  - `data-access/client.resolvers.ts` — añade query paralela a la lista de scopes y expone el
    resultado en el route data.
  - `features/client-detail.component.ts` (host del form) — consume scopes del route data,
    mapea a `Option[]` y los pasa al `<au-client-form>` por input.
  - `features/client-form.component.ts` — nuevo input `scopeOptions` y nuevo bloque
    `<hlm-field>` en la plantilla.
- Frontend i18n: `o-auth.client.ScopeOptions` (y opcional `NoScopes`) en los archivos del
  scope `o-auth`.
- YAML: `blueprint/o-auth/client.aurora.yaml` — añadir bloque `widget:` al campo `scopeOptions`.
- Sin cambios en backend, sin cambios en el codegen del CLI, sin cambios en `@aurora/`.
