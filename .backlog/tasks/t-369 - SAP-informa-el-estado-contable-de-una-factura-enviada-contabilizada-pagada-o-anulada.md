---
id: T-369
title: >-
  SAP informa el estado contable de una factura enviada: contabilizada, pagada o
  anulada
status: Done
assignee: []
created_date: '2026-11-05T19:37:00Z'
updated_date: '2026-11-10T13:49:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
dependencies:
  - T-367
  - T-368
  - T-374
priority: medium
type: feature
ordinal: 241001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una factura termina en ARCHIVED y el portal no sabe qué pasa después en el ERP. Desde SAP quieren llamar al portal e indicar si una factura está contabilizada, pagada o anulada.
Evidencia: petición de IAG7 (2026-11-05). Los issues no sirven: cada issue es el motivo de un estado (BR-BPP-PURCHASE-INVOICE-HEADER-051 y -052). Nuevos estados tras ARCHIVED tampoco: ARCHIVED es el final del trabajo del portal y el estado del ERP es otra dimensión.
Decisión de la sesión (2026-11-05): una segunda máquina de estados en erpStatusId (depende de la clave entityType + field), con los estados sembrados POSTED, PAID y CANCELLED, que el cliente puede ampliar, ordenar, colorear y traducir sin despliegue. Una additionalApi recibe el id del header de la factura y el código del estado, y llama al puerto transition; su autenticación es la misma que la de download-supplier-document (@Auth con un permiso propio, asignado al rol del cliente OAuth de SAP). Toca una API pública nueva: pasa /security-review antes del juez.

Experimento: vía directa con plan (doc-14). Escribir el Implementation Plan antes de la primera delegación. Antes de push: node scripts/packager/publish.mjs (BC espejado en packages/cli).

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/purchase-invoice-header/

Files to touch:
- blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml
- blueprint/business-partner-portal/business-rules/purchase-invoice-header.md
- blueprint/business-partner-portal/processes.yaml
- blueprint/business-partner-portal/CONTEXT.md
- backend/src/@app/business-partner-portal/purchase-invoice-header/
- backend/src/@api/business-partner-portal/purchase-invoice-header/
- backend/src/@api/graphql.ts
- backend/src/database/migrations/
- backend/src/i18n/en/business-partner-portal.json
- backend/src/i18n/es/business-partner-portal.json
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/
- frontend/src/app/aurora.types.ts
- frontend/public/i18n/business-partner-portal/en.json
- frontend/public/i18n/business-partner-portal/es.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La factura tiene una relación erpStatusId gobernada por su propia máquina de estados, con POSTED, PAID y CANCELLED sembrados una sola vez
- [x] #2 Una API para SAP recibe el id del header y el código del estado del ERP y mueve la factura por el puerto transition, dejando fila de historial
- [x] #3 La API rechaza una factura que no está en SENT o ARCHIVED, un código desconocido y una transición que la máquina no permite, con errores traducidos
- [x] #4 La API exige un permiso propio con @Auth, el mismo mecanismo que download-supplier-document
- [x] #5 Informar el estado del ERP no cambia stateId: la factura sigue en ARCHIVED
- [x] #6 El listado y el detalle de la factura muestran el estado del ERP con su color y su nombre en el idioma del panel
- [x] #7 Cada criterio de dominio cita su regla de negocio (nueva o existente) o su sección de CONTEXT.md
- [x] #8 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Experimento T-351: vía directa con plan (doc-14), sin SDD.

## 1. Catálogos consultados
- Reglas de negocio BPP / PURCHASE-INVOICE-HEADER: -049 (tabla de negocio sin MOVE_TO_STATE), -050 (envío a SENT), -051 (estado e issues separados), -057 (bloqueo de edición), -058 (SENT con ARCHIVE_FAILED). Sin contradicción: el estado ERP es otra dimensión y no toca stateId ni issues.
- BR-BPP-SUPPLIER-DOCUMENT-022: patrón del permiso propio de download-supplier-document.
- BR-AUTOMATION-STATE-MACHINE-004: entrada con cuenta = fila con cuenta (caso 1); transición manual = fila con cuenta (caso 3). Se cumple con transiciones manuales; no se deroga nada.
- Harness (byPath): HR-BARRELS-002, HR-CODEGEN-001, HR-PERSISTENCE-001, HR-FLOWS-001, HR-ACL-001 (blocking, activas); HR-BARRELS-005 (informativa). Ningún VIOLATE previsto.
- Procesos: review-supplier-invoice termina antes del envío; ningún proceso cubre lo posterior a SENT/ARCHIVED.

