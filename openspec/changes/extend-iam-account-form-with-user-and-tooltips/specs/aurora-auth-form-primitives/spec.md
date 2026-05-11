## ADDED Requirements

### Requirement: Composable usePasswordToggle

`@aurora` MUST exponer un composable `usePasswordToggle()` que devuelve un objeto con tres miembros: `visible: WritableSignal<boolean>` (estado actual de visibilidad, inicial `false`), `type: Signal<'text' | 'password'>` (computed derivado de `visible`), y `toggle(): void` (alterna `visible`). El composable SHALL usarse para enlazar el atributo `type` de un input password al valor de `type()` y un botón al método `toggle()`.

#### Scenario: Toggle inicial muestra password

- **WHEN** un componente invoca `usePasswordToggle()` y enlaza `[type]="passwordToggle.type()"`
- **THEN** el atributo `type` del input es `password`

#### Scenario: Toggle alterna a text

- **WHEN** se llama `passwordToggle.toggle()`
- **THEN** `visible()` devuelve `true` y `type()` devuelve `'text'`

#### Scenario: Toggle alterna de vuelta a password

- **WHEN** se llama `passwordToggle.toggle()` por segunda vez
- **THEN** `visible()` devuelve `false` y `type()` devuelve `'password'`

### Requirement: Utilidad createPassword

`@aurora` MUST exponer una utilidad `createPassword(options)` que genera passwords aleatorios. Las opciones SHALL incluir: `length: number` (longitud), `numbers: boolean`, `symbols: boolean`, `lowercase: boolean`, `uppercase: boolean`, `exclude: string` (caracteres a excluir del charset), y `strict: boolean` (si true, garantiza al menos un carácter de cada clase activada). La función MUST devolver un string aleatorio que respete las opciones.

#### Scenario: Generación con longitud específica

- **WHEN** se invoca `createPassword({ length: 16, numbers: true, symbols: true, lowercase: true, uppercase: true, exclude: '', strict: true })`
- **THEN** la función devuelve un string de exactamente 16 caracteres que contiene al menos un dígito, un símbolo, una minúscula y una mayúscula

#### Scenario: Generación con exclusiones

- **WHEN** se invoca `createPassword({ length: 10, numbers: true, symbols: true, lowercase: true, uppercase: true, exclude: '"\'~`^()-_=+[{]}\\|;:,<.>/', strict: true })`
- **THEN** el string generado no contiene ninguno de los caracteres excluidos

### Requirement: Composable usePasswordGenerator

`@aurora` MUST exponer un composable `usePasswordGenerator(defaults?)` que devuelve un método `generate(overrides?)` el cual produce un password usando `createPassword`. El composable acepta opciones por defecto en la construcción y permite overrides puntuales en cada llamada.

#### Scenario: Generación con defaults

- **WHEN** un componente invoca `const gen = usePasswordGenerator({ length: 10, numbers: true, symbols: true, lowercase: true, uppercase: true, exclude: '', strict: true })` y luego `gen.generate()`
- **THEN** la función devuelve un string de longitud 10 respetando los defaults

#### Scenario: Override en llamada

- **WHEN** se invoca `gen.generate({ length: 20 })`
- **THEN** la función devuelve un string de longitud 20 manteniendo el resto de defaults

### Requirement: Validator passwordRulesValidator

`@aurora` MUST exponer un `passwordRulesValidator(rules: { digit?: boolean; specialCharacter?: boolean; lowerCase?: boolean; upperCase?: boolean })` que devuelve un `ValidatorFn`. El validator SHALL evaluar el valor del control contra cada regla activada y devolver `null` si todas se cumplen, o `{ passwordRule: { failed: string[] } }` con el array de reglas que han fallado. Reglas no activadas en `rules` MUST omitirse de la evaluación.

#### Scenario: Todas las reglas cumplidas

