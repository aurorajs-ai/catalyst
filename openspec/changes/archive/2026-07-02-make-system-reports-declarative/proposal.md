## Why

Hoy un cubo de reporting puede NO declarar reportes de sistema y, aun así, aparece
una fila `reporting_report` en la base de datos al arrancar. Esa fila la fabrica el
seeder especial `ReportingSystemReportsSeeder`
(`backend/src/@app/reporting/report/infrastructure/seeds/reporting-system-reports.seed.ts`,
407 líneas), que auto-genera un reporte mínimo (primera dimensión + primera medida)
para cualquier cubo sin `systemReports`. Cuatro problemas concretos:

1. **Estado oculto que viola el menor asombro.** El fichero del cubo no declara nada,
   pero al boot materializa una fila de reporte. Un desarrollador que lee el cubo
   concluye "este cubo no tiene reportes de sistema" y se equivoca. El cubo debería
   ser la **única fuente de verdad** de sus reportes de sistema, como ya lo es de sus
   dimensiones, medidas, joins, `tenantColumns` y permisos.

2. **El default es arbitrario.** `dimensions[0]` + `measures[0]` es **posicional**: no
   tiene peso semántico y reordenar el array cambia el reporte por defecto en silencio.
   Nadie —ni desarrollador ni cliente— pidió esa selección concreta.

3. **La razón real del fallback era la descubribilidad, no la conveniencia.** El
   handler del catálogo (`get-reporting-catalog`) lista **filas** de `reporting_report`,
   no cubos. Un cubo con cero filas de reporte es **invisible** en la UI. El fallback
   existía para garantizar que todo cubo aparezca en el catálogo. El fix debe
   **preservar esa garantía de descubribilidad SIN la magia oculta**.

4. **Es un outlier arquitectónico.** Ese seeder de 407 líneas hace a mano
   find-or-create + manejo de carrera concurrente + limpieza de huérfanos sobre **ocho
   servicios inyectados**, mientras cualquier otro BC siembra con la convención
   estándar: `reporting.seed.ts` (datos, arrays estáticos con UUIDs fijos) +
   `reporting.seeder.ts` (`seedAll` con `updateOnDuplicate`/`conflictAttributes`).
   La divergencia hace el subsistema más difícil de mantener y razonar.

**Éxito** = declarar `systemReports` en un cubo es **obligatorio** (≥1 entrada,
validado en el registro igual que `tenantColumns`); el reporte mínimo auto-generado
desaparece; el seed de reporting se consolida en la convención estándar del proyecto;
el único cubo real conserva exactamente su instancia actual, ahora declarada de forma
explícita en código; y quien cree un cubo nuevo sigue recibiendo un default útil, pero
**visible en el fichero del cubo** en tiempo de autoría, no fabricado en runtime.

## What Changes

1. **`systemReports` pasa a ser OBLIGATORIO (≥1)**, validado en el registro del cubo —
   la misma puerta que `tenantColumns`. El punto de enforcement ya existe:
   `report-cube.validator.ts` (`validateSystemReports`, ~línea 48) hoy hace un
   early-return `if (!cube.systemReports || cube.systemReports.length === 0) return;`;
   ese return se convierte en un `throw` que **falla el arranque** si un cubo no declara
   ningún reporte de sistema. El tipo `ReportCube.systemReports` deja de ser opcional.

2. **Se elimina el fallback mínimo auto-generado por completo** (`buildMinimalSelection`,
   `minimalInstanceName` y la rama del fallback en `seedCubeSystemReports` /
   `expectedSystemReportNames`) — código muerto una vez que ≥1 es obligatorio.

3. **Se consolida el seed en la convención estándar y se ELIMINA
   `reporting-system-reports.seed.ts`** (y su `.spec.ts`):
   - Las **categorías por defecto** (hoy en `CATEGORY_PALETTE`, con sus colores) pasan a
     `@app/reporting/reporting.seed.ts` como array estático con **UUIDs fijos**, igual que
     el array `permissions` que ya vive ahí. Ese fichero es `@aurora-catalyst-generated`;
     editarlo está sancionado (el `.origin` reconcilia; `permissions` ya usa vallas
     `#region customizations`).
   - `@api/reporting/reporting.seeder.ts` gana: (a) siembra de categorías vía `seedAll`
     upsert (`conflictAttributes: ['name']`) — esto requiere una **ruta de bulk-upsert
     para el aggregate interno `report-category`, que hoy NO existe** (solo IAM la tiene
     vía bridge); es la única pieza de infra realmente nueva. (b) la lógica de carga de
     reportes de sistema: inyectar los cubos registrados (token `AURORA_REPORT`), derivar
     las filas de reporte de cada `systemReports` declarado, hacer upsert y **mantener la
     reconciliación de huérfanos** (borrar filas de cubos no registrados o de reportes
     renombrados, borrando primero sus favoritos — el FK del pivote es `constraints:false`,
     sin cascada en BD). Se **conserva** la semántica de "converger al estado declarado".

