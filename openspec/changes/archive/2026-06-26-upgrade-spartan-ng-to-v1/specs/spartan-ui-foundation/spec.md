## ADDED Requirements

### Requirement: Spartan dependencies pinned to stable v1
El frontend MUST declarar `@spartan-ng/brain` y `@spartan-ng/cli` en la versión estable `1.0.1`, reemplazando la pre-release `0.0.1-alpha.711`.

#### Scenario: package.json refleja v1 estable
- **WHEN** se inspecciona `frontend/package.json`
- **THEN** `@spartan-ng/brain` es `1.0.1` y `@spartan-ng/cli` es `1.0.1`

#### Scenario: instalación a pesar del cooldown de pnpm
- **WHEN** la versión publicada tiene menos de 24h y pnpm aplica `minimumReleaseAge`
- **THEN** la instalación se completa usando el bypass puntual (`--config.minimumReleaseAge=0`) o una entrada explícita en `minimumReleaseAgeExclude`, sin desactivar la protección de forma permanente

### Requirement: La capa helm es stock regenerada de v1
La capa `helm` en `frontend/libs/ui/` MUST regenerarse desde el CLI de Spartan v1 como salida stock, descartando el clon customizado previo. Cumple HR-CODEGEN-001 al editar directamente los consumidores generados sin crear capas paralelas.

#### Scenario: libs/ui regenerado sin customizaciones huérfanas
- **WHEN** se completa la regeneración de los 54 primitivos
- **THEN** `frontend/libs/ui/` contiene componentes stock de v1
- **AND** las APIs/componentes propios sin equivalente stock (`hlm-alert-dialog-media`, `forceInvalid`, `ariaInvalidOverride`, sub-componentes propios de `date-picker`) ya no existen como código local salvo que se hayan reconstruido deliberadamente

#### Scenario: preset CSS wired a v1
- **WHEN** se inspecciona `frontend/src/styles.css`
- **THEN** el `@import` del preset de Spartan apunta al recurso del preset de v1 y el estilado global carga sin errores

### Requirement: El frontend compila y typechequea tras la migración
El frontend MUST construir en verde después de la migración: el comando de build no devuelve errores de compilación ni de tipos.

#### Scenario: build de producción verde
- **WHEN** se ejecuta `pnpm --filter aurora-front build`
- **THEN** el build finaliza sin errores de TypeScript ni de plantilla derivados de Spartan
- **AND** los errores conocidos de la cascada (APIs propias eliminadas, checkbox `<button>`, valor `0` en select, labels de radio, selectores legacy) están resueltos

### Requirement: Paridad funcional de los primitivos núcleo
Los primitivos núcleo MUST conservar su comportamiento de cara al usuario tras adoptar la API de v1.

#### Scenario: checkbox accesible basado en button
- **WHEN** el usuario interactúa con un `checkbox` por teclado o ratón
- **THEN** alterna su estado correctamente pese al cambio de DOM (`<input>` → `<button>`) y los formularios que lo usan siguen registrando el valor

#### Scenario: select acepta el valor 0
- **WHEN** una opción de `select` tiene valor `0`
- **THEN** se trata como un valor válido seleccionado (no como vacío/nulo)

#### Scenario: radio-group con label accesible
- **WHEN** se renderiza un `radio-group`
- **THEN** cada opción tiene un `<label>` accesible asociado explícitamente (v1 ya no lo autogenera)

#### Scenario: validación de formularios operativa
- **WHEN** un formulario con `hlm-field` muestra estados de error
- **THEN** la integración de validación/a11y funciona con la API nativa de v1 (sustituyendo la integración custom previa) sin romper los formularios existentes
