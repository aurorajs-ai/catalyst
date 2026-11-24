---
id: T-142
title: Identificar el proveedor y la sociedad de una factura por CIF
status: Done
assignee: []
created_date: '2026-09-18 20:32'
updated_date: '2026-10-06 17:47'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-16
dependencies:
  - T-141
  - T-128
  - T-132
  - T-147
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 20001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: tras la extracción, el PRD IAG7 (F7) identifica al proveedor por su CIF contra el maestro y a la sociedad receptora por el CIF del cliente. Sin proveedor, la factura queda bloqueada para revisión.
Evidencia: PRD IAG7 F7 y F8; business-partner.tin y legal-entity.tin ya existen. Decisiones del propietario del 2026-10-06 en las notas.
Hecho cuando: los pasos «resolver» y «veredicto» asignan proveedor y sociedad con su volcado, o mueven la factura a Bloqueada o En revisión con su aviso y su trazabilidad.

Test command: pnpm --filter aurora-back test business-partner-portal

Files to touch:
- backend/src/@app/business-partner-portal/shared/
- backend/src/@app/business-partner-portal/purchase-invoice-header/
- backend/src/@app/business-partner-portal/purchase-invoice-trace/
- backend/src/@app/business-partner-portal/legal-entity-contact/
- backend/src/@app/business-partner-portal/azure/
- backend/src/@app/business-partner-portal/supplier-document/shared/services/
- backend/src/@api/business-partner-portal/
- backend/src/@api/graphql.ts
- backend/src/i18n/
- blueprint/business-partner-portal/purchase-invoice-trace.aurora.yaml
- blueprint/business-partner-portal/legal-entity-contact.aurora.yaml
- frontend/src/app/domains/admin/apps/business-partner-portal/
- frontend/src/app/aurora.types.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El CIF se compara normalizado: mayúsculas, sin espacios, guiones ni puntos, con dos claves por CIF (completa y sin las dos primeras letras); test de cada forma, incluidos B-83910570 = b83910570 y el IVA francés
- [x] #2 Un CIF sin proveedor mueve la factura a BLOCKED_WITHOUT_SUPPLIER y emite el aviso a la sociedad; un CIF con varios proveedores la mueve a IN_REVIEW; si faltan proveedor y sociedad correcta, el proveedor tiene prioridad
- [x] #3 Un usuario asigna el proveedor a mano: el volcado se ejecuta solo si el id cambia y gana a los campos del formulario; desde BLOCKED_WITHOUT_SUPPLIER la factura vuelve sola a EXTRACTED
- [x] #4 El alta o el cambio de un proveedor en el maestro libera las facturas BLOCKED_WITHOUT_SUPPLIER con CIF coincidente
- [x] #5 Si el CIF del cliente coincide con una sociedad, la factura toma esa sociedad aunque el canal traiga otra; si falta o no coincide con ninguna, toma la sociedad del canal y va a IN_REVIEW
- [x] #6 El volcado del proveedor escribe supplierLegalName = tenant.name y supplierTin sin tocar la dirección; el de la sociedad escribe legalEntityLegalName = legalName ?? name y legalEntityTin; volver a asignar repite el volcado con los datos vigentes
- [x] #7 Un cambio posterior en el maestro no modifica ninguna factura ya asignada, con test que lo prueba
- [x] #8 Al identificar el proveedor, fiscalPositionId de la cabecera toma su purchasesFiscalPositionId si la factura no tiene ya una posición fiscal, y sigue editable (decisión de T-147 del 2026-10-05)
- [x] #9 En el canal PORTAL la factura toma el businessPartnerId del documento; si el CIF leído no coincide, se emite el aviso SUPPLIER_TIN_MISMATCH (tipo nuevo del catálogo) y se guarda una línea en la trazabilidad
- [x] #10 El adaptador de Azure lee la dirección del proveedor (VendorAddress) y la factura la guarda en los campos supplierAddress*
- [x] #11 Cada volcado guarda una línea en la trazabilidad con su origen y el valor anterior y nuevo de cada campo; el CIF de cliente sin sociedad también guarda una línea
- [x] #12 Una transición manual a EXTRACTED vuelve a ejecutar los pasos programáticos, nunca la IA
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Decisiones revisadas en sesión con el propietario (2026-10-06):
- D1 Momento: llamada explícita al cerrar la extracción (salvo dudosa o listener fallido) y en cada transición MANUAL que entra en EXTRACTED. Volver a EXTRACTED repite los pasos programáticos, nunca la IA.
- D2a Proveedor: si el documento trae businessPartnerId (PORTAL), manda el canal; el CIF solo se busca si falta. Si el CIF leído diverge del CIF del proveedor del canal: aviso por correo SUPPLIER_TIN_MISMATCH (nuevo tipo en el catálogo de avisos) y línea en la trazabilidad; T-154 lo muestra en el detalle.
- D2b Sociedad: manda el CIF del cliente; la sociedad del canal solo si el CIF no coincide con ninguna.
- D2c Orden: el paso se divide en «resolver» (asigna, sin bloquear ni avisar) y «veredicto» (bloqueo, revisión, avisos). T-135 inserta las reglas de asociación por equivalencia de CIF entre los dos (PRD F8: CIF extranjero → proveedor español). La divergencia explicada por una regla de equivalencia no avisa.
- D3a CIF: mayúsculas; sin espacios, guiones ni puntos; dos claves por CIF (completa y sin las dos primeras letras); coinciden si comparten una clave. Test: B-83910570 = b83910570.
- D3b Coincidencia múltiple: resolver no asigna; veredicto: ninguna → BLOCKED_WITHOUT_SUPPLIER con aviso; varias → IN_REVIEW. Sociedad múltiple → la del canal.
- D4 Volcado del proveedor: supplierLegalName = tenant.name, supplierTin = tin. La dirección la lee el OCR (añadir VendorAddress al puerto y al adaptador de Azure); el volcado no la toca mientras el proveedor no tenga dirección BILLING activa (T-157).
- D5 Volcado de la sociedad: legalEntityLegalName = legalName ?? name, legalEntityTin = tin.
- D6 Sin sociedad no hay aviso. T-243 hace obligatoria la sociedad en la subida del portal; con ella, los tres canales traen sociedad.
Pendientes: criterio 5 frente a D2b; D7 asignación manual; D8 disparador del criterio 4.

