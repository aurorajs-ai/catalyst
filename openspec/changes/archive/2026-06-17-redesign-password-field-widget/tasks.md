# Tasks — Redesign password field widget

Orden: componente `@aurora` → tests del componente → template CLI → i18n global → migración account-form → verificación. Las tareas 1-2 y 5 viven en el repo `aurora-catalyst` (frontend); las tareas 3 viven en `aurora-catalyst-cli`; la 4 toca ambos (template/handler en CLI, ficheros JSON en frontend).

## 1. Componente `<aurora-password-input>` (`aurora-catalyst/frontend`)

- [x] 1.1 Crear carpeta `frontend/src/@aurora/components/password-input/` con el componente `password-input.component.ts` (selector `aurora-password-input`, OnPush por defecto, standalone).
- [x] 1.2 Inputs: `formField = input.required<FieldTree<string>>()`, `inputId = input<string>()`, `autocomplete = input<string>('new-password')`, `generatorOptions = input<Partial<CreatePasswordOptions>>()`, `showGenerate = input<boolean>(true)`, y los 3 labels de chrome con defaults en inglés (`showPasswordLabel`, `hidePasswordLabel`, `generatePasswordLabel`).
- [x] 1.3 Output `generated = output<string>()` (Decisión 6, opción A) — emitido al generar, para que el host pueda replicar a otro campo (ej. repeatPassword).
- [x] 1.4 Template: wrapper `relative`, `<input hlmInput [formField]="formField()" [type]="toggle.type()" [attr.id]="inputId()" [autocomplete]="autocomplete()">` con padding derecho reservado; iconos `absolute` al borde derecho. Botón ojo + botón generar (`@if (showGenerate())`). Ambos `type="button"` con `[attr.aria-label]` correcto.
- [x] 1.5 Lógica: instanciar `usePasswordToggle()`; `onGenerate()` usa `usePasswordGenerator(<default | generatorOptions()>)` → `createPassword`, escribe en el `formField` via `formField()().value.set(newPassword)` (Signal Forms 22.0 write API) y emite `generated`.
- [x] 1.6 Default del generador interno (Decisión 7, opción B — decidida con el usuario): `length: 10`, `strict: true`, y `exclude` = el de símbolos del account-form **+** los ambiguos `I O l 0 1`. Test que verifique que una contraseña generada NUNCA contiene `I`, `O`, `l`, `0` ni `1`.
- [x] 1.8 `provideIcons({ lucideEye, lucideEyeOff, lucideRefreshCw })` en los `providers` del componente.
- [x] 1.9 Estilado SOLO con tokens Spartan (`border-input`, `bg-input/30`, `ring-ring/50`, `text-muted-foreground`, `focus-visible:ring-ring/50`). Verificar que NO aparece ningún `zinc-*` ni paleta cruda.
- [x] 1.10 Exportar `AuroraPasswordInput` (nombre de export) desde `@aurora/components/index.ts` (barrel) y confirmar reexport por `@aurora`.
- [x] 1.11 Story `password-input.stories.ts` siguiendo `catalyst-component-story-composer` (variantes: con/sin generar, estado required, foco/error). Usar la skill correspondiente.

## 2. Tests del componente (`aurora-catalyst/frontend`)

- [x] 2.1 (TDD) Test del toggle: click en ojo → `type` alterna `password`/`text`; `aria-label` alterna show/hide; icono alterna `lucideEye`/`lucideEyeOff`.
- [x] 2.2 (TDD) Test de generación: click en generar → el valor del `formField` cambia a una cadena no vacía y se emite `generated` con ese valor. Verificar que el password generado respeta `strict` (uno de cada charset habilitado).
- [x] 2.3 (TDD) Test de `showGenerate=false`: el botón generar no se renderiza; el ojo sí.
- [x] 2.4 (TDD) Test de defaults: sin labels traducidos, los `aria-label` usan los defaults en inglés.
- [x] 2.5 Test de accesibilidad: ambos botones `type="button"`, focusables, con `aria-label`; input asociado a `for` externo vía `inputId`. (Smoke AXE si el harness lo permite.)
- [x] 2.6 Cada test debe FALLAR si se rompe la lógica que cubre (no tautológico).

## 3. Template del generador (`aurora-catalyst-cli`)

