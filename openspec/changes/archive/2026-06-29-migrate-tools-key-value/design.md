## Context

`key-value` es el almacén de configuración aplicación-wide del BC `tools` en el Aurora legacy (aurora-front / aurora-back). El panel nuevo (aurora-catalyst) lo necesita como store transversal: cualquier BC podrá leer/escribir configuración tipada por clave. El schema ya vive en `blueprint/tools/key-value.aurora.yaml` con 9 tipos de valor (STRING, NUMBER, BOOLEAN, DATE, TIME, TIMESTAMP, OBJECT, ARRAY, SECRET), `isCached` (caché en memoria) e `isActive` (activación).

La forma del módulo es estándar (list + detail) y se genera con `catalyst generate`. Lo que NO es estándar y motiva este design es el código custom encima: (1) una API de configuración cross-BC con lectura cache-first y cifrado de SECRET, expuesta por un port; (2) un form rico que renderiza el control `value` distinto por tipo. La migración es "build-it-right": se corrigen los bugs reales del legacy en lugar de replicarlos.

El BC `tools` no tiene reglas de negocio crystallizadas en el catálogo (`blueprint/business-rules-index.json` no contiene `tools`), así que no hay invariantes BR que referenciar. Sí aplican varias Harness Rules (placement cross-BC, generated-code, módulos) — referenciadas por ID en las decisiones.

## Goals / Non-Goals

**Goals:**

- Generar el módulo `tools/key-value` (back + front) desde el YAML pulido, con CRUD estándar list + detail vía data-table.
- Portar la API de configuración cross-BC (`getKeyValue` / `setKeyValue`) AHORA, aunque no haya consumidor todavía en catalyst, con un port en `@bridges/tools/key-value/` listo para futuros consumidores.
- Implementar lectura **cache-first** que honra `isActive` y parsea por tipo, corrigiendo los bugs legacy.
- Cifrar SECRET con el mecanismo canónico `EncryptedValueObject` de core-back, no con `Crypt` manual disperso.
- Form rico: editores por tipo para `value` y selector `type` con opciones i18n'd.

**Non-Goals:**

- Construir un consumidor cross-BC de la API de configuración. El port se adelanta a la demanda; cablear un consumidor concreto es trabajo futuro.
- Migrar otros aggregates del BC `tools` (migration, procedure, webhook, webhook-log). Fuera de scope.
- Replicar el dead code del legacy (VO `isEncrypted` muerto, stubs inertes de event-handlers/sagas). Se eliminan.
- Cambiar el motor de cifrado de Aurora. Se usa `EncryptedValueObject` tal cual lo expone core-back.
- Tocar el codegen del CLI (aurora-catalyst-cli) salvo que el form rico requiera cambios de template `.eta` — en ese caso se cambia de modo a framework y se testea el template, no la salida regenerable.

## Decisions

### Decisión 1: Ubicación de la API de configuración + port cross-BC

**Elección**: implementar un servicio inyectable (p.ej. `ToolsKeyValueConfigService`) bajo `@app/tools/key-value/shared/services/` (o `shared/functions/` según convención del backend skill), con los métodos `getKeyValue` / `setKeyValue`. EXPONER el contrato como un **port** en `@bridges/tools/key-value/ports/` con su adapter, de forma que cualquier consumidor cross-BC futuro se cablee al token del port y nunca a la clase concreta.

**Alternativas consideradas**:

- *Servicio interno sin port, expuesto por export del módulo*. Más simple hoy (no hay consumidor), pero rompe HR-BRIDGES-001 / HR-PORTS-001 en cuanto aparezca el primer consumidor cross-BC: ese consumidor importaría la clase concreta o `ToolsModule` entero, reintroduciendo el acoplamiento. El usuario decidió portar la API ahora precisamente para dejar el contrato listo.
- *Port en territorio del consumer (read-port clásico)*. No aplica: no hay consumer con vocabulario propio todavía. El contrato es ofrecido por `tools` como supplier; el port vive en territorio del supplier (`@bridges/tools/key-value/`), siguiendo la variante de la skill `catalyst-cross-bounded-context-ports` para puertos ofrecidos por el supplier.