- **WHEN** un control con valor `'Abc12345!'` se valida con `passwordRulesValidator({ digit: true, specialCharacter: true, lowerCase: true, upperCase: true })`
- **THEN** el validator devuelve `null`

#### Scenario: Regla de mayúscula fallida

- **WHEN** un control con valor `'abc12345!'` se valida con las cuatro reglas activadas
- **THEN** el validator devuelve `{ passwordRule: { failed: ['upperCase'] } }`

#### Scenario: Múltiples reglas fallidas

- **WHEN** un control con valor `'abcdefgh'` se valida con las cuatro reglas activadas
- **THEN** el validator devuelve `{ passwordRule: { failed: ['digit', 'specialCharacter', 'upperCase'] } }`

### Requirement: Validator matchOtherValidator

`@aurora` MUST exponer un `matchOtherValidator(otherControlName: string)` que devuelve un `ValidatorFn`. El validator SHALL comparar el valor del control con el valor del control hermano cuyo nombre es `otherControlName`, y devolver `null` si coinciden o `{ matchOther: true }` si difieren. El validator MUST tolerar la ausencia del control hermano (devolver `null` en ese caso).

#### Scenario: Valores coinciden

- **WHEN** un FormGroup tiene `password: 'Abc123'` y `repeatPassword: 'Abc123'` con validator `matchOtherValidator('password')` en repeatPassword
- **THEN** repeatPassword es válido

#### Scenario: Valores difieren

- **WHEN** un FormGroup tiene `password: 'Abc123'` y `repeatPassword: 'Abc124'`
- **THEN** repeatPassword devuelve `{ matchOther: true }`

#### Scenario: Cambio en otro control re-evaluación

- **WHEN** repeatPassword es válido contra password y luego password cambia a un valor diferente
- **THEN** la suscripción a valueChanges de password debe disparar `repeatPassword.updateValueAndValidity()` para que repeatPassword pase a inválido

### Requirement: Factory uniqueValueValidator

`@aurora` MUST exponer una factory `uniqueValueValidator<T>(fetcher, options?)` que devuelve un `AsyncValidatorFn`. El fetcher tiene la signatura `(value: T, avoidValues: T[]) => Observable<boolean>` y MUST devolver `true` cuando el valor está disponible y `false` cuando está tomado. La factory acepta `options` con `avoidValues: T[]` (lista de valores a ignorar como duplicados) y `errorKey: string` (clave del error a devolver, default `uniqueValue`). El validator devuelve `null` cuando el control está vacío, `null` cuando el fetcher emite `true` o lanza error, y `{ [errorKey]: true }` cuando emite `false`.

#### Scenario: Valor disponible

- **WHEN** un control con valor `'libre'` se valida con `uniqueValueValidator(fetcher)` y el fetcher emite `true`
- **THEN** el validator devuelve `null`

#### Scenario: Valor tomado

- **WHEN** un control con valor `'tomado'` se valida y el fetcher emite `false`
- **THEN** el validator devuelve `{ uniqueValue: true }`

#### Scenario: Valor en avoidValues no consulta API

- **WHEN** un control con valor `'original@example.com'` se valida con `uniqueValueValidator(fetcher, { avoidValues: ['original@example.com'] })`
- **THEN** el validator devuelve `null` directamente sin invocar al fetcher (o invocándolo y devolviendo null porque el backend lo ignora)

#### Scenario: Error de red no bloquea

- **WHEN** el fetcher emite un error
- **THEN** el validator devuelve `null` y registra el error en consola

#### Scenario: Control vacío no consulta

- **WHEN** un control con valor `null` o `''` se valida
- **THEN** el validator devuelve `null` directamente sin invocar al fetcher

### Requirement: Componente HlmPasswordStrength

`@aurora/components` MUST exponer un componente standalone `HlmPasswordStrength` con los inputs:

- `password: InputSignal<string>` — el valor del password a evaluar.
- `rules: InputSignal<{ minLength?: number; digit?: boolean; specialCharacter?: boolean; lowerCase?: boolean; upperCase?: boolean }>` — reglas activas.

