---
id: T-276
title: >-
  Añadir el paso 2 de extracción: un modelo que contrasta los campos del perfil
  y los poco fiables
status: Done
assignee: []
created_date: '2026-10-15 11:00'
updated_date: '2026-10-19 07:28'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies:
  - T-273
  - T-275
  - T-288
references:
  - >-
    .backlog/tasks/t-271 -
    Leer-las-facturas-de-proveedor-con-un-modelo-de-Claude-con-modo-por-lotes-opcional.md
documentation:
  - >-
    .backlog/docs/doc-12 -
    PRD-—-Extracción-de-facturas-en-dos-pasos-portal-de-proveedores.md
priority: high
type: feature
ordinal: 145001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el OCR del paso 1 lee mal los campos que cada proveedor pone a su manera (el localizador por línea, el código de agencia), y no conoce al proveedor. Hace falta un segundo paso que, ya identificado el proveedor, busque esos campos con su contexto.
Evidencia: PRD doc-12, decisiones 2, 3 y 8; PRD IAG7 F5 (localizador y código de agencia). La rama task/T-271 (commit 86f9803e1, en origin) tiene un adaptador de Claude con salida estructurada, el modo lote y el job aplazado con DelayedError, con sus tests: se pueden copiar ficheros concretos a mano; la rama no se fusiona.
Hecho cuando: después de la identificación y antes del motor de reglas, un paso 2 opcional lee con un modelo los campos del perfil efectivo del proveedor y los campos con dato de confianza baja, concilia el resultado con el del paso 1 y marca las discrepancias.

Artefactos nuevos permitidos: el puerto del paso 2 con su adaptador de Anthropic (backend/src/@app/business-partner-portal/anthropic/) y su adaptador vacío, y su cola.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/
- backend/src/@config/business-partner-portal/
- backend/src/@api/business-partner-portal/
- backend/src/@config/bullmq/
- backend/src/@app/queue-manager/queue-registry.providers.ts
- blueprint/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El paso 2 es un puerto propio del portal con dos adaptadores: uno de Anthropic con salida estructurada y uno vacío que deja el resultado del paso 1 tal cual; el punto de composición elige uno
- [x] #2 El paso 2 corre después de la identificación y antes del motor de reglas, solo si el perfil efectivo tiene al menos un campo o algún campo con dato tiene una confianza por debajo de un umbral de key-value, con tests
- [x] #3 El prompt lleva, por cada campo pedido, el contexto del diccionario y del perfil efectivo, y los valores admitidos cuando los hay
- [x] #4 En los campos que lee, el valor del paso 2 sustituye al del paso 1; el valor del paso 1 queda en la trazabilidad y el campo se marca como discrepante cuando difieren, con tests
- [x] #5 El adaptador de Anthropic admite modo lote con una clave de key-value; en modo lote el job se aplaza sin registrar un fallo y recoge el resultado en pasadas posteriores, con tests
- [x] #6 Un fallo del modelo se reintenta con espera creciente; agotados los intentos, la factura queda en un estado de revisión y puede reprocesar solo el paso 2
- [x] #7 ANTHROPIC_API_KEY se lee del .env cifrado con SOPS y sin ella el backend no arranca mientras el adaptador de Anthropic esté conectado
- [x] #8 Si un campo que el perfil efectivo declara obligatorio queda sin valor tras el paso 2, la factura pasa a un estado de revisión para que el administrador lo complete a mano, con tests
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-10-15 — Decisiones del propietario en la sesión de T-167/T-270 (diseño del paso de extensión, que este paso 2 sustituye). Aplican aquí:
1. No pisar una corrección humana. El criterio #4 sustituye el valor del paso 1 por el del paso 2; al reprocesar solo el paso 2 (criterio #6) eso pisaría un valor que un revisor corrigió a mano. Regla acordada: el paso 2 solo sustituye un valor que sigue igual al que escribió el paso 1; un valor distinto lo escribió una persona y no se toca. Para comparar hacen falta el valor y la confianza del paso 1 guardados con la extracción (T-273 #3).
2. La espera y la carrera. El paso 2 corre en un job entre la identificación y el motor de reglas, así que la factura necesita un estado de espera (acordado: «Extensión en curso», categoría entrada). Se decide si hace falta el paso 2 ANTES de mover la factura; la factura pasa al estado de espera y el job se encola DESPUÉS del commit, desde el servicio de entrada en estado (purchase-invoice-header-state-entered.service.ts). Encolado antes, el job puede terminar antes de que la factura cambie de estado. El mismo servicio sirve para reprocesar: la transición manual desde el estado de fallo vuelve a encolar.
3. El fallo definitivo tiene su propio estado de revisión (acordado: «Extensión fallida»), no IN_REVIEW: así el panel solo ofrece reprocesar donde tiene sentido y el listado filtra por la causa. Dos salidas excluyentes: reprocesar, o corregir a mano y guardar.
4. Una respuesta del modelo sin el dato no es un fallo: la factura sigue sin él.
5. El job recibe solo el id y arma el contexto desde lo guardado en cada intento (documento original, supplier_document.ocrData, purchase_invoice_header.extractedData, cabecera y líneas actuales): al reprocesar, el resultado en memoria ya no existe.
Diseño completo (válido salvo el orden respecto a la identificación): rama task/T-270, openspec/changes/add-portal-async-invoice-extension/proposal.md.

