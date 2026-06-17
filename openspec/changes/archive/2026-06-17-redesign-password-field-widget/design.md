## Context

El widget de password de Aurora vive hoy en dos sitios incoherentes:

- **Codegen** (`partials/fields/password-field.eta`): un `<input type="password" hlmInput [formField]=...>` pelado dentro de `<hlm-field>`. Sin ojo, sin generar, sin medidor.
- **Hand-authored** (`account-form.component.ts`, fichero `excludedFiles`): la UX rica que el usuario ve — input + dos `<button hlmBtn variant="outline">` FUERA del input (ojo + generar) + `<au-hlm-password-strength>` en columna adyacente. Cablea `usePasswordToggle()` y `usePasswordGenerator(PASSWORD_GENERATOR_DEFAULTS)` a mano.

La UX rica no se propaga: cada nuevo formulario de password la reescribe. El objetivo es extraer el músculo a un componente compartido `<aurora-password-input>` en `@aurora`, que el generador emita por defecto, y migrar el form de cuentas para consumirlo.

Un diseño shadcn de referencia (`/Users/carlos/Downloads/angular/password-field.component.ts`) mete los iconos DENTRO del input — esa es la dirección elegida. Pero reimplementa su propio `generate()` y usa tokens `zinc-*`: ambos rechazados (reusar `createPassword`, tokens semánticos de Spartan).

**Precedente exacto a seguir = `grid-select-element`** (verificado en `form-body.eta` y `__module_name__-form.component.ts.eta`):
- El partial emite un tag de componente custom (`<aurora-grid-select-element [formField]=... />`).
- El componente está PRE-CONSTRUIDO en `@aurora`, NO lo scaffoldea el CLI.
- El form `.ts` template tiene un gate booleano (`hasGridSelectElementField`) que empuja el export a `auroraImports` (línea 188) + `componentImports` (línea 259).
- La label + asterisco viven FUERA del widget, en `field-label.eta` dentro de `<hlm-field>`.

## Goals / Non-Goals

**Goals:**

- Un componente compartido `<aurora-password-input>` con ojo + generar DENTRO del input, estilado con tokens Spartan.
- Binding Signal Forms vía `[formField]`, envuelto internamente (como `grid-select-element`).
- Reúso de `usePasswordToggle`, `usePasswordGenerator`/`createPassword`; cero reimplementación.
- Iconos auto-contenidos (`provideIcons` propio) → el form template necesita UN solo gate.
- i18n de chrome global (no por-BC) con defaults en inglés en el componente.
- Medidor de fuerza como hermano opcional, emitido por el CLI al lado del campo.
- El generador emite el componente por defecto para `type: password`; el form de cuentas lo consume.

**Non-Goals:**

- No se añade un `widget.type` nuevo al JSON schema — el dispatch sigue siendo por `property.type === 'password'` (verificado en `form-body.eta` línea 145).
- El componente NO posee label, asterisco ni `<hlm-field-error>` (eso es del wrapper).
- No se migra `repeatPassword` ni otros campos hand-authored fuera del de cuentas.
- El medidor de fuerza NO se pliega dentro del componente (decisión del usuario).

## Decisión 1 — Contrato del componente `<aurora-password-input>`

Selector `aurora-password-input` (NO `au-*`: el prompt fija `aurora-password-input` explícitamente; la familia search-select cerró la migración a `au-*` por su cuenta, pero aquí la decisión está tomada). Carpeta `frontend/src/@aurora/components/password-input/`, export en el barrel `@aurora/components/index.ts`.

**Inputs:**

```typescript
readonly formField = input.required<FieldTree<string>>();   // el FormField de Signal Forms (mismo patrón que grid-select-element)
readonly inputId = input<string>();                          // se enlaza al `for` de la <label> externa (field-label.eta usa for="<propCamel>")
readonly autocomplete = input<string>('new-password');      // default razonable para creación
readonly generatorOptions = input<Partial<CreatePasswordOptions>>();  // overrides opcionales pasados a createPassword
readonly showGenerate = input<boolean>(true);               // permite ocultar el botón de generar (ej. login, no creación)
// i18n chrome — defaults en inglés; el form template los sobreescribe con t(...)
readonly showPasswordLabel = input<string>('Show password');
readonly hidePasswordLabel = input<string>('Hide password');
readonly generatePasswordLabel = input<string>('Generate password');
```

**Outputs:** ninguno imprescindible. El valor fluye por el `[formField]`. (Si la migración del account-form necesita reaccionar a la generación — p. ej. sincronizar `repeatPassword` — se evalúa un `generated = output<string>()`; ver Decisión 6.)

**Estructura interna (esqueleto, NO código final):**