## 2. Declaraciones
- Procesos: business-partner-portal.report-erp-accounting-status — nuevo (SAP informa el estado contable de una factura enviada). review-supplier-invoice: sin cambios.
- Reglas de negocio: mantiene -049, -050, -051, -057, -058, BR-AUTOMATION-STATE-MACHINE-004. Nuevas:
  - BR-BPP-PURCHASE-INVOICE-HEADER-065: segunda máquina en erpStatusId (entityType + field). PENDING es el estado mínimo inicial; POSTED, PAID y CANCELLED y sus transiciones manuales se siembran una vez (initialConfiguration), sin roles. erpStatusId vacío = SAP todavía no informó. Informar el estado ERP no cambia stateId.
  - BR-BPP-PURCHASE-INVOICE-HEADER-066: la API report-erp-status (permiso propio con @Auth). Solo SENT o ARCHIVED; código desconocido y transición no permitida se rechazan con error traducido; el mismo código otra vez es una transición no permitida. Primer aviso: enter(PENDING) y transition(código) en una transacción. El historial guarda la cuenta de servicio de SAP. Sin rol asignado a la transición, se rechaza (fail-closed).
- Harness: HR-FLOWS-001 COMPLY (handler compuesto propio); HR-PERSISTENCE-001 COMPLY (update por el servicio de update, diffAtomic); HR-CODEGEN-001 COMPLY (controller y handler manuales con cabecera MANUALLY MAINTAINED); HR-BARRELS-002 COMPLY (puertos desde @bridges/automation/state-machine/index.js); HR-ACL-001 COMPLY.
- Permisos: documentados en BR-...-066 y en CONTEXT.md (el administrador asigna a la cuenta SERVICE de SAP un rol con el permiso, y el mismo rol a las transiciones del estado ERP; client_credentials recalcula los permisos en cada token).

## 3. Diseño
Decisiones de la sesión 2026-11-10:
- Entrada en la máquina (A: POSTED inicial; B: PENDING inicial con entrada en el primer aviso; C: PENDING con entrada al pasar a SENT). Elegida B: no toca el flujo de envío ni necesita migración de historial; A rechaza un primer aviso PAID.
- Modo de las transiciones (A: automáticas, fila sin cuenta; B: manuales, fila con la cuenta). Elegida B: el historial registra la cuenta de servicio sin derogar BR-AUTOMATION-STATE-MACHINE-004. Ninguna operación del panel mueve erpStatusId.
Forma:
- YAML: erpStatusId (id, nullable, readOnly) many-to-one a AutomationStateMachineState, field erpStatus, avoidConstraint. additionalApi business-partner-portal/purchase-invoice-header/report-erp-status, mutation/post, excludedLayers [graphql, ui]. Body: id del header + código del estado ERP.
- Migración: ADD COLUMN erp_status_id uuid (nullable). La máquina se siembra en el arranque por el registrador, no en SQL.
- Registro: segunda declaración (field erpStatusId) junto a la de stateId; constantes de códigos sin cadenas sueltas.
- Handler: no reutiliza StateMoverService (atado a stateId y a sus efectos). Una transacción: leer la cabecera; comprobar stateId en SENT/ARCHIVED con las constantes STATE; resolver el código con findStateByCode; si erpStatusId es null, enter; transition manual con currentAccount; update de erpStatusId.
- Errores: ConflictException 409 con statusCode y translation business-partner-portal.error.*, como el resto de la cabecera; 404 si la factura no existe; los rechazos de la máquina llegan traducidos desde automation.
- Front: columna erpStatus en el listado y badge en el detalle, reutilizando PurchaseInvoiceHeaderStateBadge; erpStatus en el documento GraphQL. Comprobar qué hace el timeline con las filas de la segunda máquina (stateHistories une por itemId) y que ningún código toma la última fila como estado actual.
Tests: spec del handler (vitest, TDD) + e2e en backend/test/acceptance/business-partner-portal/ calcado de purchase-invoice-download-supplier-document.e2e-spec.ts (200, 401, 403, 404, 409 no enviada, código desconocido, transición no permitida, sin rol en la transición, stateId sin cambios, fila de historial con la cuenta).
Runner: pnpm --filter aurora-back test src/@app/business-partner-portal/purchase-invoice-header/

## 4. Pasos
1. YAML (.module.yaml) + catalyst generate + reconciliar .origin; migración con pnpm db:generate; pnpm front:graphql:types.
2. Test que falla del registro de la segunda máquina → declaración.
3. Semilla del permiso (bloque hand-added junto a downloadSupplierDocument) + su test en el seed spec.
4. Tests que fallan del handler (no enviada, código desconocido, primer aviso con enter, transición, stateId intacto) → handler y controller manual.
5. e2e que falla → cableado y errores i18n (backend businessPartnerPortal.json y frontend business-partner-portal/{en,es}.json).
6. Front: columna y badge del detalle; revisar el timeline.
7. Docs: reglas -065 y -066, proceso nuevo, CONTEXT.md (operación, permiso, configuración del rol).
8. node scripts/packager/publish.mjs; Prettier y lint de barrels.
9. Puertas: /security-review (API pública nueva) → judgment-day dos jueces con veredicto doble (defectos y conformidad) → comprobación de requisitos de dominio en contexto nuevo; /code-review high si el espejo de packages/ entra en el diff.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Paso previo al llevar T-368 a IAG7 (local y desarrollo)