2026-10-19 — Evidencia de los criterios (cambio openspec/changes/archive/2026-10-19-add-portal-invoice-extraction-step-two; reglas BR-BPP-PURCHASE-INVOICE-HEADER-025 a -031, -024 derogada):
- #1 Puerto shared/extraction-step-two/ con adaptador vacío y adaptador de Anthropic (anthropic/), conectado por useClass en @config/business-partner-portal/business-partner-portal.providers.ts (spec del punto de composición).
- #2 Decisión entre la tabla de identificación y la de negocio, solo con origen IDENTIFICATION y al reprocesar; disparadores perfil y umbral de key-value (businessPartnerPortal.extractionStepTwo.confidenceThreshold, nulo lo apaga). Specs de la función de decisión y del pipeline.
- #3 La petición lleva por campo el contexto del diccionario, el del perfil, los valores admitidos y los códigos de opción (SELECT/MULTISELECT). Specs del constructor de la petición y del servicio de contexto.
- #4 Conciliación: solo sustituye un valor igual al extraído; discrepancia si los dos valores existen y difieren; traza EXTRACTION_STEP_TWO_FIELDS_READ con el valor del paso 1. Specs de la conciliación y del escritor.
- #5 Modo lote por clave de key-value; el job se aplaza con moveToDelayed + DelayedError sin fallo y recoge después; un lote fallido borra la referencia y reenvía. Specs del adaptador y del worker.
- #6 Reintentos con espera exponencial (BPP_EXTRACTION_STEP_TWO_MAX_ATTEMPTS/BACKOFF_MS); agotados → EXTENSION_FAILED, reprocesar solo el paso 2 o corregir. Specs del worker y del módulo de la cola; e2e de la máquina de estados con 13 estados en verde.
- #7 ANTHROPIC_API_KEY se lee de process.env y el constructor del adaptador falla sin ella; prueba de arranque del AppModule y arranque del dist con la clave en verde. Pendiente del propietario: la clave en cada despliegue (tarea 8.1).
- #8 Comprobación de obligatorios del perfil en cada pasada antes de la tabla de negocio → IN_REVIEW. Specs de la comprobación y del pipeline.
Verificación: 1808 tests del BC; build y arranque del dist con ESM nativo; db:check sin deriva; br:validate limpio; conformidad con la especificación completa; /security-review sin hallazgos altos ni medios; judgment-day aprobado tras dos rondas de arreglos; revisión de las resoluciones del rebase limpia; test:packager 345/345 y cli:test 4719 en verde.

## Registro de ejecución

- **Modo:** supervisada — decisiones de diseño del propietario, un secreto nuevo y un artefacto previo (T-288) separado por el camino
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #479
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-16 16:33
---
2026-10-16 — Criterio #8 añadido en la sesión de T-275: el propietario asigna aquí la salida a revisión por «obligatorio y ausente» (caso IAG7: código de agencia obligatorio solo para ciertos proveedores). T-275 devuelve isRequired en el perfil efectivo.
---

created: 2026-10-18 16:46
---
2026-10-18 — Decisión del propietario en la sesión de explore: el paso 2 corre entre resolve y el motor de reglas, y las reglas de facturas se parten en dos entidades del motor (identificación con solo ASSOCIATE_TO_SUPPLIER, después negocio). Así el modelo conoce el proveedor que asigna una regla de correspondencia de CIF sin evaluar las reglas dos veces. Ese corte va en T-288, que T-276 necesita antes: el orden queda resolve → reglas de identificación → paso 2 → reglas de negocio → verdict. El paso 2 solo corre en la primera pasada (origen IDENTIFICATION) y al reprocesar desde el estado de fallo; RE_IDENTIFICATION nunca llama al modelo.
---

created: 2026-10-18 16:46
---
2026-10-18 — Vuelve a To Do con la dependencia de T-288: el paso 2 necesita el orden de dos entidades del motor que crea T-288. Se retoma cuando T-288 se fusione; el worktree .claude/worktrees/T-276 queda creado y sin cambios.
---

created: 2026-10-18 19:01
---
2026-10-18 — Se retoma tras fusionar T-288 (PR #472, c09d79f01). El worktree .claude/worktrees/T-276 está al día con main. El paso 2 corre entre identifySupplier() y main() del servicio de evaluación de reglas.
---

created: 2026-10-18 20:10
---
2026-10-18 — Arreglo adyacente aprobado por el propietario: backend/test/acceptance/business-partner-portal/purchase-invoice-header-state-machine.e2e-spec.ts pasa a esperar los trece estados (EXTENSION_IN_PROGRESS y EXTENSION_FAILED). Va en la misma PR; no cambia ningún criterio.
---

created: 2026-10-19 07:28
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
