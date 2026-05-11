## Context

El proyecto Aurora Catalyst expone un panel administrativo (Angular 21 + Spartan + Tailwind 3) que se genera vía `aurora-catalyst-cli` a partir de los YAML schemas en `cliter/`. El form scaffolded para `iam/account` sigue el patrón estándar (FormGroup plano + `hlm-field` + `effect()` que resetea el form al cambiar `initial`), suficiente para CRUD primitivo pero ciego a la naturaleza dual del agregado: una cuenta puede ser tipo SERVICE (sin perfil de usuario) o tipo USER (con relación 1:1 a `iam/user`, que aporta nombre, apellidos, idioma y contraseña hasheada).

Existe una implementación de referencia totalmente funcional en el proyecto Aurora monolítico previo (`/Users/carlos/Projects/aurora/aurora/frontend/src/app/modules/admin/apps/iam/account/`) construida con Material 19, ngx-mat-select-search, RxwebValidators y `MatPasswordStrengthModule`. Esa referencia ha resuelto en producción todos los problemas de UX que esta propuesta replica conceptualmente: condicionalidad por tipo, async unique validators con `avoidEmails`/`avoidUsernames` para el camino de edición, generador y toggle de password, repetir contraseña con compare validator, y celdas compactas con tooltip + badge para relaciones cardinales.

El stack del catalyst es distinto (Spartan en lugar de Material), por lo que el porte es **conceptual** — se replican comportamientos y reglas, no código. Adicionalmente, el proyecto está en transición hacia Signal Forms (memoria interna marca la migración "en días"), lo que condiciona el diseño del FormGroup para minimizar el cost de la migración futura.

El backend (NestJS + Sequelize) ya tiene los `additionalApis` necesarios (`check-unique-email`, `check-unique-username`, `update-me`) y el contrato GraphQL `IamCreateAccountInput` admite `user: IamCreateUserInput` anidado, lo que sugiere que el modelo backend está alineado con la operación combinada. La persistencia real del nested user en `IamCreateAccountService` no se ha verificado y constituye el primer spike del cambio.

Catálogo de business rules para `iam` está vacío (`totalRules: 0`), por lo que esta propuesta no contradice ni extiende reglas existentes. Las invariantes implicadas (USER requiere user nested, SERVICE no, type inmutable post-creación, username/email únicos globales) viven en el schema YAML y en validators backend; documentarlas en el catálogo es una tarea posterior fuera del alcance de este cambio.

## Goals / Non-Goals

**Goals:**

- Sustituir el form scaffolded de `iam/account` por un form combinado que gestione todo el ciclo de vida de cuentas USER y SERVICE en una sola pantalla.
- Reproducir las garantías de UX validadas en aurora viejo: validación async de unicidad, password con confirmación + generador + toggle + medidor de fortaleza, condicionalidad por tipo, autoselección cuando solo hay una opción.
- Añadir reglas Catalyst nuevas (visibilidad por `options.length > 0` para tags/scopes; visibilidad de client por cardinalidad de clientes disponibles).
- Enriquecer el listado con celdas compactas (icono + badge + tooltip) para tenants, tags y scopes.
- Extraer composables y componentes auth-form genéricos a `@aurora` para que el siguiente form que necesite estas piezas (signup, profile-edit, password-reset) los consuma sin duplicar lógica.
- Mantener el shape del componente (`input(initial)`, `input.required(mode)`, `output(save)`, `output(cancel)`) para no romper el contrato del codegen actual.
- Excluir del codegen los archivos manualmente sobreescritos vía `excludedFiles` en YAML.

**Non-Goals:**

- Migración a Signal Forms. Se preparan estructuras compatibles pero el form sigue siendo Reactive Forms hasta que la migración global aterrice como cambio independiente.
- Flow de profile-edit-me (cuando un usuario edita sus propios datos). Usa `iam/account/update-me` y vive en otra pantalla, fuera de este cambio.
- Wizard de configuración 2FA (`isTwoFactorAuthenticationEnabled`, `twoFactorAuthenticationSecret`). Pertenece a un cambio dedicado de seguridad.
- Recuperación de contraseña (`forgot-password`, `reset-password`). Es flow público pre-auth, no parte del CRUD admin.
- Customización de roles/permissions desde este form más allá del array `roleIds`. La gestión fina vive en `iam/role`.
- Crear el catálogo de business rules para `iam`. Se hará post-archive vía `/business-rules:promote` en un cambio separado si procede.
- Cambios estructurales en backend más allá del spike de verificación. Si la verificación falla y exige cambios profundos en el handler, se separará en cambio backend dedicado.

## Decisions

### Decisión 1: Reactive Forms con shape Signal-Forms-ready