Decisiones revisadas (continuación, 2026-10-06):
- Criterio 5: si el CIF del cliente falta o no coincide con ninguna sociedad, la factura toma la sociedad del canal y va a IN_REVIEW; la trazabilidad guarda el CIF leído.
- D7 Asignación manual: opción 1 (una sola acción en update-by-id). El volcado solo se ejecuta cuando businessPartnerId o legalEntityId cambian respecto al valor guardado, y gana a los supplier*/legalEntity* del formulario. Solo BLOCKED_WITHOUT_SUPPLIER vuelve sola a EXTRACTED; desde IN_REVIEW, transición manual.
- D7b Resolver (todas las evaluaciones): si el CIF de la cabecera coincide con el del proveedor/sociedad asignados, los mantiene; si no, busca por el CIF de la cabecera y vuelca. Excepciones solo en la primera evaluación: proveedor del canal PORTAL (2a) y sociedad del canal con CIF sin coincidencia (criterio 5).
- Trazabilidad de negocio: cada volcado escribe una línea con su origen (identificación, asignación manual, nueva identificación) y los campos con valor anterior y nuevo; también CIF divergente y CIF de cliente sin sociedad. La auditoría técnica (BC auditing, hoy desactivada en shared.module.ts:34-35) queda fuera; el propietario ya conoce la migración pendiente.
- D8 Criterio 4: listener de businessPartnerPortal.businessPartner.created/updated; libera las facturas BLOCKED_WITHOUT_SUPPLIER con CIF coincidente por la transición automática y ejecuta los pasos programáticos.
- D6b Prioridad: si faltan proveedor y sociedad correcta, BLOCKED_WITHOUT_SUPPLIER (con aviso a la sociedad del canal); el CIF de cliente queda en la trazabilidad.
- Puntos de entrada de los pasos programáticos: cierre de la extracción, transición manual a EXTRACTED, asignación manual desde BLOCKED, listener del maestro.
Revisión de decisiones completa.