- Un `<input>` con `hlmInput` y `[formField]="formField()"`, `[type]="toggle.type()"`, clase con padding derecho reservado para los iconos.
- Iconos posicionados en `absolute` dentro de un wrapper `relative`, alineados al borde derecho del input.
- Botón ojo: `(click)="toggle.toggle()"`, `[attr.aria-label]` = `hidePasswordLabel()`/`showPasswordLabel()` según `toggle.visible()`, icono `lucideEye`/`lucideEyeOff`.
- Botón generar (sólo si `showGenerate()`): `(click)="onGenerate()"`, `[attr.aria-label]="generatePasswordLabel()"`, icono `lucideRefreshCw`.
- `onGenerate()` llama `usePasswordGenerator(...).generate(generatorOptions())` y escribe el resultado en el `formField` (Signal Forms: `formField().value.set(generated)` — confirmar API exacta de escritura programática contra la versión de `@angular/forms/signals` en uso).

**Estilado (tokens Spartan, NUNCA `zinc-*`):** el input hereda los tokens de `hlmInput` (`border-input`, `bg-input/30`, `ring-ring/50`, `ring-destructive/20`). Los botones de icono son botones "ghost" con `text-muted-foreground` y `hover:text-foreground`. Tamaño de hit-area accesible (mín. 24px, idealmente la altura del input). Foco visible (`focus-visible:ring-ring/50`).

**Accesibilidad:** botones `type="button"` (no submit), `aria-label` siempre presente, foco gestionable por teclado, contraste AA. El input mantiene su asociación con la `<label for=...>` externa vía `inputId`.

## Decisión 2 — Mecanismo del gate en el template del form-component

Replica EXACTA del patrón `grid-select-element` (verificado en `__module_name__-form.component.ts.eta`):

1. En el bloque de detección (junto a `hasGridSelectElementField`, ~línea 138): añadir
   ```js
   const hasPasswordField = renderedFields.some(p => p.type === 'password');
   ```
   `renderedFields` ya incluye los campos password (no son relacionales ni PK sin widget). `hasInputField` ya los cuenta para `HlmInputImports`, pero el nuevo componente reemplaza al input pelado, así que la lógica de imports debe coexistir (ver nota más abajo).
2. En `auroraImports` (~línea 181-196): `if (hasPasswordField) auroraImports.push('AuroraPasswordInput');`
3. En `componentImports` (~línea 240-264): `if (hasPasswordField) componentImports.push('AuroraPasswordInput');`

**Nota sobre `hasInputField` / `HlmInputImports`:** el `<aurora-password-input>` encapsula su propio `hlmInput`, así que el form-component ya NO necesita `HlmInputImports` *por causa de* un campo password. Hay que revisar el predicado `hasInputField` (línea 153) que hoy incluye `'password'` en la lista: si el único campo de tipo input es un password, dejaría de necesitarse `HlmInputImports`. Decisión: quitar `'password'` de la lista de `hasInputField` y dejar que `hasPasswordField` gobierne su propio import. El partial de password ya no usa `hlmInput` directamente. (Verificar que ningún otro punto del template asume password ⊂ inputField.)

El gate `hasNonBooleanField` (que controla `ValidationMessagePipe` y `HlmLabelImports`) SÍ debe seguir contando los password — la label externa y los `<hlm-field-error>` siguen emitiéndose por el wrapper.

## Decisión 3 — Salida del template `password-field.eta`

El partial emite, dentro del `<hlm-field>` (que ya trae label + asterisco vía `field-label.eta`):

```eta
<hlm-field class="<%= it.colSpan %>">
  <%~ include('/partials/form/field-label', it) %>
  <aurora-password-input
    [inputId]="'<%= it.propCamel %>'"
    [formField]="signalForm.<%= it.propCamel %>"
    [showPasswordLabel]="t('ShowPassword')"
    [hidePasswordLabel]="t('HidePassword')"
    [generatePasswordLabel]="t('GeneratePassword')"
  />
  <%~ include('/partials/form/field-errors', it) %>
</hlm-field>
```

**Medidor de fuerza hermano:** emitido como elemento adyacente. Decisión de diseño abierta menor: ¿siempre, o sólo cuando una meta-propiedad lo pida? Por defecto, EMITIR siempre el medidor para campos `type: password` (mejor UX, y es lo que hace hoy el account-form). El medidor se coloca FUERA del `<hlm-field>` del input, en su propia celda del grid (como hoy: `<div class="col-span-12 md:col-span-6"><au-hlm-password-strength [password]=... /></div>`). El `[password]` se enlaza al valor del `formField` (Signal Forms: `signalForm.<prop>().value()` — confirmar expresión exacta). Las `[rules]` usan un default razonable (`HlmPasswordStrengthRules`) emitido por el template o tomado de un default del propio medidor.

