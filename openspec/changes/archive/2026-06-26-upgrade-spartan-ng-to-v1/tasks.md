## 1. Preparación e instalación

- [x] 1.1 Crear branch dedicada (p. ej. `chore/upgrade-spartan-ng-v1`) desde la rama actual
- [x] 1.2 Instalar `@spartan-ng/brain@1.0.1` y `@spartan-ng/cli@1.0.1` con bypass puntual del cooldown: `pnpm --filter aurora-front add @spartan-ng/brain@1.0.1 @spartan-ng/cli@1.0.1 --config.minimumReleaseAge=0`
- [x] 1.3 Limpiar las entradas obsoletas `@spartan-ng/brain@0.0.1-alpha.711` y `@spartan-ng/cli@0.0.1-alpha.711` de `minimumReleaseAgeExclude` en `pnpm-workspace.yaml`
- [x] 1.4 Verificar que el lockfile y `node_modules` reflejan `1.0.1` y que `pnpm install` queda limpio

## 2. Regeneración de la capa helm

- [x] 2.1 Actualizar el `@import` del preset CSS de Spartan en `frontend/src/styles.css` al recurso de v1
- [x] 2.2 Ejecutar `ng g @spartan-ng/cli:healthcheck` y aplicar los fixes automáticos de imports/APIs
- [x] 2.3 Borrar `frontend/libs/ui/` por completo
- [x] 2.4 Regenerar los 54 primitivos stock desde el CLI v1 respetando `components.json` (`componentsPath: libs/ui`, `importAlias: @spartan-ng/helm`)
- [x] 2.5 Confirmar que los alias `@spartan-ng/helm/*` de `tsconfig` y los barrels públicos siguen resolviendo (HR-BARRELS-001 COMPLY)

## 3. Arreglo de la cascada (guiado por compilador)

- [x] 3.1 Ejecutar `pnpm --filter aurora-front build` y catalogar la lista completa de errores de tipos/plantilla
- [x] 3.2 Adaptar `checkbox` reescrito a `<button>`: selectores y consumidores que dependían de `forceInvalid`/`inputId` propios (API huérfana)
- [x] 3.3 Revisar guardas truthy sobre valores de `select`: `0` ahora es valor válido seleccionado
- [x] 3.4 Añadir `<label>`/`hlm-label` explícito en los `radio-group` (v1 ya no lo autogenera)
- [x] 3.5 Adaptar selectores legacy eliminados en `dialog`/`alert-dialog` y resolver el componente propio huérfano `hlm-alert-dialog-media` (reconstruir encima del stock o refactorizar el consumidor)
- [x] 3.6 Resolver `date-picker`: sub-componentes propios huérfanos (`anchor`/`input`/`trigger`) e integración de `field`
- [x] 3.7 Reconciliar la integración de validación/a11y de `field` a la API nativa de v1 (`brain/field`), sustituyendo la integración custom previa (`BrnFieldA11yService`, `ariaInvalidOverride`)
- [x] 3.8 Verificar si se usa el primitivo `command` y, en su caso, migrar `@ngneat/cmdk` → `@ngexpert/cmdk` (desinstalar el antiguo)
- [x] 3.9 (TDD, solo si se reconstruye lógica propia no trivial encima del stock en 3.5/3.6/3.7) Escribir primero el test que falla y luego la implementación. Runner: `pnpm --filter aurora-front test` acotado al componente. Excluye los ficheros `@aurora-catalyst-generated` (regenerables, no se testean sobre la salida)
- [x] 3.10 `pnpm --filter aurora-front build` en verde (sin errores de TS ni de plantilla)

## 4. Verificación y cierre

- [x] 4.1 Smoke visual de los primitivos de mayor riesgo: formularios con `hlm-field`/validación, `date-picker`, `dialog`/`alert-dialog`, `checkbox`, `select`, `radio-group`
- [x] 4.2 Verificar paridad de estilado global tras el cambio de preset CSS (sin estilos rotos)
- [x] 4.3 (FRESH context, NO el implementador) Ejecutar `judgment-day` sobre el diff completo del cambio (dual review ciego → fix de confirmados → re-judge), por ser un cambio Complex
