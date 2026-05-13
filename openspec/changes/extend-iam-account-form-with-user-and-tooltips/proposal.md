## Why

El form scaffolded de `iam/account` solo expone los campos planos del agregado: tipo, código, email, username, isActive y un selector de tenants. No permite gestionar el ciclo de vida real de un usuario humano (no hay nombre, apellidos, idioma, contraseña con confirmación, ni validación de unicidad), lo que bloquea el alta de usuarios reales en el panel administrativo. Tampoco diferencia visualmente cuentas de servicio (sin perfil) de cuentas de usuario (con perfil), pese a que el agregado lo soporta y el `IamCreateAccountInput` ya admite `user` anidado en su contrato GraphQL.

La lista actual muestra `tags`, `scopes` y la columna `client.name` en celdas planas, perdiendo el patrón compacto verificado en aurora viejo (icono + badge de count + tooltip con nombres concatenados) que permite visualizar de un vistazo la pertenencia a tenants y la categorización por tags sin saturar la tabla.

## What Changes

- **Form combinado iam/account** que sustituye al scaffold actual: bloque ACCOUNT siempre visible y bloque USUARIO renderizado condicionalmente cuando `type === 'USER'`. El control `username` cambia de ubicación visual al bloque USUARIO sin perder su binding (mismo `formControlName` con `@if`).
- **Validators async de unicidad** para `email` y `username` consumiendo las APIs adicionales `iam/account/check-unique-email` y `iam/account/check-unique-username`. Comportamiento `updateOn: 'blur'`. En modo edición las APIs reciben `avoidEmails`/`avoidUsernames` con el valor original para no marcar el propio registro como duplicado.
- **UX de password completa** (solo cuando `type === 'USER'`):
  - Validators de complejidad (digit / special / lower / upper) con mensajes localizados.
  - Campo `repeatPassword` con validator de coincidencia que se reevalúa al cambiar `password`.
  - Botón de generación automática (longitud 10, mezcla de caracteres con exclusiones predefinidas) que setea ambos campos.
  - Botón toggle de visibilidad (input.type entre `password` y `text`).
  - Medidor de fortaleza visual basado en reglas cumplidas.
  - En modo edición los campos son opcionales (no required) — vacío significa "no cambiar la contraseña".
- **Reglas condicionales de visibilidad**:
  - `clientId` selector visible solo en modo NEW y solo si hay más de un cliente disponible. Si solo hay uno, se autoselecciona y el campo se oculta. El listado de clientes se filtra por `grantType` según el tipo: `PASSWORD` para USER, `CLIENT_CREDENTIALS` para SERVICE.
  - `tenants` multiselect oculto si solo hay un tenant disponible (autoselección). En ese caso también se oculta `Añadir tenants hijos`.
  - `tags` y `scopes` se ocultan si sus listas de opciones están vacías. `scopes` además depende del cliente seleccionado (cada cliente expone sus propios `scopeOptions`).
  - `type` queda deshabilitado en modo EDIT (no se permite cambiar la naturaleza del account después de creado).
- **Listado iam/account enriquecido**: las columnas `tenants`, `tags` y `scopes` pasan a renderizarse como icono + badge con count + tooltip con los nombres concatenados (`tenants → tenancy`, `tags → tag`, `scopes → ads_click`), patrón nuevo extraíble como componente reusable.
- **Resolvers** `accountNewResolver` y `accountEditResolver` que cargan en paralelo: tenants disponibles, roles, tags, clients filtrados por `isActive: true` (NEW); en EDIT se añade el account con relaciones expandidas (client, user, roles, tenants).
- **iam/user UI standalone deshabilitada**: el form propio del agregado `iam/user` deja de tener entrada de UI (su gestión se realiza vía el form combinado en `iam/account`). El agregado y sus APIs backend permanecen intactos. **BREAKING** para cualquier link directo a `/iam/user`.
- **Composables y componentes nuevos en `@aurora`** para reutilización en futuros forms de auth: `usePasswordToggle`, `usePasswordGenerator`, `matchOtherValidator`, `passwordRulesValidator`, `uniqueValueValidator` factory, componente `HlmPasswordStrength`, componente `HlmBadgeIconCell` (celda TanStack con tooltip).
- **i18n iam.json** ampliado con las claves faltantes para mensajes de password rules, etiquetas de bloque usuario, repetir contraseña, añadir tenants hijos, etc.
- **Stack forms**: Reactive Forms con `FormBuilder` manteniendo el shape `input(initial) + input.required(mode) + output(save/cancel)` ya establecido en el scaffold, alineado con la dirección Signal Forms para minimizar el cost de migración futura.

## Capabilities

### New Capabilities