4. **Se migra el ÚNICO cubo existente**, `accounts-by-role.cube.ts`, para declarar de
   forma explícita su instancia mínima actual, de modo que no se pierde nada:
   `systemReports: [{ name: 'Cuentas por rol', selection: { dimensions: ['role'],
   measures: ['total_accounts'] } }]`.

5. **Se actualiza el skill `catalyst-report-creator`** para que, al crear un cubo NUEVO,
   emita un `systemReport` por defecto (primera dimensión + primera medida) **de forma
   declarativa** dentro del fichero del cubo — el mismo default útil de hoy, pero visible
   en código en tiempo de autoría en lugar de fabricado en runtime.

**Dos decisiones se dejan explícitamente para `design.md`** (no se resuelven aquí):

- **Dónde vive la lógica de carga de reportes de sistema**: inline dentro del
  `reporting.seeder.ts` generado (valla `#region`) vs. un colaborador hand-written (p. ej.
  un loader service) que el seeder invoca. La intención del usuario es "en el seeder";
  el diseño fija la ubicación exacta.
- **La forma de la ruta de bulk-upsert de reporting** para `report-category` (extender el
  create service vs. un pequeño seed helper).

**Fuera de alcance (explícito):**

- Cambios en el catálogo/visor de UI, en el modelo `report-category` o en el contrato
  GraphQL (esos llegaron en `refine-reporting-catalog-and-categories`, ya archivado).
- Cambios en el motor de agregación (`report-engine`) más allá del **tipo** `ReportCube`
  y su **validador** de registro. Tenant scoping, whitelist de selección y guard de
  cardinalidad se mantienen intactos.
- Migración de datos. El subsistema conserva su semántica de seed idempotente y
  convergente al arranque.

## Capabilities

### Modified Capabilities

<!--
El subsistema de reportes (report-engine / report-catalog) tiene sus specs en el change
`add-reporting-subsystem`, que aún NO está en `openspec/specs/`. Por diseño del parser de
OpenSpec, un delta `MODIFIED` debe apuntar a una spec archivada existente; aquí no la hay.
Por eso este change NO autora deltas `MODIFIED` contra specs inexistentes: el contrato del
cubo (`systemReports` obligatorio) y la consolidación del seed se expresan en prosa de
proposal/design/tasks. Cuando `add-reporting-subsystem` se archive, este endurecimiento
del contrato consolidará de forma coherente.
-->

None

## Business rules affected

- **BR-REPORT-001** (`reporting/report`) — **mantiene**. El validador de registro que se
  edita conserva intacta la puerta de `tenantColumns` (scoping por tenant en cada tabla
  del cubo); solo se endurece la rama de `systemReports`.
- **BR-REPORT-002** (`reporting/report`) — **mantiene**. Cada `systemReports[].selection`
  declarado se sigue validando contra la whitelist del cubo y el guard de cardinalidad en
  el registro (`validateReportSelection` + `checkCardinality`). Este change hace la
  declaración obligatoria, pero no altera qué hace válida a una selección.

### Nuevas

- BR-REPORT en `reporting/report` — Todo cubo registrado DEBE declarar al menos un
  `systemReport` (≥1); el registro del cubo (`validateCubeRegistration`) falla el arranque
  si no lo hace. Se elimina el reporte de sistema mínimo auto-generado
  (`dimensions[0]` + `measures[0]`): la descubribilidad del catálogo se garantiza mediante
  instancias **declaradas por el autor del cubo**, nunca fabricadas en runtime.

> Los identificadores definitivos (número de secuencia) los asigna
> `/business-rules:promote` tras `/opsx:archive`, creando el scaffold en
> `blueprint/reporting/business-rules/report.md` con estado `proposed` y marcadores
> `[VERIFICAR]`.

## Harness rules applicable

- **HR-PORTS-001 — COMPLY**. El tipo (`report-cube.types.ts`) y el validador
  (`report-cube.validator.ts`) siguen bajo `backend/src/@aurora/modules/report-engine/`
  sin importar nada de `@app` ni `@api`; el cambio (hacer `systemReports` no opcional +
  `throw` en el gate) no introduce ninguna dependencia cross-layer.
