---
id: T-385
title: >-
  Aceptar revisión de una factura con documento dudoso que el paso 2 no puede
  confirmar
status: Done
assignee: []
created_date: '2026-11-11T08:54:00Z'
updated_date: '2026-11-11T10:24:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:headless
  - bc:business-partner-portal
milestone: m-16
dependencies: []
priority: high
type: feature
ordinal: 257001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una factura con DOUBTFUL_DOCUMENT que ya pasó por el paso 2 no tiene salida desde la pantalla. «Reprocesar» vuelve a pedir al paso 2 los campos de la duda; si el modelo no los confirma, la factura vuelve a IN_REVIEW. La transición manual IN_REVIEW -> EXTRACTED existe en el backend, pero la pantalla no la ofrece, y un botón genérico invitaría a pasar facturas sin revisarlas.

Evidencia: medido 2026-11-11 en iag7.s15.beopen.cloud, factura 2026/000002: reproceso de las 08:40 IN_REVIEW -> EXTENDING -> IN_REVIEW con DOUBTFUL_DOCUMENT otra vez. flowActionsOf (purchase-invoice-review.derive.ts:541) solo ofrece REPROCESS en IN_REVIEW sin DUPLICATED. DOUBTFUL_DOCUMENT llega por tres caminos y dos no pasan por el paso 2: proveedor sin identificar (extraction-routing.service.ts, rama isDoubtful) y extracción fallida (extraction-completion.service.ts:118, con EXTRACTION_FAILED). Patrón a seguir: force-duplicate (handler, permiso forceDuplicate, acción ACCEPT_DUPLICATE).

Hecho cuando: el detalle ofrece «Aceptar revisión» solo en IN_REVIEW con DOUBTFUL_DOCUMENT, sin EXTRACTION_FAILED y con proveedor asignado; el diálogo obliga a confirmar uno a uno los campos clave de la duda (número de factura, fecha, importe total) junto al documento; la operación mueve la factura a EXTRACTED con su propio permiso y PROCESSING ejecuta después todos sus controles.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/purchase-invoice-header/

Files to touch:
- backend/src/@app/business-partner-portal/purchase-invoice-header/
- backend/src/@api/business-partner-portal/purchase-invoice-header/
- backend/src/@api/graphql.ts
- backend/src/@app/business-partner-portal/business-partner-portal.seed.ts
- backend/src/i18n/
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/
- frontend/src/app/aurora.types.ts
- frontend/public/i18n/business-partner-portal/es.json
- frontend/public/i18n/business-partner-portal/en.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Una operación propia (patrón force-duplicate) mueve de IN_REVIEW a EXTRACTED solo una factura con DOUBTFUL_DOCUMENT, sin EXTRACTION_FAILED y con businessPartnerId; en cualquier otro caso responde 409 con traducción
- [x] #2 La operación exige un permiso propio en el endpoint, declarado en el seed, además de los roles de la transición manual IN_REVIEW -> EXTRACTED
- [x] #3 La operación aplica businessPartnerPortalReprocessChanges: quita DOUBTFUL_DOCUMENT y no ejecuta controles; PROCESSING los ejecuta después
- [x] #4 flowActionsOf añade la acción solo en IN_REVIEW con DOUBTFUL_DOCUMENT, sin EXTRACTION_FAILED y con proveedor asignado; ningún otro estado ni combinación la muestra
- [x] #5 Un test verifica que una factura dudosa con proveedor SEVERAL, NOT_FOUND o TIN_MISMATCH queda sin businessPartnerId, y por tanto sin el botón
- [x] #6 El diálogo muestra el valor actual de número de factura, fecha e importe total, y el botón de aceptar queda deshabilitado hasta confirmar los tres
- [x] #7 Tests del handler y de flowActionsOf que fallan si se quita cualquiera de las tres condiciones
- [x] #8 /security-review ejecutado sobre el endpoint nuevo y sus hallazgos confirmados corregidos
- [x] #9 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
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
## Implementation Plan — T-385 «Aceptar revisión» (doc-14, vía directa con plan)