> Trade-off registrado: emitir el medidor SIEMPRE puede no encajar en formularios donde el password no es de creación (login). Como el codegen no distingue ese caso hoy, se emite siempre; un formulario que no lo quiera es hand-authored y puede omitirlo. Si en el futuro se necesita control declarativo, se añade una meta-propiedad `widget.passwordStrength: false` — fuera de alcance de este cambio.

## Decisión 4 — i18n de chrome GLOBAL (no por-BC)

Las labels `ShowPassword` / `HidePassword` / `GeneratePassword` son chrome transversal (no pertenecen a ningún BC), igual que `Cancel` / `Delete` / `Select`. Por tanto van al namespace GLOBAL raíz: `public/i18n/en.json` y `public/i18n/es.json`.

- El form-component ya tiene `provideTranslocoScope('<bc>')` y un `*transloco="let t; scope: '<bc>'"`. El `t()` con clave SIN prefijo de scope (`t('ShowPassword')`) resuelve contra el scope global eager (cargado en `provideAppInitializer`), igual que `t('Select')` ya hace en el account-form (verificado, línea 166). Por tanto NO hace falta tocar el scope del form.
- El componente `<aurora-password-input>` tiene defaults en inglés (`'Show password'`, etc.) por si se usa fuera de un contexto transloco; cuando lo emite el codegen, recibe los valores traducidos por input.
- Valores semilla:
  - `en.json`: `"ShowPassword": "Show password"`, `"HidePassword": "Hide password"`, `"GeneratePassword": "Generate password"`.
  - `es.json`: `"ShowPassword": "Mostrar contraseña"`, `"HidePassword": "Ocultar contraseña"`, `"GeneratePassword": "Generar contraseña"`.

**Siembra por el CLI:** análogo a `generateFrontTranslations` que siembra `No<Plural>Found` (patrón de empty-list). El handler debe añadir las 3 claves al JSON global SI no existen, sin sobrescribir valores editados a mano. Decisión abierta menor: si el handler de i18n del CLI hoy sólo opera sobre JSON por-BC, sembrar en el global puede requerir extender ese handler; si resulta costoso, alternativa = añadir las claves a mano una sola vez al global (son chrome estable, no se regeneran por módulo). Preferencia: siembra idempotente en el global; fallback aceptable = alta manual única.

## Decisión 5 — Reúso de composables (cero reimplementación)

- **Ojo**: `usePasswordToggle()` (`@aurora/composables/atoms/auth/use-password-toggle.ts`) → `{ visible, type, toggle }`. El componente lo instancia internamente.
- **Generar**: `usePasswordGenerator(defaults)` (`use-password-generator.ts`) → `{ generate(overrides?) }`, que delega en `createPassword` (`@aurora/lib/create-password.ts`, crypto-seguro vía `crypto.getRandomValues`, soporta `exclude` + `strict`).
- El diseño de referencia reimplementa `generate()` inline — se DESCARTA por completo. El componente usa `usePasswordGenerator`.

## Decisión 6 — Escritura programática del valor + sincronización con `repeatPassword`

El botón generar debe escribir el password generado en el `formField`. Con Signal Forms, el `FieldTree` expone un `value` writable — el componente escribe ahí (`formField().value.set(generated)`; confirmar firma exacta contra la versión instalada de `@angular/forms/signals`).

**Problema de `repeatPassword`:** hoy el account-form, al generar, escribe el MISMO valor en `password` Y `repeatPassword` (línea 928-930). Un componente que sólo conoce su propio `formField` no puede tocar `repeatPassword`. Dos opciones:

- **(A)** El componente emite `generated = output<string>()`; el host (account-form) escucha y replica a `repeatPassword`. Mantiene la UX actual.
- **(B)** El componente no sabe nada de repeatPassword; tras migrar, generar sólo rellena el password y el usuario teclea la confirmación.

Hipótesis recomendada: **(A)** — añadir `generated = output<string>()` al contrato (Decisión 1). Es barato, preserva la UX existente del account-form y no acopla el componente a ningún campo concreto. El template del codegen para campos password normales simplemente ignora el output.

## Decisión 7 — Open item: paridad de `PASSWORD_GENERATOR_DEFAULTS` (NO bloqueante)

Verificado en `account-form.component.ts` (líneas 67-75): `PASSWORD_GENERATOR_DEFAULTS` está declarado **inline en el propio fichero, NO hay constante exportada compartida** (grep `PASSWORD_GENERATOR_DEFAULTS` en `@aurora` → 0 resultados). Sus valores:

