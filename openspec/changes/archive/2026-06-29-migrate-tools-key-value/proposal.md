## Why

El aggregate `key-value` (BC `tools`) existe en el Aurora legacy (aurora-front / aurora-back) como almacén de configuración aplicación-wide: pares clave-valor tipados (STRING, NUMBER, BOOLEAN, DATE, TIME, TIMESTAMP, OBJECT, ARRAY, SECRET) con caché y control de activación. El panel nuevo (aurora-catalyst) todavía no lo tiene, y el control-plane lo necesita como store de configuración transversal consumible por cualquier BC.

La migración NO es un copy-paste fiel: el código legacy arrastra bugs reales que se corrigen en esta migración (decisión "build-it-right" tomada en explore). En concreto, en legacy: `getKeyValue` nunca leía de caché (`isCached` quedó medio implementado), los tipos DATE/TIME/TIMESTAMP devolvían `undefined` al leer (no se parseaban), `isActive` se ignoraba en la ruta de lectura de configuración, y la ruta de update tenía un caso borde de cifrado cuando `type` y `value` cambiaban a la vez. El cifrado de SECRET se hacía con llamadas manuales a `Crypt` dispersas en los handlers en vez de un mecanismo canónico.

El schema ya está en `cliter/tools/key-value.aurora.yaml` (solo necesita pulido). La forma del módulo es estándar (list + detail vía data-table) pero lleva código custom encima: una API de configuración cross-BC (`getKeyValue` / `setKeyValue`) y un form rico con editores por tipo. Por volumen de código custom y por el wiring cross-BC, este cambio es **Complex tier** — SDD obligatorio, TDD activo en el código hand-written, y gate de verificación `judgment-day` antes del cierre.

## What Changes

- **Pulir el schema** `cliter/tools/key-value.aurora.yaml` antes de generar: validar tipos, descripciones, longitudes de índice (límite 63 chars de PostgreSQL), `front.detailMode: view` (el form rico necesita espacio), y opciones de i18n para el selector `type`. El schema es la fuente de verdad — cualquier cambio expresable en YAML vive ahí (HR-CODEGEN-001).
- **Generar el módulo estándar** (backend + frontend) con `catalyst generate` desde el YAML: controllers/resolvers/dto/graphql en `@api/tools/key-value`, handlers/services/field-schema/model/repo en `@app/tools/key-value`, registrados en `@api/tools/tools.module.ts` por barrel-and-spread (sin shadow module — HR-MODULES-001). En frontend: data-access (graphql, list-config, detail-config, resolvers) + features (list, form) bajo `tools/key-value`, navegación e i18n a nivel BC.
- **Código backend custom (hand-written) — fix de bugs legacy**:
  - **Parse por tipo en lectura**: BOOLEAN→boolean, NUMBER→number, OBJECT/ARRAY→JSON, SECRET→descifrado, STRING→string, DATE/TIME/TIMESTAMP→tipo apropiado. Corrige el `undefined` legacy para fechas/horas.
  - **Cifrado de SECRET canónico** vía `EncryptedValueObject` de `@aurorajs.dev/core-back` (envuelve `Crypt.encryptWithAuroraPublicKey` / `decryptWithAuroraPrivateKey`), NO llamadas manuales a `Crypt` dispersas. Una tarea VERIFICA cómo cablearlo (tipo de field-schema vs uso explícito del VO en el servicio/handler).
  - **API de configuración cross-BC** `getKeyValue` / `setKeyValue` como servicio inyectable bajo `@app/tools/key-value/shared/` (services o functions según convención backend), con lectura **cache-first** (caché → DB → repoblar caché cuando `isCached`), honrando `isActive`. Corrige que legacy nunca leía caché ni respetaba `isActive`.
  - **Port + adapter en `@bridges/tools/key-value/`** para que futuros consumidores cross-BC se cableen al port (HR-BRIDGES-001 / HR-PORTS-001). No hay consumidor todavía; el port se adelanta a la demanda por decisión del usuario (portar la API ahora).
  - **Ruta de update**: cifrado correcto cuando `type` y `value` cambian juntos.
  - **Eliminar dead code** del legacy: sin VO `isEncrypted` muerto, sin stubs inertes de event-handlers/sagas salvo que se necesiten.
- **Código frontend custom (hand-written) — form rico por tipo**: el control `value` se renderiza distinto según `type` — editor JSON con validación (OBJECT/ARRAY), switch/toggle (BOOLEAN), input numérico (NUMBER), date picker (DATE), time picker (TIME), datetime (TIMESTAMP), password con reveal (SECRET), texto (STRING). El selector `type` con opciones i18n'd (legacy hardcodeaba los enum crudos). Listado estándar vía data-table.

## Capabilities

### New Capabilities

- `tools-key-value`: almacén de configuración clave-valor aplicación-wide en el panel aurora-catalyst, con tipado por valor (9 tipos), caché y activación. Incluye el CRUD estándar (list + detail vía data-table, form rico con editores por tipo) y la API de configuración cross-BC `getKeyValue` / `setKeyValue` con lectura cache-first, honrando `isActive`, parseando por tipo y cifrando SECRET vía `EncryptedValueObject`.