Rutas relativas a la raíz del worktree. Abreviaturas: `@app/.../pih` = `backend/src/@app/business-partner-portal/purchase-invoice-header`; `@api/.../pih` = `backend/src/@api/business-partner-portal/purchase-invoice-header`; `front/pih` = `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header`.

### 0. Hechos de la tarea verificados

| Hecho de la descripción | Veredicto | Evidencia |
| --- | --- | --- |
| `flowActionsOf` en `purchase-invoice-review.derive.ts:541`, solo `REPROCESS` en `IN_REVIEW` sin `DUPLICATED` | Cierto | `front/pih/data-access/purchase-invoice-review.derive.ts:532` (tipo), `:541-555` |
| `businessPartnerPortalReprocessChanges` quita `DOUBTFUL_DOCUMENT` | Cierto | `@app/.../pih/shared/functions/business-partner-portal-reprocess-changes.function.ts:18-31` |
| Transición manual `IN_REVIEW -> EXTRACTED` existe | Cierto, sin roles sembrados | `.../shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.ts:192` y `:11` |
| Rama `isDoubtful` en `extraction-routing.service.ts` | Cierto | `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.ts:81-94` |
| `extraction-completion.service.ts:118` con `EXTRACTION_FAILED` | Cierto | misma carpeta, `...-extraction-completion.service.ts:118` |
| Tercer camino de `DOUBTFUL_DOCUMENT` (paso 2) | Cierto | `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.ts:150` |
| «Reutilizar la forma del diálogo de ACCEPT_DUPLICATE» (brief) | **Falso** | `ACCEPT_DUPLICATE` no tiene diálogo: `onFlowAction` lo ejecuta directo (`front/pih/features/purchase-invoice-header-detail.component.ts:507-513`). El único diálogo es el de Reprocesar (`HlmAlertDialog`, `:344-374`). |
| «Número de factura» de la duda | Matiz | Es `supplierInvoiceNumber`, no `invoiceNumber` (número interno, BR-...-001): `BUSINESS_PARTNER_PORTAL_DOUBT_KEY_FIELD_CODES` en `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-find-doubt-causing-fields.function.ts:7-11` |
| *Files to touch* completo | **Incompleto** | Falta `blueprint/business-partner-portal/purchase-invoice-header.module.yaml` (force-duplicate es un `additionalApis`, `:448-450`) y sus locks `.locks/back|front/purchase-invoice-header.lock.json`; faltan la regla, `CONTEXT.md`, `processes.yaml` y el manual es/en. `backend/src/i18n/` NO hace falta: la clave de error de force-duplicate vive en `frontend/public/i18n/business-partner-portal/{es,en}.json:476`. El carril frontier no tiene lista cerrada de ficheros (`scripts/backlog/close.ts:311`, solo carril local). |
| Test command `pnpm --filter aurora-back test <ruta>` | Usable sin `--` | Con `--` corre la suite entera (memoria T-199). Si aun así no acota: `npx vitest run <ruta>` desde `backend/`. |

### 1. Consulta de catálogos

**Reglas de negocio** (`blueprint/business-rules-index.json`, agregado `purchase-invoice-header`; fichero `blueprint/business-partner-portal/business-rules/purchase-invoice-header.md`):

- BR-BPP-PURCHASE-INVOICE-HEADER-052 (`:4656`): `DOUBTFUL_DOCUMENT` solo lo quita una persona, con Reprocesar o con «toda entrada manual a `EXTRACTED`». La operación nueva es una entrada manual a `EXTRACTED`: encaja, sin contradicción.
- BR-...-042 (`:4012`): patrón «aceptar duplicada» (operación propia, permiso propio, cambios de toda entrada manual, sin controles). Su `[ASUNCIÓN]` dice que force-duplicate no comprueba `IN_REVIEW`.
- BR-...-053: entrar en `EXTRACTED` encola `PROCESSING`.
- BR-...-056: Reprocesar (no cambia).
- BR-...-061 / -062: los tres caminos de llegada de `DOUBTFUL_DOCUMENT`.
- BR-...-059: el resolver deja sin proveedor `SEVERAL` / `NOT_FOUND` / `TIN_MISMATCH`.
- Ninguna contradicción con una regla activa.