**Rationale**: HR-BRIDGES-001 (cross-BC en `@bridges/`) y HR-PORTS-001 (inversión de dependencias vía port/adapter). El servicio interno orquesta caché/DB/cifrado; el port expone solo el contrato mínimo (`getKeyValue(key): Promise<...>` / `setKeyValue(key, value, type): Promise<void>`). El adapter traduce del servicio interno al DTO del port. Se usa `useExisting` en el bridge entry para una sola instancia (singleton). Variante **zero-leak** preferida (registro del adapter en `ToolsModule`, export solo del adapter) por ser el default del repo desde la Fase 2 del refactor cross-BC y porque la configuración puede contener secretos.

### Decisión 2: Cifrado de SECRET con `EncryptedValueObject`

**Elección**: cifrar SECRET con `Crypt.encryptWithAuroraPublicKey` / `Crypt.decryptWithAuroraPrivateKey` de `@aurorajs.dev/core-back`, llamado de forma **centralizada en UN solo lugar** (`ToolsKeyValueConfigService`), condicionado a `type === SECRET`. El problema del legacy NO era usar `Crypt`, sino **dispersarlo** por cada handler (de ahí el bug de cifrado en update); centralizarlo en el servicio lo resuelve.

**Spike resuelto (Fase A, tarea 2.1)**: NO existe un tipo de field-schema declarativo para cifrado reversible — el registro `typeHandlers` de core-back tiene `password` (bcrypt, irreversible) pero ningún `secret`/`encrypted`. `EncryptedValueObject` es una clase **abstracta** que internamente envuelve exactamente esos mismos métodos `Crypt`; usarla exigiría subclasearla. Decisión del usuario: usar `Crypt` directo centralizado (no subclasear el VO), porque ambos comparten el mismo motor de cifrado y la subclase solo añadiría ceremonia para un único agregado (YAGNI). El intento original de la Decisión 2 (centralizar, no dispersar) se cumple igual.

**Alternativas consideradas**:

- *`Crypt.encryptWithAuroraPublicKey` manual en cada handler* (lo que hacía legacy). Disperso, fácil de olvidar en una ruta (de hecho el legacy tenía el bug de cifrado en update), y no testeable de forma centralizada.
- *Un VO `Password`/field-schema `type: 'password'`*. No encaja: `password` hace bcrypt (hash unidireccional). SECRET necesita cifrado **reversible** (se descifra al leer), que es exactamente lo que ofrece `EncryptedValueObject` (clave pública/privada Aurora).

**Rationale**: centralizar el cifrado en el VO canónico elimina la dispersión y el caso borde de update. La verificación previa evita asumir un wiring que no exista: el campo `value` en el YAML es `text` (no hay `type: secret` nativo en field-schema), así que el cifrado/descifrado probablemente vive en el servicio de configuración y en los handlers de write, condicionado a `type === SECRET`. Esto se confirma en la tarea de spike antes de implementar.

### Decisión 3: `detailMode: view`, no dialog

**Elección**: `front.detailMode: view` (ruta full-page) para el form de `key-value`. Contrasta con `tag`, que usa `dialog` por tener un form trivial.

**Alternativas consideradas**:

- *`dialog`*. Insuficiente: el form es rico — editor JSON para OBJECT/ARRAY, date/time pickers, password con reveal para SECRET. Un dialog no da espacio y los editores complejos quedan apretados. Además, el ruleset de form composition (`catalyst-form-composer-auditor`) ignora `tab` en dialog mode, lo que limitaría la organización si se quisiera agrupar.

**Rationale**: el form rico necesita espacio (regla "vertigo at the void" / "visual stress" del form-composer-auditor: >5 campos o editores complejos → view). Es meta-propiedad del schema (`front.detailMode`), así que vive en el YAML (HR-CODEGEN-001) y el codegen propaga.

### Decisión 4: `getKeyValue` con lectura cache-first