```js
{ length: 10, numbers: true, symbols: true, lowercase: true, uppercase: true,
  exclude: '"\'~`^()-_=+[{]}\\|;:,<.>/', strict: true }
```

Hallazgos contra el supuesto del prompt:

1. **NO excluye caracteres ambiguos** (`I O l 0 1`). El `exclude` actual excluye SÍMBOLOS problemáticos (comillas, paréntesis, etc.), no ambigüedad visual.
2. `strict: true` SÍ garantiza al menos uno de cada charset habilitado (verificado en `create-password.ts`, `meetsStrictness`).
3. **No existe una constante compartida** que el componente pueda importar.

Decisión: el componente `<aurora-password-input>` define su PROPIO default razonable (interno), y acepta `generatorOptions` para overrides. Opciones para el default:

- **(A)** Replicar el default actual del account-form (length 10, strict, el mismo `exclude`) para no cambiar el comportamiento percibido tras la migración.
- **(B)** Mejorar el default añadiendo exclusión de ambiguos (`exclude` que incluya `IOl01`) — mejor UX de lectura, pero cambia el comportamiento.

**Decisión tomada con el usuario: (B)** — el default del componente excluye caracteres ambiguos (`I O l 0 1`) además de los símbolos problemáticos actuales. Mejor legibilidad de la contraseña generada, alineado con el diseño de referencia (que excluía ambiguos deliberadamente). El `exclude` del default del componente = el `exclude` actual del account-form **+** `IOl01`. La migración del account-form pasa `generatorOptions` SÓLO si necesita divergir del default del componente; idealmente no necesita pasar nada y se borra la constante local (que NO excluía ambiguos).

Nota de comportamiento: tras la migración, las contraseñas generadas en account dejarán de contener `I/O/l/0/1`. Es un cambio intencionado, no una regresión.

## Decisión 8 — Migración del account-form (hand-authored, manual)

`account-form.component.ts` tiene `excludedFiles` → NO regenera. La migración es manual:

- Sustituir el bloque `<div class="flex gap-2">` con `<input ... [type]="passwordToggle.type()">` + los dos `<button hlmBtn>` (líneas 536-577) por `<aurora-password-input [formField]="signalForm.user.password" [inputId]="'user-password'" [showPasswordLabel]="t('ShowPassword')" ... (generated)="onGeneratePassword($event)" />`.
- Conservar el medidor de fuerza hermano (`<au-hlm-password-strength>`, líneas 585-590) tal cual — sigue siendo elemento separado.
- Eliminar del componente: `passwordToggle` (composable), `passwordGenerator` (composable), `onGeneratePassword()` se simplifica para sólo replicar a `repeatPassword` desde el output, e imports de `NgIcon`/iconos/`HlmButtonImports`/`HlmIconImports` si ya no se usan en otro sitio (verificar: el form puede usar iconos en otros bloques).
- `PASSWORD_GENERATOR_DEFAULTS` local: borrar si el default del componente basta; si no, pasarlo vía `[generatorOptions]`.
- `repeatPassword` (líneas 599-605) se queda como `<input type="password">` simple (no se migra — no tiene generador propio). Confirmar en tasks que esto es aceptable o si también se quiere ojo (sin generar) ahí.

## Risks / Trade-offs

- **`hasInputField` regression** (Decisión 2): quitar `'password'` de la lista puede romper la emisión de `HlmInputImports` si algún otro path lo asume. Mitigación: test del template con un módulo cuyo ÚNICO campo no relacional sea un password — debe compilar sin `HlmInputImports` huérfano y sin faltar el import del nuevo componente.
- **Escritura programática Signal Forms** (Decisión 6): la API exacta para `set` programático de un `FieldTree` debe verificarse contra la versión instalada. Riesgo de divergencia con la doc. Mitigación: confirmar con un test del componente (generar → el valor del formField cambia).
- **Siembra i18n global** (Decisión 4): si el handler de i18n del CLI no soporta el JSON global hoy, la siembra automática puede ser más cara que el alta manual única. Mitigación: alta manual aceptable como fallback (chrome estable).
- **Emitir el medidor siempre** (Decisión 3): puede sobrar en formularios de login. Aceptado; control declarativo queda fuera de alcance.

## Migration Notes

- Tras este cambio, regenerar cualquier módulo frontend con un campo `type: password` produce `.origin` en su `*-form.component.ts` (nuevo tag + import). Reconciliar con `catalyst origin diff` / `accept`.
- El account-form NO regenera (`excludedFiles`); su migración es la tarea manual que hace visible el cambio en pantalla.
- Las claves i18n globales son aditivas; no rompen traducciones existentes.