**Reglas del harness** (`blueprint/harness-rules-index.json` `byPath`):

- `backend/src/@api/**` y `backend/src/@app/**`: HR-BARRELS-002, HR-BARRELS-005 (informational), HR-CODEGEN-001, HR-FLOWS-001, HR-PERSISTENCE-001, HR-ACL-001 (este con `detect` `as unknown as`).
- `frontend/src/app/**` y `.../apps/**`: HR-CODEGEN-001, HR-BARRELS-002, HR-BARRELS-005.
- Ningún VIOLATE.

### 2. Declaraciones

**Procesos afectados:** `business-partner-portal.review-supplier-invoice`. Acción nueva «Aceptar revisión» en la pantalla `business-partner-portal.purchase-invoice-header`. Cambio en el catálogo: añadir BR-BPP-PURCHASE-INVOICE-HEADER-067 a `rules` (una regla nueva limita el camino). Los pasos no cambian.

**Reglas de negocio:**

- mantiene: BR-...-042, BR-...-052, BR-...-053, BR-...-056, BR-...-059, BR-...-061, BR-...-062.
- deroga: None.
- extiende: BR-...-052 mediante la regla nueva BR-...-067. El enunciado de -052 no se toca.
- Nuevas: **BR-BPP-PURCHASE-INVOICE-HEADER-067** — «Extiende -052: aceptar la revisión de una factura dudosa es una operación con permiso propio que, solo en `IN_REVIEW` con `DOUBTFUL_DOCUMENT`, sin `EXTRACTION_FAILED` y con proveedor asignado, la mueve a mano a `EXTRACTED` con los cambios de toda entrada manual; la pantalla la ofrece solo en ese caso y exige confirmar número de factura del proveedor, fecha e importe total». Casos exhaustivos:
  - las tres condiciones;
  - cada condición ausente → 409 `purchaseInvoiceReviewNotAcceptable`;
  - otro estado → 409;
  - sin rol en la transición → rechazo de la máquina;
  - sin permiso → 403;
  - efecto: `businessPartnerPortalReprocessChanges` y ningún control;
  - el siguiente `PROCESSING` corre todos los controles;
  - la factura dudosa con proveedor `SEVERAL` / `NOT_FOUND` / `TIN_MISMATCH` no tiene `businessPartnerId` → no hay botón;
  - el diálogo deshabilita Aceptar hasta confirmar los tres campos.
  - Se escribe en el mismo PR con `catalyst-business-rules-guard` (sin `promote`), con `@rule BR-BPP-PURCHASE-INVOICE-HEADER-067` en el handler y en `flowActionsOf`.

**Reglas del harness:**

- HR-CODEGEN-001 — COMPLY: la operación se declara en el YAML y se regenera. Las ediciones van sobre ficheros generados, y los `.origin` se reconcilian.
- HR-FLOWS-001 — COMPLY: no es un flujo hand-written. Es un `additionalApis` de agregado: un handler, transportes finos.
- HR-ACL-001 — COMPLY: sin `as unknown as`.
- HR-PERSISTENCE-001 — COMPLY: no calcula deltas; escribe por `StateMoverService`.
- HR-BARRELS-005 — COMPLY: los imports de hoja son intra-BC `@app` (exención por BC compartido), como force-duplicate. Los transportes importan por barrel.
- HR-BARRELS-002 — COMPLY: no toca barrels de `@bridges`.

**Dónde queda documentado cada criterio de dominio:**