- **HR-CODEGEN-001 — COMPLY**. `reporting.seed.ts` (`@app`) y `reporting.seeder.ts`
  (`@api`) llevan el header `@aurora-catalyst-generated` y se editan **directamente**,
  con vallas `#region` (el `.origin` reconcilia la regeneración). El fichero
  hand-written `reporting-system-reports.seed.ts` que se borra **no** es generado. No se
  crea ningún módulo/fichero paralelo (shadow) para esquivar el generado.
- **HR-MODULES-001 — COMPLY**. La lógica de siembra de reportes de sistema se consolida
  en el `reporting.seeder.ts` **generado** (registrado por la convención estándar del
  codegen); no se añade una composición root paralela ni un shadow module.
- **HR-ACL-001 — COMPLY**. La lógica reubicada no introduce el double cast `as unknown as`
  (regla content-blocked). El uso puntual de `as any` preexistente sobre inputs de los
  services de dominio no es un double-cast ACL.
- **HR-FLOWS-001 — COMPLY**. No se toca ni se crea ningún flujo de protocolo
  hand-written; el seeder no es un flujo (no aplica barrel-and-spread + composite handler).
- **HR-BARRELS-001 / HR-BARRELS-002 — COMPLY**. Los imports se mantienen por barrel
  (`@aurora/modules`, `@aurora/modules/report-engine`); no se añaden deep-path imports.
- **HR-MODES-001 — COMPLY** (informational). El endurecimiento del contrato del cubo y la
  actualización del skill son trabajo de Framework mode (generalizar el patrón para quien
  consuma después), no un parche defensivo de Solution mode.

## Impact

- **Motor (`@aurora/modules/report-engine`)**:
  - `report-cube.types.ts` — `ReportCube.systemReports` deja de ser opcional (`?`).
  - `report-cube.validator.ts` — `validateSystemReports`: el early-return por lista
    vacía pasa a `throw` (falla el boot); se elimina la ambigüedad "0 = usa el mínimo".
- **Backend `@app` (generado, editado)**:
  - `reporting.seed.ts` — nuevo array estático de categorías por defecto con UUIDs fijos
    (colores desde `CATEGORY_PALETTE`), en su valla `#region`.
- **Backend `@app` (hand-written, ELIMINADO)**:
  - `report/infrastructure/seeds/reporting-system-reports.seed.ts` y su `.spec.ts` — se
    borran; su semántica útil (convergencia + limpieza de huérfanos) se conserva en la
    convención estándar.
- **Backend `@api` (generado, editado)**:
  - `reporting.seeder.ts` — (a) siembra de categorías vía `seedAll` upsert; (b) carga de
    reportes de sistema desde los cubos registrados (`AURORA_REPORT`) + reconciliación de
    huérfanos (con borrado previo de favoritos). Requiere una **ruta de bulk-upsert nueva**
    para `report-category` (hoy inexistente) — forma a decidir en `design.md`.
- **Cubo (hand-written, editado)**:
  - `report/infrastructure/cubes/accounts-by-role.cube.ts` — declara explícitamente su
    `systemReports` con la instancia actual (`Cuentas por rol` → `role` / `total_accounts`).
- **Skill**:
  - `.claude/skills/catalyst-report-creator/**` — emitir el `systemReport` por defecto de
    forma declarativa al autorar un cubo nuevo; actualizar Path A/B y gotchas para reflejar
    que `systemReports` es obligatorio y que el mínimo auto-generado ya no existe.
- **Inventario verificado contra código**: existe **exactamente un** `*.cube.ts`
  (`accounts-by-role.cube.ts`) y **ninguno** declara `systemReports` hoy. El seed especial
  tiene 407 líneas y ocho servicios inyectados.
- **Migración de datos**: **ninguna** (seed idempotente y convergente al boot).
- **Tier**: **Complex** (cambio de contrato del motor + consolidación de infra de seed con
  una ruta de bulk-upsert nueva + borrado de un seeder de 407 líneas + reconciliación de
  huérfanos preservada). Gates: **TDD activo** para la lógica hand-written (el `throw` del
  validador; la lógica de carga/huérfanos allí donde `design.md` decida ubicarla) —
  EXCLUYE lo que solo toque código generado; **judgment-day** (dual review en contexto
  fresco) antes de archivar.
- **Security-review — NO se dispara.** Evaluado contra el gate de superficie: no se tocan
  auth/authz (`@Auth`, guards, permisos), ni secretos/SOPS/env, ni endpoints públicos
  nuevos, ni uploads, ni cripto, ni raw SQL nuevo (la siembra usa services de dominio). La
  superficie de seguridad queda intacta → el gate no corre.