- [x] 3.1 Reescribir `src/templates/codegen/partials/fields/password-field.eta` para emitir `<aurora-password-input [inputId]="'<propCamel>'" [formField]="signalForm.<propCamel>" [showPasswordLabel]="t('ShowPassword')" [hidePasswordLabel]="t('HidePassword')" [generatePasswordLabel]="t('GeneratePassword')" />` dentro del `<hlm-field>`, conservando `field-label.eta` y `field-errors.eta`. Quitar el `aria-required` del input pelado (ahora lo gestiona el componente / la label externa).
- [x] 3.2 Emitir el medidor de fuerza hermano `<au-hlm-password-strength [password]="<expr valor del formField>" [rules]="<default rules>" />` en su propia celda del grid, FUERA del `<hlm-field>`. Confirmar la expresión de lectura del valor en Signal Forms.
- [x] 3.3 En `__module_name__-form.component.ts.eta`: añadir `const hasPasswordField = renderedFields.some(p => p.type === 'password');` junto a `hasGridSelectElementField`.
- [x] 3.4 `auroraImports`: `if (hasPasswordField) auroraImports.push('AuroraPasswordInput');`. `componentImports`: idem push. (Si el medidor de fuerza no estuviera ya importado por otros caminos, añadir también `HlmPasswordStrength` bajo el mismo gate.)
- [x] 3.5 Ajustar `hasInputField` (línea ~153) para que `'password'` NO cuente como motivo de `HlmInputImports` (el componente encapsula su `hlmInput`). Verificar que ningún otro punto del template asume `password ⊂ inputField`.
- [x] 3.6 Confirmar que `hasNonBooleanField` SIGUE contando password (label externa + `ValidationMessagePipe` + `HlmLabelImports`).
- [x] 3.7 `pnpm build` (CLI) para reflejar los `.eta` en `dist/` antes de cualquier prueba de generación.

## 4. Claves i18n globales (`aurora-catalyst-cli` handler + `aurora-catalyst/frontend` JSON)

- [x] 4.1 Añadir las 3 claves al global: `public/i18n/en.json` (`ShowPassword`/`HidePassword`/`GeneratePassword` en inglés) y `public/i18n/es.json` (en español: `Mostrar contraseña`/`Ocultar contraseña`/`Generar contraseña`).
- [x] 4.2 (DECISIÓN: NO implementar — la siembra automática vive en `generateFrontTranslations`, que opera sobre JSON por-BC; estas claves son globales/raíz, otro call site. Alta manual de 4.1 como solución. Documentar en archive-memo al cerrar.) Extender el handler de i18n del CLI (análogo a `generateFrontTranslations` que siembra `No<Plural>Found`) para sembrar estas 3 claves en el JSON GLOBAL de forma idempotente cuando se genera un módulo con campo password. Si el handler hoy sólo opera sobre JSON por-BC y extenderlo resulta costoso, dejar el alta manual de 4.1 como solución (chrome estable; documentar la decisión en el archive-memo al cerrar).
- [ ] 4.3 Test del handler de i18n (si se implementa 4.2): siembra idempotente, no sobrescribe valores editados a mano.

## 5. Migración del account-form (`aurora-catalyst/frontend`, hand-authored)

- [x] 5.1 Sustituir el bloque `<div class="flex gap-2">` (input + 2 botones ojo/generar, líneas ~536-577) por `<aurora-password-input [inputId]="'user-password'" [formField]="signalForm.user.password" [showPasswordLabel]="t('ShowPassword')" [hidePasswordLabel]="t('HidePassword')" [generatePasswordLabel]="t('GeneratePassword')" (generated)="onGeneratePassword($event)" />`.
- [x] 5.2 Conservar el `<au-hlm-password-strength>` hermano (líneas ~585-590) tal cual.
- [x] 5.3 Simplificar `onGeneratePassword(generated: string)` para que SÓLO replique el valor recibido a `password` + `repeatPassword` en el model (la generación ya la hace el componente).
- [x] 5.4 Eliminar del componente lo que quede huérfano: `passwordToggle`, `passwordGenerator`, `PASSWORD_GENERATOR_DEFAULTS` (si el default del componente basta; si no, pasar `[generatorOptions]`). Revisar si `NgIcon`/iconos/`HlmButtonImports`/`HlmIconImports` siguen usándose en otros bloques antes de quitarlos.
- [x] 5.5 Importar `AuroraPasswordInput` desde `@aurora` y añadirlo a `imports` del `@Component`.
- [x] 5.6 Confirmar `repeatPassword` (líneas ~599-605): se mantiene como `<input type="password">` simple. (Decisión a confirmar: ¿se le quiere ojo sin generar? Por defecto NO en esta entrega.)

## 6. Verificación

- [x] 6.1 Build del frontend (`pnpm --filter aurora-front build`) — sin errores TS, sin imports huérfanos.
- [x] 6.2 Tests del CLI (`pnpm --filter aurora-catalyst-cli test` o el runner del repo) verdes; en particular cualquier snapshot del template del form-component.
- [x] 6.3 Generar un módulo de prueba con un campo `type: password` y confirmar: emite `<aurora-password-input>`, importa el export desde `@aurora`, NO importa `HlmInputImports` huérfano, emite el medidor hermano.
- [x] 6.4 Verificación visual en el account-form: ojo + generar DENTRO del input, medidor de fuerza al lado, generar rellena password y repeatPassword.
- [x] 6.5 Gate de calidad Medium: `/code-review` en contexto fresco sobre el diff (componente + template + migración). Juzgar también la CALIDAD de los tests (¿fallarían si se rompe la lógica?).
- [ ] 6.6 Reconciliar cualquier `.origin` producido por regeneraciones de módulos con campos password (`catalyst origin diff` / `accept`).