T-368 (PR #660) identifica la máquina de estados por `entityType + field`. Al hacer `catalyst upgrade` en IAG7, `drizzle-kit generate` no basta, por dos motivos:

1. La migración generada añade `field` como `NOT NULL` sin valor por defecto y falla con las máquinas existentes. Editar su `migration.sql` igual que `backend/src/database/migrations/drizzle/20261107212415_state-machine-machine-field/migration.sql` de catalyst: `ADD COLUMN ... DEFAULT 'stateId' NOT NULL`, después `ALTER COLUMN "field" DROP DEFAULT`, y el cambio de índice único a `(entity_type, field)`.
2. Las reglas guardadas tienen `stateCode` sin campo y `MOVE_TO_STATE` falla al ejecutarlas. Crear una migración de datos con `pnpm db:generate --name move-to-state-state-code-with-field --custom` y copiar el `UPDATE` de `backend/src/database/migrations/drizzle/20261107212445_move-to-state-state-code-with-field/migration.sql` de catalyst (idempotente).

Después: `pnpm front:graphql:types` a mano (lo exige todo upgrade) y comprobar que los consumidores de IAG7 pasan `field` en registro, lector, transicionador y enlace `stateMachines` (el compilador los señala).

## Verificación (2026-11-10)

Puertas: /security-review sin hallazgos confirmados. judgment-day, dos jueces ciegos + conformidad:
- Ronda 1: 2 hallazgos graves verificados (WARNING real): el código ERP desconocido se rechazaba antes del 404 y de la guarda SENT/ARCHIVED (contradecía BR-...-066 casos 5 y 6); el proceso report-erp-accounting-status no cumplía la definición de proceso (una pantalla) y se quitó del catálogo. 0 refutados, 0 sin verificar. El primer juez A devolvió skill_resolution none y se relanzó.
- Ronda 2 (un juez, solo la corrección): 0 hallazgos graves. APPROVED.
- INFO sin cambio: el cuerpo de la petición no se valida (como release-hold); primer aviso con PENDING da 400; la sección Tests de -066 no cita los 4 tests nuevos.
Tests: unitarios de la cabecera 565/565; e2e report-erp-status 15/15 y otras 3 suites e2e tocadas en verde (53/53); cli:test 5103/5103; br:validate, processes:validate y manual:compile limpios.

## Evidencia de los criterios
1. registration.ts (segunda declaración, PENDING mínimo; POSTED/PAID/CANCELLED en initialConfiguration); migración 20261110094847_purchase-invoice-header-erp-status. BR-...-065.
2. Controller report-erp-status + erp-status-reporter.service.ts (enter + transition por el puerto); e2e: dos filas de historial con la cuenta de SAP. BR-...-066.
3. 409 purchaseInvoiceErpStatusNeedsSent y purchaseInvoiceErpStatusUnknown (i18n en/es); 400 stateMachineManualTransitionNotFound / stateMachineTransitionForbidden desde automation. BR-...-066 casos 4-10.
4. @Auth('businessPartnerPortal.purchaseInvoiceHeader.reportErpStatus'), permiso sembrado sin roles junto a downloadSupplierDocument; e2e 403/401. BR-...-066 caso 11; CONTEXT.md «Permiso y configuración del administrador».
5. El servicio solo escribe { id, erpStatusId }; e2e comprueba state_id ARCHIVED. BR-...-065 caso 4.
6. Columna erpStatus en purchase-invoice-header.columns.ts y badge en el detalle (color + nameI18n del idioma activo).
7. Cada criterio de dominio cita BR-...-065/-066 o CONTEXT.md «Purchase Invoice ERP Status»; @rule en reporter, handler y registro.
8. Procesos: sin cambios. Reglas: actualizadas BR-BPP-PURCHASE-INVOICE-HEADER-065, -066.
Permisos documentados en BR-...-066 y CONTEXT.md.

DoD 2: Prettier limpio en los ficheros tocados (salvo snapshot.json de drizzle-kit, generado, igual que los anteriores); hr:lint-barrels sin violaciones en ficheros del diff (las 37 que imprime son HR-BARRELS-005 informativas y previas).

Revisión de procesos con la definición nueva (PR #673, fusionada en la rama): el aviso de SAP es trabajo automático sin parte humana por factura y cambia un dato visible → sin proceso, una frase en el capítulo del listado. La sección H2 del manual se sustituyó por la fila de la columna Estado ERP (commit 33e3f3e0a). Procesos: sin cambios.

PR #674 abierta contra main.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #674
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-10T13:49:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
