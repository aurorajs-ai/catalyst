## Why

El generador del CLI emite un bug de runtime en el Sequelize repository de TODO aggregate con many-to-many: `createdAggregateHook` accede `aggregate.<m2mProp>.length` sin guard contra `undefined`. Cuando un cliente hace `POST /api/<bc>/<aggregate>/create` sin incluir el campo m2m en el payload (legítimo — es `type: 'relationship' nullable` en el YAML y opcional en el DTO generado), el hook crashea con `TypeError: Cannot read properties of undefined (reading 'length')`. El error es **post-insert**: el aggregate SÍ se persiste, pero la respuesta HTTP es 409 con mensaje críptico, haciendo el síntoma muy confuso de debuggear.

El patrón correcto ya existe en el mismo fichero: `updatedByIdAggregateHook` (línea 76 del template) usa `Array.isArray(aggregate?.<m2mProp>)` como guard. La inconsistencia entre create y update hooks es evidencia adicional del defecto.

Descubierto accidentalmente durante la verificación live del change archivado `emit-relation-field-schema-entries` (task 7.5 — POST create account con nested user password). Afecta a todos los aggregates con many-to-many en todos los proyectos Aurora regenerados: `iam/account` (roles + tenants), `iam/role` (accounts + permissions), `iam/permission` (roles), `iam/tenant` (accounts), `kitchen-sink/my-module` (roles), `o-auth/application` (clients), `o-auth/client` (applications), `production-planning/production-order-position` (accounts), etc.

## What Changes

- Corregir la plantilla `src/templates/codegen/backend/@app/__module_name__/infrastructure/sequelize/__bounded_context_name__-sequelize-__module_name__.repository.ts.eta` línea 49 del actual branch `createdAggregateHook`: reemplazar `if (aggregate?.<prop>.length > 0)` por el patrón ya usado en el update hook (línea 76) — `if (Array.isArray(aggregate?.<prop>) && aggregate.<prop>.length > 0)`. El `&& length > 0` se mantiene para evitar un `$add([])` no-op (el update hook omite el check porque `$set([])` sí tiene semántica — remover asociaciones).
- Añadir un test unitario / render que reproduzca el bug con un aggregate sintético con m2m y verifique que el output generado no accede `.length` sobre un valor potencialmente undefined.
- Ejecutar el generator sobre un aggregate real con m2m (p.ej. `iam/account` en aurora-catalyst) tras el fix y verificar que el POST create sin `roleIds`/`tenantIds` ya no crashea el hook.
- Actualizar `CHANGELOG.md` con una entrada "Fixed" en la sección Unreleased.
- Sin impacto en el runtime pipeline — es puramente fix de codegen. Sin cambios de contrato en YAMLs, sin cambios en DTOs, sin cambios en API. El único efecto observable es que los endpoints deja de crashear en el caso de m2m no enviado.

## Capabilities

### New Capabilities

- `sequelize-repository-generator`: contrato del código generado para el Sequelize repository por módulo. Define la estructura del `createdAggregateHook` y `updatedByIdAggregateHook` para aggregates con many-to-many, incluyendo los guards defensivos contra `undefined` en los arrays m2m del payload. Captura el patrón existente (ya correcto en el update hook) como el estándar para TODOS los hooks que iteren sobre m2m opcionales.

### Modified Capabilities

_Ninguna._ El fix no toca `field-schema-generator` ni `preservation-regions` — es un branch independiente del generador.

## Impact

- **Código afectado**:
  - `src/templates/codegen/backend/@app/__module_name__/infrastructure/sequelize/__bounded_context_name__-sequelize-__module_name__.repository.ts.eta` (1 línea cambia).
  - Posible test de render nuevo bajo `test/generator/engine/` para prevenir regresión.
  - `CHANGELOG.md`: entrada Fixed.
- **Output de consumers**: tras ejecutar `catalyst load back module --name=<bc>/<aggregate> --force` post-update, los `*-sequelize-<module>.repository.ts` de aggregates con m2m se regeneran. El diff es exactamente una línea por cada m2m en el hook create: `if (aggregate?.<prop>.length > 0)` → `if (Array.isArray(aggregate?.<prop>) && aggregate.<prop>.length > 0)`.
- **Backward compat del CLI**: regeneración produce diff mínimo (1 línea por m2m). Consumers que no regeneren siguen funcionando con el bug, que solo se manifiesta si los clientes omiten el campo m2m en payloads de create — workaround hasta ahora implícito era "siempre enviar `roleIds: []` y `tenantIds: []` aunque estén vacíos".
- **Versionado**: patch bump (fix sin nuevas capabilities externas al generador). Documentar en CHANGELOG.
- **Riesgos**:
  - Bajo. El fix copia el patrón ya presente en el mismo fichero (update hook), probado en producción.
  - El único caso edge es si el hook se invoca con `aggregate = null` (no solo undefined prop): el `?.` sobre `aggregate` lo maneja tanto antes como después del fix.
- **Rollback**: revertir la línea 49 del template. Proyectos que ya regeneraron mantienen el fix en su output hasta que regeneren con la versión rollback.