## Business rules affected

None.

## Harness rules applicable

- **HR-CODEGEN-001** (blocking) — COMPLY. Los archivos generados por `catalyst generate` (handlers/services/field-schema/model/repo CRUD, controllers/resolvers/dto/graphql, configs frontend) llevan `@aurora-catalyst-generated`, son editables, y `.origin` reconcilia en regeneraciones. El código custom (parse por tipo, servicio de configuración) se añade encima de los generados sin crear módulos paralelos.
- **HR-MODULES-001** (blocking) — COMPLY. El módulo se registra en el `@api/tools/tools.module.ts` generado por barrel-and-spread; no se crea un shadow module para alojar el código custom.
- **HR-BRIDGES-001** (blocking) — COMPLY. El port y el adapter de la API de configuración cross-BC viven en `@bridges/tools/key-value/` (ports + adapters); ningún `@app/<bc>` importa otro `@app/<other-bc>`.
- **HR-PORTS-001** (blocking) — COMPLY. La dependencia cross-layer se invierte vía port (contrato) + adapter, no inyectando la clase concreta del supplier.
- **HR-FLOWS-001** (blocking) — COMPLY. Si la API de configuración necesitara un flujo hand-written con transportes propios, seguiría barrel-and-spread + composite handler único. En esta migración la API es un servicio inyectable + port, no un flujo multi-transporte, así que la regla se honra por no introducir dispatch duplicado entre transportes.
- **HR-ACL-001** (blocking, content-blocked) — COMPLY. El adapter cross-BC importa el tipo canónico del aggregate desde `@api/graphql` (o el DTO mínimo del consumer) sin `as unknown as` double cast.
- **HR-BARRELS-001** (informational) / **HR-BARRELS-002** (blocking) — COMPLY. Importaciones por barrel de módulo / sub-barrel; los adapters cross-BC se exponen en su sub-barrel `@bridges/tools/key-value/adapters`, el contrato en el barrel del módulo.
- **HR-MODES-001** (informational) — COMPLY. Se trabaja en solution mode salvo en el pulido del template/eta si el form rico requiriera generación (entonces framework mode). El código custom es targeted al campo `value` y a la ruta de configuración, sin loops defensivos genéricos.

## Impact

- **Schema afectado**:
  - `cliter/tools/key-value.aurora.yaml` — pulido (tipos, descripciones, `front.detailMode: view`, índices, i18n del selector `type`).
- **Backend — código generado** (`catalyst generate`, editable, `@aurora-catalyst-generated`):
  - `backend/src/@api/tools/key-value/**` — controllers, resolvers, dto, graphql, barrel.
  - `backend/src/@app/tools/key-value/**` — application/<op> (handlers + services CRUD), domain (field-schema), infrastructure/sequelize (model + repo), barrel.
  - `backend/src/@api/tools/tools.module.ts` — registro del módulo por barrel-and-spread.
- **Backend — código custom (hand-written)**:
  - `backend/src/@app/tools/key-value/shared/` — servicio de configuración cache-first (`getKeyValue` / `setKeyValue`) con parse por tipo + cifrado SECRET vía `EncryptedValueObject`.
  - Handlers CRUD generados, refinados con el parse/cifrado correcto (ruta de update con `type`+`value`).
  - `backend/src/@bridges/tools/key-value/ports/**` — port (interface) + token del contrato de configuración.
  - `backend/src/@bridges/tools/key-value/adapters/**` — adapter que implementa el port.
  - `backend/src/@bridges/bridges.module.ts` — registro del bridge (o variante zero-leak en `ToolsModule`).
- **Frontend — código generado** (`catalyst generate`, editable):
  - `frontend/src/app/domains/admin/bounded-contexts/tools/key-value/**` — data-access (graphql, list-config, detail-config, resolvers) + features (list, form).
  - `frontend/src/app/.../tools/tools.navigation.ts`, `tools.routes.ts`, `tools-icons.providers.ts`.
- **Frontend — código custom (hand-written)**:
  - `*-form.component.ts` — control `value` con editores por tipo (JSON, switch, number, date/time/datetime, password+reveal, text) y selector `type` i18n'd.
  - `frontend/public/i18n/tools/{en,es}.json` — claves de entidad + opciones del selector `type`.
  - `navigation-data.ts` + `domains/admin/routes.ts` — registro de la navegación y rutas del BC.
- **Dependencias externas**: `EncryptedValueObject` de `@aurorajs.dev/core-back` (ya en el stack). Ninguna nueva.
- **Sistemas externos**: ninguno afectado. La API de configuración es interna; aún sin consumidor cross-BC.
- **Seguridad**: toca la superficie de seguridad (cifrado de SECRET + store de configuración) → gate `/security-review` antes del gate de verificación final.