**Elección**: `getKeyValue(key)` lee **cache-first**: comprueba caché → si miss, va a DB → si el registro tiene `isCached: true`, repobla la caché. Solo devuelve valores con `isActive: true`. Parsea el `value` según `type` antes de devolver.

**Alternativas consideradas**:

- *Lectura siempre desde DB* (lo que hacía legacy de facto — nunca leía caché). Anula el propósito de `isCached`; cada lookup pega a la DB. Bug a corregir.
- *Cache-aside con TTL*. Sobre-ingeniería para esta migración; `isCached` es un flag booleano por registro, no una política de expiración. YAGNI (HR-MODES-001, solution mode).

**Rationale**: corrige el bug legacy donde `isCached` quedó medio implementado. El orden (caché → DB → repoblar) es la semántica esperada de un store de configuración: lectura rápida para los valores marcados como cacheables, fallback consistente para el resto. La caché usa el `CacheModule` ya disponible en `SharedModule` (global).

### Decisión 5: Parse por tipo en lectura (fix de bugs legacy)

**Elección**: en la ruta de lectura, parsear `value` (almacenado como `text`) según `type`: BOOLEAN→boolean, NUMBER→number, OBJECT/ARRAY→`JSON.parse`, SECRET→descifrado vía `EncryptedValueObject`, STRING→string, DATE/TIME/TIMESTAMP→tipo temporal apropiado. Referencia: estas son las correcciones a los bugs legacy (DATE/TIME/TIMESTAMP devolvían `undefined`).

**Rationale**: el legacy devolvía `undefined` para fechas/horas porque no las parseaba. El parse centralizado en el servicio de configuración garantiza que todos los consumidores reciban el tipo correcto. El mapeo por tipo es exhaustivo (los 9 tipos del enum), con un default defensivo que falla ruidosamente si aparece un tipo no contemplado (no un silencioso `undefined`).

### Decisión 6: Estrategia de tests y runner

**Elección**: TDD activo (red → green → refactor, `superpowers:test-driven-development`) para TODO el código hand-written: el servicio de configuración (parse por tipo, cache-first, cifrado), los handlers refinados (ruta de update con `type`+`value`), el adapter del port, y el form rico del frontend.

- Runner backend: `pnpm --filter aurora-back test` (scope al fichero/paquete bajo prueba, no la suite entera).
- Runner frontend: `pnpm --filter aurora-front test` (scope al componente del form).

Los archivos generados por `catalyst generate` (`@aurora-catalyst-generated`) están EXENTOS de TDD: se testean a nivel de template `.eta` en framework mode, nunca sobre la salida regenerable. Gotcha conocido: `@ApplySchema` / `@Format` / `@Sanitize` disparan en `TestingModule`, así que el payload de un test se transforma antes de llegar al mock del servicio — los tests del servicio de configuración deben tenerlo en cuenta.

**Rationale**: el config.yaml exige secuenciar las tareas test-first y dar un runner concreto para que `apply` lo ejecute. El código de configuración (cifrado + cache-first) es exactamente el tipo de lógica que un test tautológico dejaría pasar, así que el gate de verificación juzgará la CALIDAD de los tests (¿fallaría el test si rompo el cifrado?).

### Decisión 7: Gates de verificación (Complex + superficie de seguridad)

**Elección**: gate final `judgment-day` (Complex tier, doble review a ciegas → fix → re-juicio) en contexto fresco, NO por el implementador. Además, como el cambio toca la superficie de seguridad (cifrado de SECRET + store de configuración que puede contener secretos), gate `/security-review` sobre el diff en contexto fresco ANTES del gate final; los hallazgos confirmados se arreglan antes de `judgment-day`.

**Rationale**: la regla de seguridad es surface-based, ortogonal al tier — el cifrado y el manejo de secretos la disparan. La regla de verificación es por tier — Complex → `judgment-day`. Ambos quedan materializados como tareas en `tasks.md` para que el gate sea auditable.

## Risks / Trade-offs

