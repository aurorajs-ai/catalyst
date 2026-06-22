# frontend-angular-22 Specification

## Purpose
TBD - created by archiving change upgrade-frontend-angular-22. Update Purpose after archive.
## Requirements
### Requirement: Build sobre Angular 22 + TypeScript 6
El frontend SHALL compilar en producción sobre Angular 22 y TypeScript `>=6.0 <6.1` sin errores de compilación ni de plantilla.

#### Scenario: Build de producción verde
- **WHEN** se ejecuta `pnpm --filter aurora-front build`
- **THEN** el build termina con éxito sobre `@angular/core@22` y `typescript@6.x`
- **AND** no se emiten errores de `strictTemplates`

#### Scenario: Type-check estricto
- **WHEN** se ejecuta el type-check del proyecto con TypeScript 6
- **THEN** no quedan errores de tipo en el código de aplicación

### Requirement: Suite de tests en verde
La suite Vitest SHALL pasar completa tras la migración, actuando como red de regresión del salto.

#### Scenario: Ejecutar la suite
- **WHEN** se ejecuta `pnpm --filter aurora-front test`
- **THEN** todos los tests pasan sobre el target `@angular/build:unit-test` en Angular 22

### Requirement: Dependencias coherentes con los peers de Angular 22
El árbol de dependencias SHALL satisfacer los `peerDependencies` de Angular 22, admitiendo un único override temporal declarado para `apollo-angular` hasta el merge del PR upstream #2405.

#### Scenario: Instalación sin conflictos de peer sin resolver
- **WHEN** se ejecuta `pnpm install` con Angular 22
- **THEN** la instalación no reporta conflictos de peer no resueltos
- **AND** `@angular/cdk`, `embla-carousel-angular`, `@ng-icons/*` y `@jsverse/transloco` están en versiones que declaran soporte para `@angular/core@22`

#### Scenario: Override de apollo-angular documentado y temporal
- **WHEN** se inspecciona `pnpm.peerDependencyRules.allowedVersions`
- **THEN** existe una entrada que permite `apollo-angular` sobre `@angular/core@22`
- **AND** está marcada como temporal (a retirar tras el merge del PR #2405)

### Requirement: Toolchain de entorno actualizado
El entorno de CI y local SHALL usar Node `>=22.22.3` y TypeScript `>=6.0 <6.1`, dado que Angular 22 retira Node 20 y exige TS 6.

#### Scenario: Versión de Node en CI
- **WHEN** se ejecuta el pipeline de CI del frontend
- **THEN** el runtime de Node es `>=22.22.3` (o `^24.15` / `^26`)

#### Scenario: Rango de TypeScript
- **WHEN** se inspecciona `frontend/package.json`
- **THEN** `typescript` está pinneado en el rango `>=6.0 <6.1`

### Requirement: Gate de Spartan resuelto vía upstream
El build verde SHALL apoyarse en un release publicado de `@spartan-ng/brain` con soporte para Angular 22 (Vía A), sin recurrir a `patch-package`.

#### Scenario: Brain instalado desde un release compatible
- **WHEN** se instala `@spartan-ng/brain`
- **THEN** la versión instalada declara peer compatible con `@angular/core@22`
- **AND** no existe ningún parche local de `patch-package` sobre el paquete

#### Scenario: Primitivos brn-* compilan
- **WHEN** se compila el frontend con los 56 helm de `libs/ui/`
- **THEN** los primitivos `brn-*` (checkbox, switch, radio, slider) compilan sin el error de *duplicate outputs* de Angular 22

### Requirement: Flujos clave preservados
Los flujos clave de la aplicación SHALL mantenerse funcionales tras la migración, sin regresiones observables.

#### Scenario: Autenticación y OAuth
- **WHEN** un usuario hace login y recorre el flujo OAuth
- **THEN** la sesión se establece y los *escape hatches* de `apollo-angular` (lang service, auth adapter, validators IAM) operan con normalidad

#### Scenario: Data-table operativa
- **WHEN** se abre un listado con la data-table compartida
- **THEN** ordenar, filtrar y paginar funcionan, y los componentes `head-selection`/`row-selection` (ahora `OnPush` explícito) renderizan y reaccionan correctamente

#### Scenario: Formularios operativos
- **WHEN** se crea o edita un registro mediante un form de dominio
- **THEN** la validación, el envío y el estado del control de formulario se comportan como antes de la migración

