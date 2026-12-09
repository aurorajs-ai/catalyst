## Why

El generador emite hoy un input de password "pelado": `partials/fields/password-field.eta` produce un `<input type="password" hlmInput>` dentro de `<hlm-field>`, sin botón de mostrar/ocultar, sin generador de contraseña y sin medidor de fuerza. Cualquier formulario con un campo `type: password` (creación de cuentas, reset de credenciales, etc.) arranca con una UX mínima.

El campo "rico" que el usuario ve hoy (ojo + generar + medidor de fuerza) NO viene del codegen: está hand-authored en `account-form.component.ts` (un fichero con `excludedFiles`, no regenerable). Eso significa que esa UX no se propaga a ningún otro módulo y que cada formulario de password que el equipo quiera mejorar hay que cablearlo a mano. Es justo el anti-patrón que Aurora existe para eliminar: la mejora de UX vive en código de consumidor en vez de en el generador.

Un rediseño shadcn de referencia (`/Users/carlos/Downloads/angular/password-field.component.ts`) mete los iconos DENTRO del input. Esa es la dirección que queremos, pero el diseño de referencia reimplementa su propio `generate()` y usa tokens `zinc-*` — ambos contrarios a las convenciones de Aurora (reusar `createPassword`, tokens semánticos de Spartan).

La oportunidad: extraer el músculo a un componente compartido `<aurora-password-input>` en `@aurora`, hacer que el generador lo emita por defecto (siguiendo el patrón de `grid-select-element`), y migrar el formulario de cuentas para consumirlo. Así la UX de password se vuelve la línea base del generador, no una excepción cosida a mano.

## What Changes

- **NUEVO componente Aurora** `<aurora-password-input>` en `frontend/src/@aurora/components/password-input/`. Envuelve un `<input>` Signal Forms (`[formField]`) y coloca DENTRO del input los iconos de **mostrar/ocultar** (ojo) y **generar contraseña** (refresh). Estilado con tokens semánticos de Spartan (`border-input`, `bg-input/30`, `text-muted-foreground`, `ring-ring/50`), NUNCA `zinc-*`.
- **El componente NO posee la label ni el asterisco de obligatorio** — eso sigue viviendo en `<hlm-field>` + `field-label.eta`, igual que todos los demás widgets de la Familia A.
- **Binding vía `[formField]`** (Signal Forms, `@angular/forms/signals`). El componente envuelve el `FormField` internamente como hace `grid-select-element`. NO `model<string>` ni two-way binding.
- **Reúso de composables existentes**: el ojo usa `usePasswordToggle()`; la generación usa `usePasswordGenerator()` → `createPassword` (crypto-seguro, soporta `exclude` + `strict`). NO se reimplementa el `generate()` del diseño de referencia.
- **Iconos auto-contenidos**: el componente declara `provideIcons` en sus propios `providers`, de modo que el template del form-component sólo necesita UN gate (`hasPasswordField`), sin propagar registros de iconos al consumidor.
- **i18n de chrome global**: las labels de accesibilidad (`ShowPassword` / `HidePassword` / `GeneratePassword`) se añaden al namespace GLOBAL raíz (`public/i18n/en.json` / `es.json`), no por-BC. El form-component las pasa como inputs `aria-label`; el componente tiene defaults en inglés sensatos.
- **Medidor de fuerza como hermano opcional**: el medidor `au-hlm-password-strength` se mantiene como elemento SEPARADO, hermano del campo (NO se pliega dentro del componente). El generador lo emite al lado del campo de password. Mejor UX que el helper-text estático del diseño de referencia.
- **Reescritura del template del generador**: `password-field.eta` emite `<aurora-password-input>` + el hermano del medidor de fuerza. El template `__module_name__-form.component.ts.eta` gana el gate booleano `hasPasswordField` que empuja el export a `auroraImports` + `componentImports`.
- **Migración del formulario de cuentas**: `account-form.component.ts` (hand-authored, NO regenera) se migra para consumir el nuevo componente, sustituyendo el bloque manual de input + dos `<button hlmBtn>` por `<aurora-password-input>`. Sin esto, la pantalla visible no cambia.

## Capabilities

### New Capabilities

(Ninguna nueva capability formal — el rediseño se modela como cambio del generador de frontend más un componente compartido nuevo.)

### Modified Capabilities

- `frontend-module-generator`: reescribe el dispatch de `type: password` para emitir `<aurora-password-input>` + el medidor de fuerza hermano, añade el gate `hasPasswordField` con sus imports condicionales, y siembra las claves i18n globales de chrome del password.

## Impact

**Aurora frontend lib (`aurora-catalyst/frontend/src/@aurora/components/`)**:
- NUEVO: `password-input/` (componente + stories + spec).
- `index.ts` (barrel) exporta `AuroraPasswordInput` (o el nombre de export equivalente).
- Reúso (sin cambios): `@aurora/composables/atoms/auth/use-password-toggle.ts`, `use-password-generator.ts`, `@aurora/lib/create-password.ts`, `HlmPasswordStrength`.

**i18n global (`aurora-catalyst/frontend/public/i18n/en.json` / `es.json`)**:
- NUEVAS claves: `ShowPassword`, `HidePassword`, `GeneratePassword`.

**Aurora CLI (`aurora-catalyst-cli/`)**:
- `src/templates/codegen/partials/fields/password-field.eta`: reescrito para emitir `<aurora-password-input [formField]=... [showPasswordLabel]=... [hidePasswordLabel]=... [generatePasswordLabel]=... />` + el hermano `<au-hlm-password-strength>` (cuando aplique).
- `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`: gate `hasPasswordField` que añade el export del componente a `auroraImports` y `componentImports` (patrón `hasGridSelectElementField`).
- Posible handler de i18n: sembrar las 3 claves globales de chrome (análogo a `generateFrontTranslations` que siembra `No<Plural>Found`).

**Generated code (aurora-catalyst frontend)**:
- Cualquier módulo con una propiedad `type: password` regenerado tras este cambio verá `[FILE OVERWRITE]` / `.origin` en su `*-form.component.ts` (nuevo tag + import). No requiere editar el YAML.

**Hand-authored (NO regenera — tarea manual)**:
- `aurora-catalyst/frontend/src/app/domains/admin/bounded-contexts/iam/account/features/account-form.component.ts`: migrado a consumir `<aurora-password-input>`. Se elimina el bloque manual de input + botones de ojo/generar; el medidor de fuerza hermano se conserva.

**No incluido (fuera de alcance)**:
- Cambios en el JSON schema de Aurora (`type: password` ya existe; no se añade `widget.type`).
- Migrar el campo `repeatPassword` del account-form a `<aurora-password-input>` (no tiene generador; queda como input simple `type="password"` — decisión a confirmar en design).
- Tocar otros formularios hand-authored fuera del de cuentas.

## Harness rules applicable

**None.** El catálogo de harness rules (`blueprint/harness-rules/`, `blueprint/harness-rules-index.json`) NO existe en este repo (`aurora-catalyst-cli`) — vive en el repo consumidor `aurora-catalyst`. Este cambio sólo toca rutas dentro de `aurora-catalyst-cli/` (templates `.eta` del generador) más artefactos en el repo `aurora-catalyst` (componente `@aurora`, i18n, form de cuentas) que tampoco caen bajo un glob HR activo. Ningún `HR-*` activo gobierna las rutas tocadas, por lo que no hay COMPLY / VIOLATE / DEROGATE que declarar.