**Elección**: FormBuilder con FormGroup nested (`user` como subgrupo), exposición de inputs `initial` y `mode` y outputs `save`/`cancel`, lifecycle de inicialización vía `effect()` que detecta cambios en `initial` y aplica `patchValue` (no `reset`, para no pisar defaults boolean — ver memoria `project_form_default_bug_post_refactor`).

**Alternativas consideradas**:

- *Esperar a Signal Forms*. Bloquearía la entrega un tiempo incierto y el form actual lleva semanas siendo el cuello de botella para alta de usuarios.
- *Signal-based custom store*. Sobreingeniería para un único form; reinventaría APIs ya provistas por `@angular/forms`.

**Rationale**: Reactive Forms están en el scaffold y son el patrón actual. La migración a Signal Forms cuando aterrice será mecánica si el shape ya es `input(initial) + input.required(mode) + output(save)`. El nested FormGroup `user` mapea uno-a-uno al `IamCreateAccountInput.user` del contrato GraphQL.

### Decisión 2: Username con render dual y mismo `formControlName`

**Elección**: El control `username` vive una única vez en el FormGroup. La plantilla lo renderiza dentro del bloque ACCOUNT cuando `type === 'SERVICE'` y dentro del bloque USUARIO cuando `type === 'USER'`, ambos con `@if` mutuamente excluyente y mismo `formControlName="username"`.

**Alternativas consideradas**:

- *Dos controles distintos (`username`, `userUsername`) con sincronización manual*. Duplica state y violaría la regla de "el FormGroup es la fuente de verdad".
- *CSS show/hide en lugar de `@if`*. Mantiene DOM estable pero rompe a11y (input "oculto" sigue siendo focusable) y dejaría el campo accesible al tab order incluso cuando no aplica.

**Rationale**: Angular Reactive Forms permite el mismo `formControlName` en distintos lugares mientras solo uno esté instanciado en cada momento (el `@if` lo garantiza). Esta es la solución que la referencia validó en producción durante años.

### Decisión 3: Async validators con `updateOn: 'blur'` y lógica invertida

**Elección**: Los controles `email` y `username` declaran `{ updateOn: 'blur' }`. Sus async validators consumen `iam/account/check-unique-{email,username}` que devuelve `true` si el valor está disponible y `false` si está tomado. El validator devuelve `{ uniqueEmail: true }` (error) cuando la API devuelve `false` (tomado) y `null` (válido) cuando devuelve `true`. En modo edición se pasa el valor original como `avoidEmails`/`avoidUsernames` para que el backend ignore el propio registro.

**Alternativas consideradas**:

- *`updateOn: 'change'` con debounce*. Genera tráfico innecesario a la API por cada keystroke.
- *Validación al submit*. Pierde la affordance visual (check verde / error rojo) durante el rellenado.
- *Lógica directa (`isAvailable ? null : error`)*. Inviertiría la semántica del API actual; preferimos respetar el contrato existente.

**Rationale**: La referencia ya validó que `updateOn: 'blur'` es la cadencia correcta. La lógica invertida respeta el contrato del backend (`isUniqueEmail` devuelve `true` cuando no está tomado, según convención Aurora).

### Decisión 4: Composables auth en `@aurora` (framework mode parcial)

**Elección**: Extraer a `@aurora` los siguientes primitivos:

- `usePasswordToggle()` — devuelve `{ visible: WritableSignal<boolean>, type: Signal<'text' | 'password'>, toggle() }`.
- `usePasswordGenerator(options?)` — devuelve un function `generate(length?)` que usa el helper `createPassword`.
- `createPassword(options)` — utility puro (charsets, exclusiones, strict mode).
- `passwordRulesValidator(rules)` — valida digit/special/lower/upper y devuelve `{ passwordRule: { failed: ['digit', 'upperCase'] } }`.
- `matchOtherValidator(otherControlName)` — compara con otro control del mismo FormGroup.
- `uniqueValueValidator<T>(fetcher, options)` — factory genérica para async unique. Recibe un fetcher `(value, avoidValues) => Observable<boolean>` y devuelve un `AsyncValidatorFn`.

Los validators específicos de iam (`uniqueEmailValidator`, `uniqueUsernameValidator`) viven en `iam/shared/validators/` y consumen `uniqueValueValidator` con el fetcher concreto.

**Alternativas consideradas**:

- *Todo inline en `iam/account/`*. Pierde reusabilidad para futuros forms (signup, profile-edit, etc.).
- *Todo en `iam/shared`*. Acopla auth primitives genéricos a iam, impidiendo su uso en otros bounded contexts.
- *Dos cambios separados (framework primero, solution después)*. Bloquearía la entrega del CRUD por semanas.