- `iam-account-management-ui`: Reglas de presentación e interacción del CRUD combinado de cuenta + usuario en el panel administrativo, incluyendo condicionales por tipo, validators async de unicidad, UX de password, visibilidad de selectores por cardinalidad de opciones, y rendering compacto de relaciones en el listado.
- `aurora-auth-form-primitives`: Composables y componentes en `@aurora` (toggle de visibilidad, generador de contraseñas, validators de fortaleza y coincidencia, factory de async unique validator, medidor de fortaleza, celda con badge+tooltip) que sirven como bloques reutilizables para cualquier form que gestione credenciales o relaciones cardinales.

### Modified Capabilities

<!-- Aurora Catalyst aún no tiene specs publicados que cubran iam/account ni @aurora primitives, por lo que esta propuesta solo crea capabilities nuevas. -->

## Business rules affected

None.

## Impact

- **Frontend afectado**:
  - `frontend/src/app/domains/admin/bounded-contexts/iam/account/features/account-form.component.ts` — sustituye el scaffold actual por el form combinado.
  - `frontend/src/app/domains/admin/bounded-contexts/iam/account/account.columns.ts` — enriquece celdas de relaciones.
  - `frontend/src/app/domains/admin/bounded-contexts/iam/account/data-access/account.list-config.ts` — incluye relations `user`, `tenants`, `client`.
  - Resolvers nuevos para `new` y `edit` en `iam/account`.
  - `frontend/src/app/domains/admin/bounded-contexts/iam/user/` — feature deshabilitada como UI standalone (ruta y navegación retiradas).
  - `frontend/src/@aurora/...` — nuevos composables, validators y componentes (`HlmPasswordStrength`, `HlmBadgeIconCell`).
  - `frontend/src/app/domains/admin/bounded-contexts/iam/shared/validators/` — validators async específicos de iam.
  - `frontend/src/assets/i18n/es/iam.json` y `en/iam.json` — claves nuevas.
- **Backend afectado**:
  - Tarea de verificación (spike) sobre `IamCreateAccountService` y `IamUpdateAccountByIdService` para confirmar que el `user` anidado del payload se persiste correctamente. Si no, ajuste mínimo en el handler. Sin cambios estructurales planeados.
  - **Resultado del spike (2026-05-09)**: el catalyst NO tenía la orquestación necesaria. Se entrega vía dos changes backend separados (ver sección "Backend dependencies").
- **YAML schemas**:
  - `cliter/iam/account.aurora.yaml` — añadir `excludedFiles` para los archivos del form combinado que no deben regenerarse.
  - `cliter/iam/user.aurora.yaml` — añadir `excludedFiles` para los archivos UI del agregado user (form, list, detail, columns).
- **Dependencias**: ninguna nueva en frontend. El componente `HlmPasswordStrength` se construye con primitives spartan-ng existentes (`hlm-progress` o equivalente) y Tailwind. Los validators usan únicamente `@angular/forms` + `rxjs`.
- **Sistemas externos**: ninguno afectado.

## Backend dependencies (archived changes)

Este change depende de orquestación backend que se entrega por separado. Si retomas este change tras una pausa, asegúrate de que los dos siguientes están mergeados antes de pasar de la task 1.3:

- **`add-iam-account-create-orchestration`** — handler orquestador que persiste account + user nested en cascada, valida unicidad de email/username/code con `ConflictException` localizada, computa server-side `dApplicationCodes` y `dPermissions` desde client+roles, valida no-escalado de privilegios del caller, expande tenants hijos con `hasAddChildTenants`. Sin este change, las mutaciones `iamCreateAccount` e `iamUpdateAccountById` no persisten el bloque `user` ni computan los campos derivados (rompe el form combinado de raíz).

  Archivado en: `openspec/changes/archive/add-iam-account-create-orchestration/`

- **`establish-cross-bc-ports-pattern`** — refactor interno de catalyst que sustituye el acoplamiento directo `IamModule.imports = [OAuthModule]` por el patrón Hexagonal (port `IIamClientReader` + adapter en o-auth + `BridgesModule` global). **Sin impacto en la API GraphQL pública**: el contrato `iamCreateAccount(payload)` no cambia. El frontend no necesita ajustes específicos para este change; solo es relevante saber que existe para no copiar accidentalmente el wiring "parche" del primer change.

  Archivado en: `openspec/changes/archive/establish-cross-bc-ports-pattern/`

## Cómo retomar este change

Cuando los dos changes backend anteriores estén archivados, ejecuta:

```bash
/opsx:apply extend-iam-account-form-with-user-and-tooltips
```

Arrancará automáticamente en la **task 1.4** (smoke test del create con payload combinado contra el backend ya orquestado). Las tasks 1.4 y 1.5 dejan de estar bloqueadas; el resto del checklist sigue secuencialmente desde Task 2 (composables `@aurora`).

Para consultar detalles del backend orquestado sin salir del flow:

```bash
bat openspec/changes/archive/add-iam-account-create-orchestration/design.md
bat openspec/changes/archive/add-iam-account-create-orchestration/specs/iam-account-create-orchestration/spec.md
```