| AC | Dónde |
| --- | --- |
| #1 condiciones + 409 | BR-...-067 (enunciado y casos) |
| #2 permiso propio + roles de la transición | BR-...-067. El permiso, además, en `CONTEXT.md` › *Purchase Invoice Lifecycle* (viñeta al estilo de Reprocesar, `:165-168`) y en la tabla de *Purchase Invoice Review* (`:431-435`). Hueco conocido de doc-14: ninguna regla de agregado enuncia permisos; aquí -067 lo nombra igual que -056. |
| #3 cambios + sin controles + PROCESSING después | BR-...-067 (remite a -052 y -053) |
| #4 visibilidad del botón | BR-...-067 (caso «pantalla») y `CONTEXT.md` › *Purchase Invoice Review* (fila nueva de la tabla) |
| #5 sin proveedor → sin botón | BR-...-067 (caso) apoyada en BR-...-059 |
| #6 diálogo de tres confirmaciones | BR-...-067 (caso) y manual `blueprint/business-partner-portal/manual/{es,en}/purchase-invoice-header.md` (sección nueva, junto a «Aceptar una factura duplicada», `:182`; y la fila «Documento dudoso», `:78`) |

### 3. Diseño

**Superficie: REST + GraphQL.** Igual que force-duplicate: controller, resolver y un solo handler.

Nombres:

- ruta: `business-partner-portal/purchase-invoice-header/accept-review`;
- mutación: `businessPartnerPortalAcceptReviewPurchaseInvoiceHeader(payload: BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderInput!)`, con `input { id: ID! }`;
- permiso: `businessPartnerPortal.purchaseInvoiceHeader.acceptReview`;
- acción de pantalla: `ACCEPT_REVIEW`.

**Decisión A — cómo nace la operación.** Hay dos enfoques razonables.

- A1, el elegido: declarar el `additionalApis` en `purchase-invoice-header.module.yaml` y regenerar back y front con `node <worktree>/packages/cli/bin/run.js generate ...`, después de `pnpm cli:build`. Luego se refinan los scaffolds.
  - Pro: regla de oro 1 («el YAML declara») y Step 0 de `catalyst-handler-composer`.
  - Pro: los locks quedan coherentes y el siguiente regen no la pierde.
  - Contra: el regen deja `.origin` en ficheros personalizados. Se rechazan los hunks ajenos.
- A2: escribir a mano los ficheros copiando force-duplicate.
  - Pro: más rápido.
  - Contra: el YAML no declara la operación. El siguiente regen no la conoce y los locks derivan. Descartado.

**Decisión B — dónde vive la guarda 409.** En el handler, antes del movimiento. Es el patrón de force-duplicate: `ConflictException` con `statusCode: 409` y `translation` (`.../force-duplicate/...handler.ts:70-78`). Lo confirma la tabla «Where does the logic go» de `catalyst-handler-composer`. No hay servicio de dominio aparte.

- Una sola clave: `business-partner-portal.error.purchaseInvoiceReviewNotAcceptable`, en `frontend/public/i18n/business-partner-portal/{es,en}.json`, bloque `error` (`:470+`).
- Condiciones, todas leídas de la factura cargada:
  1. estado `IN_REVIEW`;
  2. `issues` incluye `DOUBTFUL_DOCUMENT`;
  3. `issues` no incluye `EXTRACTION_FAILED`;
  4. `businessPartnerId` no nulo.
- La comprobación de estado no es una guarda extra: la exige el texto del AC #1 («mueve de `IN_REVIEW`»). Sin ella, la arista manual `ERROR -> EXTRACTED` (`registration.ts:198`) dejaría pasar una factura en `ERROR`. Se compara `invoice.stateId` con el id de `IN_REVIEW` leído por `stateReader.findStateByCode`, igual que se lee `EXTRACTED`.