El componente SHALL renderizar:

- Una barra horizontal segmentada cuyo ancho refleja el porcentaje de reglas cumplidas, con color rojo (<50%), amarillo (50-99%) o verde (100%).
- Una lista de reglas activas con icono de check verde (cumplida) o cross gris (pendiente) por regla.

El componente MUST incluir story en `*.stories.ts` cubriendo casos: vacío, parcial (50%), completo (100%), reglas selectivas.

#### Scenario: Password vacío

- **WHEN** el componente recibe `password: ''` y `rules: { minLength: 8, digit: true, lowerCase: true, upperCase: true }`
- **THEN** la barra está vacía con color rojo y todas las reglas aparecen como pendientes

#### Scenario: Password parcial

- **WHEN** el componente recibe `password: 'abc'` y las cuatro reglas activas
- **THEN** la regla `lowerCase` aparece cumplida, las otras tres pendientes, la barra muestra 25% en color rojo

#### Scenario: Password completo

- **WHEN** el componente recibe `password: 'Abc12345'` y las reglas `{ minLength: 8, digit: true, lowerCase: true, upperCase: true }`
- **THEN** las cuatro reglas aparecen cumplidas, la barra muestra 100% en color verde

### Requirement: Componente HlmBadgeIconCell

`@aurora/components` MUST exponer un componente standalone `HlmBadgeIconCell` para uso como `flexRenderComponent` en columnas TanStack. Inputs:

- `items: InputSignal<unknown[]>` — colección a representar.
- `label: InputSignal<(item: unknown) => string>` — extractor del nombre legible por item.
- `iconName: InputSignal<string>` — nombre del icono (de `@ng-icons/lucide`).
- `tooltipPlacement: InputSignal<'top' | 'right' | 'bottom' | 'left'>` — colocación del tooltip, default `top`.

El componente SHALL renderizar:

- Un `ng-icon` con `name` igual a `iconName()`.
- Un badge superpuesto con el count `items().length` cuando `items().length > 0`.
- Un tooltip (`HlmTooltip`) con el contenido `items().map(label()).join(', ')`.

Cuando `items().length === 0`, el componente MUST renderizar solo el icono sin badge ni tooltip activo.

#### Scenario: Lista con tres tenants

- **WHEN** el componente recibe `items: [{name:'A'},{name:'B'},{name:'C'}]`, `label: t => t.name`, `iconName: 'lucideBuilding2'`
- **THEN** el icono `lucideBuilding2` se renderiza con badge `3` y al hacer hover el tooltip muestra `A, B, C`

#### Scenario: Lista de strings (scopes)

- **WHEN** el componente recibe `items: ['read', 'write']`, `label: s => s`, `iconName: 'lucideTarget'`
- **THEN** el icono se renderiza con badge `2` y tooltip `read, write`

#### Scenario: Lista vacía

- **WHEN** el componente recibe `items: []`
- **THEN** el icono se renderiza sin badge y sin tooltip activo

### Requirement: Stories publicadas para los nuevos componentes

`HlmPasswordStrength` y `HlmBadgeIconCell` MUST tener archivos `*.stories.ts` co-localizados que documenten variantes y casos de uso. Las stories SHALL servir como contrato canónico del componente para futuros consumidores (ver skill `catalyst-component-story-composer`).

#### Scenario: HlmPasswordStrength tiene story con variantes

- **WHEN** se inspecciona el directorio del componente `HlmPasswordStrength`
- **THEN** existe un archivo `*.stories.ts` con stories para `Empty`, `Partial`, `Complete`, `CustomRules`

#### Scenario: HlmBadgeIconCell tiene story con variantes

- **WHEN** se inspecciona el directorio del componente `HlmBadgeIconCell`
- **THEN** existe un archivo `*.stories.ts` con stories para `WithItems`, `Empty`, `WithCustomLabel`, `DifferentIcons`