- **Riesgo: el wiring exacto de `EncryptedValueObject` no está confirmado** (¿field-schema declarativo vs uso explícito en servicio?). → Mitigación: tarea de spike de verificación ANTES de implementar la ruta de SECRET; si el spike revela que core-back no expone un tipo declarativo para cifrado reversible, se usa el VO explícito en el servicio/handler condicionado a `type === SECRET`.
- **Riesgo: el adapter cross-BC sin consumidor podría quedar como dead code** → Aceptado conscientemente: el usuario decidió portar la API ahora. El port + adapter quedan testeados (el adapter tiene su spec) y documentados; el primer consumidor cross-BC se cablea al token sin reescribir nada.
- **Riesgo: el form rico hand-written diverge del template del codegen en futuras regeneraciones** → Mitigación: el `value` por tipo es lógica custom genuina; vive en el `*-form.component.ts` editado, y `.origin` reconcilia (HR-CODEGEN-001). Si el patrón "control por tipo" debiera generalizarse, se sube al template `.eta` en framework mode (no se parchea la salida).
- **Trade-off: cache-first añade complejidad sobre lectura directa** → Aceptado: corrige el bug legacy y es la semántica esperada del `isCached`. La complejidad está acotada al servicio de configuración (un solo lugar).
- **Trade-off: `detailMode: view` consume una ruta full-page para un aggregate de configuración** → Aceptado: el form rico lo justifica; un dialog dejaría los editores complejos apretados.
- **Riesgo: parse por tipo con un tipo no contemplado** → Mitigado: default defensivo que lanza error ruidoso en lugar del `undefined` silencioso del legacy. El enum tiene 9 valores fijos; el switch los cubre todos.

## Migration Plan

1. **Pulir el schema** `blueprint/tools/key-value.aurora.yaml` (tipos, descripciones, `front.detailMode: view`, índices < 63 chars, i18n del selector `type`). Validar contra la skill `catalyst-schema`.
2. **Generar el módulo backend** con `catalyst generate back module --name=tools/key-value`. Reconciliar `.origin` si aparecen. Verificar registro en `tools.module.ts`.
3. **Spike de cifrado**: verificar el wiring de `EncryptedValueObject` (field-schema vs servicio). Documentar el hallazgo.
4. **Código custom backend (TDD)**: servicio de configuración cache-first + parse por tipo + cifrado SECRET; refinar handlers CRUD (ruta de update con `type`+`value`); port + adapter + bridge en `@bridges/tools/key-value/`. Test-first cada pieza.
5. **Generar el módulo frontend** con `catalyst generate front module --name=tools/key-value`. Reconciliar `.origin`. Registrar navegación + rutas + i18n del BC.
6. **Código custom frontend (TDD)**: form rico con editores por tipo + selector `type` i18n'd. Test-first el componente del form.
7. **Eliminar dead code** legacy que no aplique (VO `isEncrypted`, stubs inertes).
8. **Gate de seguridad**: `/security-review` sobre el diff en contexto fresco. Fix de hallazgos confirmados.
9. **Gate de verificación**: `judgment-day` (doble review a ciegas) en contexto fresco. Fix + re-juicio.
10. **Validación final**: `openspec validate migrate-tools-key-value --type change --strict`; `pnpm --filter aurora-back test` + `pnpm --filter aurora-front test` verdes; smoke check del CRUD + lectura de configuración.

**Rollback**: revertir el commit elimina el módulo nuevo (no hay migración de datos destructiva; el aggregate es nuevo en catalyst). El schema YAML permanece (solo pulido).

## Open Questions

- ~~**¿`EncryptedValueObject` se aplica vía un tipo de field-schema declarativo o explícitamente en el servicio?**~~ **RESUELTO** (spike Fase A 2.1): explícito en el servicio. No hay tipo declarativo para cifrado reversible; se usa `Crypt` directo centralizado en `ToolsKeyValueConfigService` condicionado a `type === SECRET`. Ver Decisión 2.
- **¿Variante canónica o zero-leak para el port cross-BC?** Hipótesis: zero-leak (registro del adapter en `ToolsModule`, export solo del adapter), por ser el default del repo desde la Fase 2 del refactor cross-BC y porque la configuración puede contener secretos. Se confirma al revisar el estado actual de `@bridges/` durante apply.