**Permisos y roles (AC #2).**

- `@Auth('businessPartnerPortal.purchaseInvoiceHeader.acceptReview')` en el controller y en el resolver. Copia `.../controllers/business-partner-portal-force-duplicate-purchase-invoice-header.controller.ts:25`.
- `@CurrentAccount()` se reenvía a `handlerMeta.currentAccount`.
- Permiso en el seed: entrada «Hand-added (additionalApis accept-review)» con UUID nuevo, `roleIds: []`, junto a `forceDuplicate` (`backend/src/@app/business-partner-portal/business-partner-portal.seed.ts:276-282`).
- Roles: el handler llama a `stateMoverService.main({ isAutomatic: false, account: handlerMeta?.currentAccount ?? null, ... })`, como force-duplicate (`:95-103`). El adaptador comprueba los roles de la arista manual. Es fail-closed: sin cuenta o sin roles, nadie pasa (`backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-transitioner.adapter.ts:118-137`).
- No usar `moveToIfIn`: deriva `isAutomatic = !account` (`state-mover.service.ts:273`) y, sin cuenta, saltaría los roles.

**Cambios y controles (AC #3).**

- `invoiceChanges`: `businessPartnerPortalReprocessChanges().invoiceChanges`, que vacía `stepTwoDiscrepancies`.
- `issueChanges`: `.issueChanges`, que quita `DOUBTFUL_DOCUMENT`, `EXTRACTION_FAILED`, `EXTENDING_FAILED`, `TIMEOUT` y `SEND_ERP_ERROR`.
- Todo va en la transacción del movimiento (`state-mover.service.ts:140-189`).
- Por qué no corre ningún control:
  - el handler no llama a identificación ni a controles;
  - el mover solo escribe estado y cambios;
  - después `stateEnteredService` encola el job de proceso al entrar en `EXTRACTED` (`state-entered.service.ts:82-83`, BR-...-053);
  - el worker `business-partner-portal-purchase-invoice-processing.worker.ts` hace `EXTRACTED -> PROCESSING` y corre todos los controles. La factura ya no lleva `DOUBTFUL_DOCUMENT`, así que no vuelve a `IN_REVIEW` por él (-052, caso 5).
- Sin `@EmitEvent`: el `duplicateForced` de force-duplicate no tiene ningún oyente (grep). YAGNI.

**Tipos generados.**

- `backend/src/@api/graphql.ts`: se regenera con `pnpm --filter aurora-back graphql:types` (`backend/generate-typings.ts`, desde los `*.graphql`).
- `frontend/src/app/aurora.types.ts`: se regenera con `pnpm --filter aurora-front graphql:types` (`frontend/codegen.ts`, con su hook de Prettier).
- No se editan a mano. Si la salida trae ruido de formato ajeno al cambio, se conserva solo el hunk nuevo.

**AC #5 — camino que deja `businessPartnerId` vacío.**

- `resolveSupplier` devuelve `businessPartnerId: null` para `SEVERAL`, `TIN_MISMATCH` (`:213-216`, canal PORTAL) y `SEVERAL` / `NOT_FOUND` (`:249-255`).
- `main` escribe ese `null` si difiere del guardado (`:141-143`).
- Todo está en `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts`.
- La rama dudosa del routing usa ese resultado para ir a `IN_REVIEW` (`routing.service.ts:79-94`).
- Tests:
  - backend: un `it.each` nuevo en `...-identification-resolve.service.spec.ts` sobre los tres estados, que comprueba el `outcome.status` y que no queda proveedor;
  - frontend: un `it.each` en `purchase-invoice-review.derive.spec.ts` con `DOUBTFUL_DOCUMENT` + `SEVERAL_SUPPLIERS` / `WITHOUT_SUPPLIER` / `SUPPLIER_TIN_MISMATCH` y `businessPartnerId: null` → sin `ACCEPT_REVIEW`.

**Decisión C — el diálogo (AC #6).** Decidido con el usuario (2026-11-11): `HlmAlertDialog` modal, la forma del diálogo de Reprocesar del mismo componente. El overlay desenfoca el documento; la persona compara con el documento antes de abrir el diálogo. No se toca `libs/ui`.

- Componentes: `HlmAlertDialogImports` (ya importado), `HlmCheckboxImports` de `@spartan-ng/helm/checkbox` (patrón `<label><hlm-checkbox [checked] (checkedChange)/>…</label>`, `frontend/src/app/domains/admin/apps/reporting/widgets/report-widget-config-editor.component.ts:273-280`) y `HlmButtonImports`.
- Tres filas. Cada una con la etiqueta (`SupplierInvoiceNumber`, `InvoiceDate`, `TotalAmount`, ya en `es.json:176,142,184`), el valor actual de la factura (`formatAmount` del derive para el importe) y su casilla.
- Estado del diálogo: un `signal<ReadonlySet<'supplierInvoiceNumber' | 'invoiceDate' | 'totalAmount'>>`. Se vacía al abrir.
- `computed` `allConfirmed`. El botón Aceptar lleva `[disabled]="!allConfirmed()"` y ejecuta `runFlowAction('ACCEPT_REVIEW'); ctx.close()`.
- `onFlowAction` abre este diálogo para `ACCEPT_REVIEW`.
- Claves i18n nuevas: `AcceptReview`, `AcceptReviewSuccess`, `AcceptReviewConfirmTitle`, `AcceptReviewConfirmDescription`.

**`flowActionsOf` (AC #4).** En `IN_REVIEW` el orden es `REPROCESS`, después `ACCEPT_DUPLICATE` si hay `DUPLICATED`, después `ACCEPT_REVIEW` si hay `DOUBTFUL_DOCUMENT`, no hay `EXTRACTION_FAILED` y `businessPartnerId` no es nulo. Los demás estados no cambian. `businessPartnerId` ya está en el fragmento (`front/pih/data-access/purchase-invoice-header.graphql.ts:45`).

**Estrategia de test y runners.**

- Backend: `pnpm --filter aurora-back test src/@app/business-partner-portal/purchase-invoice-header/`. Specs sueltos con `npx vitest run <fichero>` desde `backend/`.
- Frontend: desde `frontend/`, `npx ng test --include='src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/**/*.spec.ts' --watch=false`. Un solo glob, sin `vi.mock` relativo.

### 4. Pasos (TDD: el test que falla antes de cada implementación)

1. **YAML + regen.**
   - Añadir a `purchase-invoice-header.module.yaml` `additionalApis` (tras `force-duplicate`, `:448`): `path: business-partner-portal/purchase-invoice-header/accept-review`, `resolverType: mutation`, `httpMethod: post`. En la `description` del campo, si aplica, nada más.
   - Ejecutar `pnpm cli:build`, después `node <wt>/packages/cli/bin/run.js generate back module --name=business-partner-portal/purchase-invoice-header --force` y lo mismo con `front`.
   - Reconciliar los `.origin`: aceptar solo los hunks de `accept-review` y rechazar el resto (bloques `#region customizations`).
   - Sin test: es generación.
2. **Seed (AC #2).**
   - Test rojo: extender `business-partner-portal.seed.spec.ts:97` para que exija `...acceptReview` con `roleIds: []`.
   - Verde: entrada en el seed.
3. **Handler (AC #1, #3, #7).** Test rojo en `@app/.../pih/application/accept-review/business-partner-portal-accept-review-purchase-invoice-header.handler.spec.ts`, con la forma de `.../force-duplicate/...handler.spec.ts`. Debe cubrir:
   - con las tres condiciones en `IN_REVIEW`, mueve a `EXTRACTED` en modo manual con la cuenta actual y los cambios de `businessPartnerPortalReprocessChanges`;
   - 409 con `translation` cuando falta `DOUBTFUL_DOCUMENT`, cuando hay `EXTRACTION_FAILED`, cuando `businessPartnerId` es nulo y cuando el estado no es `IN_REVIEW`. Un caso por condición: cada uno falla si se quita esa guarda;
   - no llama al mover en ningún 409;
   - 404 si no existe;
   - el rechazo del mover (roles) llega al llamante;
   - no pide modo ni cuenta del payload.
   - Verde: el handler (scaffold refinado), con `@rule BR-BPP-PURCHASE-INVOICE-HEADER-067` y `-052`. Exportarlo en `@app/.../pih/index.ts` si el regen no lo hizo.
4. **Transportes (AC #2).**
   - Tests rojos: `@api/.../pih/controllers/...accept-review...controller.spec.ts` y `resolvers/...accept-review...resolver.spec.ts`, con la forma de `...reprocess...controller.spec.ts`. Comprueban que el metadato `permissions` es `['businessPartnerPortal.purchaseInvoiceHeader.acceptReview']` y que reenvían `currentAccount`.
   - Verde: refinar el controller y el resolver generados con el comentario «MANUALLY MAINTAINED».
   - DTO hand-written `...AcceptReviewPurchaseInvoiceHeaderDto { id }` y su `input` GraphQL `{ id: ID! }` en `graphql/business-partner-portal-purchase-invoice-header.graphql`.
   - Regenerar `backend/src/@api/graphql.ts`.
5. **AC #5 backend.**
   - Test: `it.each(['SEVERAL','NOT_FOUND','TIN_MISMATCH'])` en el spec del resolve service. Ya debería pasar: documenta el comportamiento sin cambiar código.
   - Si pasa a la primera, comprobar que falla al forzar `businessPartnerId` en esa rama. Así se evita un test tautológico.
6. **`flowActionsOf` (AC #4, #5, #7).**
   - Test rojo en `front/pih/data-access/purchase-invoice-review.derive.spec.ts:715`:
     - ofrece `ACCEPT_REVIEW` con las tres condiciones en `IN_REVIEW`;
     - no lo ofrece sin `DOUBTFUL_DOCUMENT`, con `EXTRACTION_FAILED` o sin `businessPartnerId` (un caso por condición);
     - no lo ofrece en ningún otro estado con las tres condiciones;
     - `it.each` de los tres issues de proveedor con `businessPartnerId: null`;
     - orden con `DUPLICATED` + dudosa.
   - Verde: el tipo `ReviewFlowAction` y la función, con `@rule ...-067`.
7. **Fetcher + documento GraphQL.**
   - Test rojo: añadir `acceptReviewPurchaseInvoice` a la tabla de `purchase-invoice-review.fetcher.spec.ts:205`.
   - Verde: la mutación en `purchase-invoice-header.graphql.ts` (si el regen front no la emitió), la función en `purchase-invoice-review.fetcher.ts` y `frontend/src/app/aurora.types.ts` regenerado.
8. **Diálogo (AC #6).** Tests rojos en `purchase-invoice-header-detail.component.spec.ts`, describe `flow actions` (`:570`):
   - pulsar «Aceptar revisión» abre el diálogo sin ejecutar nada;
   - muestra los tres valores actuales;
   - Aceptar está deshabilitado con cero, una o dos casillas y habilitado con las tres;
   - aceptar ejecuta la operación, relee la factura y muestra el toast;
   - cancelar no ejecuta nada;
   - reabrir vacía las casillas;
   - la etiqueta del botón está en es/en.
   - Verde: `FLOW_ACTION_VIEW.ACCEPT_REVIEW`, el diálogo y las claves en `es.json` / `en.json`, incluida la de error.
9. **Documentación (mismo PR).**
   - BR-BPP-PURCHASE-INVOICE-HEADER-067 en `purchase-invoice-header.md`, con `catalyst-business-rules-guard` (formato `references/format.md`). Después `pnpm br:generate && pnpm br:validate`.
   - `processes.yaml`: añadir -067 a `review-supplier-invoice.rules`. Después `pnpm processes:validate`.
   - `CONTEXT.md`: viñeta del permiso en *Purchase Invoice Lifecycle*, fila de la tabla y la frase «pide confirmación» en *Purchase Invoice Review* (`:437-438`), y la lista de `additionalApis` (`:889`).
   - Manual es/en: fila «Documento dudoso» y sección «Aceptar la revisión de un documento dudoso». Después `pnpm manual:compile`.
10. **Cierre.**
    - Tests acotados en verde, Prettier por workspace, lint de barrels.
    - `/security-review` sobre el endpoint nuevo (AC #8).
    - `/processes:check` y `/business-rules:check` (AC #9 → «actualizados business-partner-portal.review-supplier-invoice, BR-BPP-PURCHASE-INVOICE-HEADER-067»).
    - judgment-day con el veredicto doble (defectos + conformidad).

Experimento T-351: sigue doc-14.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios (rama task/T-385, commits 71f2660bd y fda21e976):
- #1: handler accept-review (`application/accept-review/...handler.ts:79-93`), 409 con `business-partner-portal.error.purchaseInvoiceReviewNotAcceptable` (es/en); spec `it.each` de las cuatro condiciones (IN_REVIEW, DOUBTFUL_DOCUMENT, sin EXTRACTION_FAILED, businessPartnerId).
- #2: `@Auth('businessPartnerPortal.purchaseInvoiceHeader.acceptReview')` en controller y resolver (specs de metadato); permiso en el seed con `roleIds: []` (seed spec); movimiento manual con `currentAccount`, la máquina comprueba los roles de IN_REVIEW -> EXTRACTED.
- #3: el handler aplica `businessPartnerPortalReprocessChanges()` (spec fija invoiceChanges e issueChanges con igualdad); no ejecuta controles; la entrada en EXTRACTED encola PROCESSING (BR-...-053).
- #4: `flowActionsOf` (`purchase-invoice-review.derive.ts:542`), describe «Accept review» del derive spec.
- #5: `it.each` SEVERAL / NOT_FOUND / TIN_MISMATCH en el spec del resolve service de identificación (mutación comprobada) y `it.each` del derive spec sin businessPartnerId.
- #6: HlmAlertDialog modal con los tres valores y Aceptar deshabilitado hasta confirmar los tres; describe «accept review» del spec del detalle.
- #7: cada condición quitada por mutación hace fallar tests del handler y de flowActionsOf (informe del writer; juez A lo confirma).
- #8: revisión de seguridad en contexto nuevo sobre el endpoint: sin hallazgos (mismo modelo que force-duplicate y reprocess, más estricto en condiciones).
- #9: /processes:check y /business-rules:check — actualizados business-partner-portal.review-supplier-invoice, BR-BPP-PURCHASE-INVOICE-HEADER-067. br:validate y processes:validate en verde.

Tests: `pnpm --filter aurora-back test src/@app/business-partner-portal/purchase-invoice-header/` 41 ficheros / 572 tests; frontend `ng test --include=.../purchase-invoice-header/**/*.spec.ts` 16 / 330.

Experimento T-351 (doc-14) — judgment-day:
- Ronda 1 (dos jueces + /code-review medium): 3 hallazgos graves verificados por el orquestador (espejo del packager sin regenerar; test tautológico; aserción con arrayContaining que no fijaba los cambios de reproceso). Refutados: carrera lectura/movimiento (no hay arista IN_REVIEW -> ERROR), usar moveToIfIn (sin cuenta saltaría los roles).
- Ronda 2 (re-juicio de un juez sobre el delta): 0 hallazgos graves; una sugerencia (puntero de CONTEXT.md) corregida.
- JUDGMENT: APPROVED.

## Registro de ejecución

- **Modo:** supervisada — trabajada en sesión interactiva con /task (etiqueta mode:headless, nunca despachada)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 4 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #683
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-11T10:24:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