**Rationale**: Híbrido pragmático — los primitivos genéricos viven en `@aurora`, los validators concretos viven en `iam/shared`. Esto entrega el CRUD ya y deja la base para reuso futuro sin sobreingeniería.

### Decisión 5: HlmPasswordStrength como componente custom en `@aurora/components`

**Elección**: Construir un componente standalone `HlmPasswordStrength` que recibe `password: InputSignal<string>` y `rules: InputSignal<PasswordRuleSet>` y renderiza una barra horizontal segmentada con color por umbrales (rojo / amarillo / verde) y una lista de reglas con check/cross. Publicar story en `*.stories.ts`.

**Alternativas consideradas**:

- *Sin medidor, solo validators con mensajes*. Pierde el feedback visual progresivo al rellenar; la referencia mostró que ese feedback reduce errores de password en alta inicial.
- *Buscar paquete spartan/3rd party*. Spartan no expone strength meter; integrar 3rd party introduce dependencia para un componente de ~100 líneas.

**Rationale**: La referencia (Material `mat-password-strength`) tenía esta UX y eliminó fricción real. Re-implementarla con Tailwind + signals es ~100 líneas y queda como pieza reusable del catálogo.

### Decisión 6: HlmBadgeIconCell como celda TanStack reusable

**Elección**: Crear un componente standalone `HlmBadgeIconCell` que recibe `items: InputSignal<unknown[]>`, `label: InputSignal<(item: unknown) => string>` (extractor del nombre), `iconName: InputSignal<string>` (de `@ng-icons/lucide`). Renderiza el icono con badge de count cuando `items.length > 0` y tooltip con `items.map(label).join(', ')`. Las columnas `tenants`, `tags`, `scopes` lo consumen vía `flexRenderComponent` con sus `iconName` específicos (`lucideBuilding2`, `lucideTag`, `lucideTarget` o equivalentes).

**Alternativas consideradas**:

- *Render inline en cada cell*. Triplica código y dificulta cambiar el patrón globalmente.
- *Cell genérica con mucha config*. Pierde el ergonomic API; la versión específica con tres inputs es más clara.

**Rationale**: El patrón se repite literal en tres columnas y previsiblemente reaparecerá en otros listados con relaciones cardinales (productos con tags, tickets con etiquetas, etc.).

### Decisión 7: Visibilidad por opciones — `tags`/`scopes` y `client`

**Elección**: Las reglas de visibilidad nuevas se evalúan en signals computados:

- `tagOptions = signal<string[]>([])` poblado desde el resolver. Template `@if (tagOptions().length > 0)`.
- `scopeOptions` derivado del `clientId` seleccionado: cuando `clientId` cambia, se actualiza desde el `client.scopeOptions`. En NEW sin client seleccionado, vacío. Template `@if (scopeOptions().length > 0)`.
- `clientOptions` filtrado por `grantType` según `type` actual. `@if (mode === 'new' && filteredClients().length > 1)` para el selector. Si `length === 1`, `clientId.setValue(filteredClients()[0].id)` y oculto.

**Alternativas consideradas**:

- *Mostrar siempre con mensaje "Sin opciones disponibles"*. Ruido visual sin valor.
- *Disable en lugar de hide*. Confunde al usuario sobre por qué un campo no es interactivo.

**Rationale**: La regla del usuario fue explícita ("solo deben aparecer si los desplegables tienen opciones"). Hide es la respuesta natural a "no hay nada que elegir".

### Decisión 8: List include `user` con `required: false`

**Elección**: El resolver `accountPaginationResolver` y el `account.list-config.ts` declaran el constraint `include: [{ association: 'user', required: false }, { association: 'tenants' }, { association: 'client' }]`. `required: false` (LEFT JOIN) permite que las cuentas SERVICE (sin user) aparezcan en el listado.

**Alternativas consideradas**:

- *`required: true` (INNER JOIN)*. Replicaría la limitación de la referencia (que solo mostraba USER en esa lista). El brief del usuario no separa USER/SERVICE en pantallas distintas, así que mostrar ambas en una sola lista es lo correcto.
- *Dos listados separados con tabs*. Sobreingeniería; el listado actual ya soporta filtrar por columnas si el usuario lo necesita.

**Rationale**: Respeta el comportamiento dual del agregado y deja al usuario filtrar por columna `type` cuando quiera segmentar.

### Decisión 9: `excludedFiles` en YAML para preservar overrides

**Elección**: Añadir a `cliter/iam/account.aurora.yaml` el bloque:

```yaml
excludedFiles:
  - src/app/domains/admin/bounded-contexts/iam/account/features/account-form.component.ts
  - src/app/domains/admin/bounded-contexts/iam/account/account.columns.ts
```

Y a `cliter/iam/user.aurora.yaml` los archivos UI standalone (form, list, detail, columns, list-actions-cell).