Evidencia de los criterios (rama task/T-142, 2026-10-06; rutas bajo backend/src/@app/business-partner-portal/, PII = shared/purchase-invoice-identification/):
1: PII/business-partner-portal-tin-keys.function.ts:7-24 y su spec (B-83910570 = b83910570, prefijo ES, IVA francés).
2: verdict.service.ts:80-110 (NOT_FOUND → BLOCKED_WITHOUT_SUPPLIER + aviso; SEVERAL → IN_REVIEW; prioridad del proveedor) y su spec.
3: purchase-invoice-header/application/update/...update-purchase-invoice-header-by-id.handler.ts:108-188 y su spec (volcado solo si cambia el id; gana al formulario; BLOCKED → EXTRACTED).
4: PII/...business-partner-released.listener.ts:42-78 y su spec (solo SUPPLIER; CIF coincidente; fallo aislado por factura).
5: resolve.service.ts:207-263 (el CIF del cliente gana al canal; sin coincidencia → sociedad del canal + IN_REVIEW) y su spec.
6: master-data-copy.service.ts:59-163 y su spec (tenant.name, tin; dirección intacta; legalName ?? name; nuevo volcado con datos vigentes).
7: resolve spec «does not rewrite the invoice when the master changes later» y listener spec (falla sin el filtro de estado, comprobado).
8: master-data-copy.service.ts:98 (fiscalPositionId solo si está vacío) y su spec.
9: resolve.service.ts:143-162 + verdict.service.ts:57-65; catálogo SUPPLIER_TIN_MISMATCH con i18n en/es; sin aviso si el maestro no tiene CIF.
10: azure/shared/functions/...azure-map-invoice-result.function.ts:135-151 y shared/purchase-invoice-extraction/...map-invoice-ocr-result-to-purchase-invoice.function.ts:33-72 con sus specs (país solo con dos letras).
11: master-data-copy.service.ts:102-111,153-162 (origen y valor anterior/nuevo por campo) y verdict.service.ts:51-56 (CIF de cliente sin sociedad).
12: purchase-invoice-header/application/transition/...handler.ts:51-63 y su spec; las specs de resolve, verdict y pipeline afirman que no dependen del puerto de OCR.
Puertas: conformidad en contexto limpio (sin huecos de comportamiento; 3 huecos de test cerrados en 5884bfc40); /security-review sin hallazgos; judgment-day con dos jueces: 1 BLOCKER (filtro ne: null → tin <> NULL, 0 de 3 proveedores en la BD real) corregido en d11df39f2 y re-juzgado, APROBADO. Tests BPP 653/653; build back y front exit 0; arranque real de AppModule (app.e2e-spec) en verde.

Ampliación tras judgment-day (2026-10-06, decisión del propietario con medición): la búsqueda de proveedores por CIF ya no carga todo el maestro. Normalización ampliada a A-Z0-9 (cualquier otro carácter se quita); columna business-partner.tinKeys (varchar[], índice GIN, readOnly, calculada en los handlers de crear y modificar) y búsqueda con overlap. Medido en Postgres 17 con 1M de proveedores: 0,05 ms frente a 96 ms sin índice; pg_trgm descartado (441 ms con el patrón que tolera separadores). Relleno en migración Drizzle --custom 20261006162708_backfill-business-partner-tin-keys (se aplica al arrancar); comprobado tras arranque real (tin_keys rellenas; overlap encuentra B83910570 con las claves de ES-B83910570). Evidencia del criterio 1 ampliada: tin-keys.function.ts y su spec (símbolos, etiquetas no eliminadas). Puertas del grupo 15: conformidad sin huecos; judgment-day con dos jueces: 1 CRITICAL (relleno en migración tools inactiva) corregido en a599eed1f y re-juzgado por dos jueces, APROBADO. Columna tinKeys oculta en el listado (016593144): en una regeneración futura de business-partner, rechazar el .origin que la vuelva a proponer. Fuera de alcance, sin medición: quitar etiquetas impresas (NIF:, RNC) del valor del OCR; pg_trgm para el buscador del maestro (T-161/T-162).

## Registro de ejecución

- **Modo:** supervisada — sesión interactiva: el propietario revisó todas las decisiones de diseño y reclasificó la tarea a Complex con SDD
- **Resultado del intento 1:** reintento (la primera sesión se interrumpió por un apagado del equipo sin dejar código)
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: corrección de triaje
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #411
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-06 17:47
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