**Alternativas consideradas**:

- *Eliminar el header `@aurora-catalyst-generated`*. Pierde la trazabilidad de qué archivo nació del codegen.
- *Sobreescribir y aceptar que la próxima regeneración rompa*. Riesgo alto; cualquier `aurora-catalyst-cli sync` borraría el trabajo.

**Rationale**: `excludedFiles` es la herramienta diseñada para este caso. Mantiene el header como pista histórica pero protege el archivo del CLI.

### Decisión 10: Generador de password con exclusiones de aurora viejo

**Elección**: `createPassword({ length: 10, numbers: true, symbols: true, lowercase: true, uppercase: true, exclude: '"\'~`^()-_=+[{]}\\|;:,<.>/', strict: true })`.

**Alternativas consideradas**:

- *Sin `exclude`*. Genera passwords con caracteres que rompen copy/paste en algunos terminales o que son ambiguos visualmente (` vs ').
- *Otra librería externa (e.g. `generate-password`)*. Dependencia para 30 líneas de código.

**Rationale**: El charset y las exclusiones están validados por años de uso en aurora viejo. Replicarlos exactos minimiza sorpresas en producción.

## Risks / Trade-offs

- **Riesgo: Backend `IamCreateAccountService` no persiste user nested** → Mitigación: spike inicial (Task 1) que prueba un payload combinado contra el endpoint real. Si falla, el cambio se subdivide y el ajuste backend pasa antes que el frontend.
- **Riesgo: Migración Signal Forms invalida el shape elegido** → Mitigación: el shape `input(initial) + input.required(mode) + output(save/cancel)` está alineado con la dirección Signal Forms; la migración será mecánica. Si Signal Forms cambia drásticamente, este form se migrará junto al resto.
- **Riesgo: One-to-one nullable en GraphQL fetch del edit (memoria `project_codegen_one_to_one_drift`)** → Mitigación: el resolver `accountEditResolver` expande explícitamente la subselección de `user { id name surname langId }` en lugar de confiar en el codegen.
- **Riesgo: Usuario olvida actualizar i18n y aparecen claves crudas** → Mitigación: smoke test manual en los cuatro caminos (NEW USER, NEW SERVICE, EDIT USER, EDIT SERVICE) cubre todos los strings; checklist en `tasks.md`.
- **Riesgo: Validator async dispara en submit con estado PENDING y el form se considera inválido** → Mitigación: el handler de submit espera `statusChanges` o consulta `await form.statusChanges.pipe(filter(s => s !== 'PENDING'), first())` antes de evaluar `invalid`. Documentado en design para evitar sorpresas.
- **Riesgo: `type.disable()` en EDIT excluye `type` del payload de `fg.value`** → Aceptado: el backend no permite cambiar type post-creación de todas formas, así que excluirlo del payload es correcto y deseado.
- **Riesgo: Generación de password produce caracteres copy-paste hostiles** → Mitigación: se mantiene el `exclude` de aurora viejo, ya validado.
- **Trade-off: Splitting framework/solution en mismo cambio aumenta el blast radius** → Aceptado conscientemente; los componentes `@aurora` nuevos no tienen consumidores previos, así que no rompen nada existente.
- **Trade-off: `HlmPasswordStrength` y `HlmBadgeIconCell` se publican sin consumidores externos en este cambio** → Aceptado; se documentan vía stories, lo que cubre el contrato y deja la puerta abierta a consumo futuro.

## Migration Plan

1. **Spike backend** (Task 1) confirma persistencia de user nested. Si falla, **STOP** y subdividir.
2. **Composables y componentes** se publican primero — no afectan a producción hasta que el form los consume.
3. **Form combinado** sustituye el scaffold; los archivos quedan marcados `excludedFiles` en el YAML antes de ningún regenerado.
4. **List columns** y **resolvers** se actualizan en lote pequeño.
5. **i18n** se completa antes del smoke test final.
6. **iam/user UI** se desactiva al final (route + navigation), una vez verificado que el form combinado cubre todos los casos.
7. **Rollback**: revertir el commit y regenerar archivos del CLI restaura el scaffold. Datos en BD no se ven afectados (este cambio es solo UI).

## Open Questions

- ¿Existe ya un helper `createPassword` en `@aurora` del catalyst, o se porta desde aurora viejo? *Resolver en Task 2 al implementar.*
- ¿La ruta `/iam/user` se elimina por completo o se mantiene como redirect a `/iam/account`? *Decisión menor; resolver en Task 9 según preferencia UX al smoke-test.*
- ¿`HlmBadgeIconCell` debería aceptar también un `routerLink` opcional para navegar al filtro de la entidad relacionada? *Fuera de scope; abrir issue separado si surge la necesidad.*
