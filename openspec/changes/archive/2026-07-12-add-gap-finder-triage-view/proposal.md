# add-gap-finder-triage-view

## Why

El programa **Valuation Gap Finder** ya tiene su workbench de analista construido: la change 1 (`add-gap-finder-analyst-workbench-backtesting`) levantó las fundaciones (`workbench/`, `WorkbenchPageShell`, `WorkbenchPageHeader`, swap de navegación) + la vista V9; la V2 «Lanzar estudio» (`add-gap-finder-study-pipeline`) añadió el flujo de pipeline; V3/V4 completaron informe y evolución. Falta la **V1 «Bandeja de triaje»** — la primera pantalla del recorrido del analista según `design_handoff_valuation_gap_finder/README.md` §V1.

Hoy las **ideas de inversión capturadas** (`investment-idea`) solo tienen su CRUD generado de back-office: una tabla plana sin contexto de decisión. El analista necesita una **bandeja de triaje** que responda «¿merece esta idea que gaste tiempo estudiándola?» en menos de 10 minutos, con un **pre-screen** de valoración inline (PER, FCF yield, semáforo de deuda) DERIVADO de datos que YA tenemos localmente, y dos acciones: **estudiar** (deriva a V2 con el ticker precargado) o **descartar** (con categoría y comentario, para alimentar el post-mortem del coste de omisión, V6).

Esta es la **change 5 del programa** (tier Complex). Es la **primera change del programa que edita un `*.aurora.yaml` y ejecuta `catalyst generate`**: añade tres campos de descarte a `investment-idea`, con los riesgos de regeneración conocidos que el plan de `design.md` mitiga.

## What Changes

- **Tres campos nuevos en `blueprint/gap-finder/investment-idea.aurora.yaml`** (regenerados con `catalyst generate`): `discardCategory` (enum nullable, taxonomía cerrada de 5 valores), `discardComment` (text nullable), `discardedAt` (dateTime nullable). Los tres nullable: una idea nace SIN descartar; una idea DESCARTADA = `discardedAt` NOT NULL. Un descarte es una anotación a nivel de idea, NO una `decision` (BR-GAPFINDER-001 intacta — ver «Business rules affected»).

- **Regeneración del módulo `investment-idea`** (back + front) vía `catalyst generate`, seguida de **auditoría de `.origin`** (con foco en el seed del BC — memoria del proyecto: el `.origin` del seed puede colapsar permisos). El seed NO debería regenerarse (no se añade permiso), pero se audita igual.

- **Nueva vista de workbench `workbench/features/triage`** (hand-authored, hermana de `launch`/`report-selector`/`evolution-selector`), calcando el patrón de lista establecido: `au-data-table` paginada + `WorkbenchPageHeader` (icono `lucideInbox`) + `listContainerClass('standalone')`, SIN `WorkbenchPageShell` (convención de pantallas de lista). Columna de acciones PRIMERA con dropdown («Estudiar» · separador · «Descartar…» destructivo); filas descartadas con opacidad + chip «Descartada · categoría» + acción «Restaurar».

- **Pre-screen inline derivado de datos ya ingeridos** (NO fetch a FMP por idea): por cada idea se resuelve `idea.ticker → company (por ticker) → último `study` (por `companyId`, `studyDate` desc)` reutilizando queries generadas (`COMPANY_LIST_CONFIG`, `STUDY_LIST_CONFIG` vía barrel), y se muestran `peTtm`, `fcfYield` y el semáforo de deuda (`netDebtEbitda` + `peerMedianNetDebtEbitda`) reutilizando `deriveDebtTrafficLight` (`workbench/ui/debt-traffic-light/debt.derive.ts`). Si el ticker nunca se estudió → chips **«— sin dato»** de primera clase, nunca un cero fabricado.

- **Descarte / restauración sobre la superficie de update GENERADA**: la mutación `gapFinderUpdateInvestmentIdeaById` (`@Auth('gapFinder.investmentIdea.update')`, permiso ya sembrado) fija/limpia `discardCategory`/`discardComment`/`discardedAt`. NO se añade endpoint ni permiso nuevos. El descarte se recoge en un **diálogo** (`hlm-dialog`) con select de categoría obligatorio + comentario + Confirmar (deshabilitado hasta completar) + Cancelar.

- **Cross-link «Estudiar» → V2**: la acción navega a `/gap-finder/workbench/launch?ticker=<T>&origin=IDEA` (se añade lectura de query-params a la `launch.page`, hoy sin ellos) y marca la idea `isStudied = true` vía la update generada (la idea queda «procesada por el triaje»; ver design.md §isStudied).

- **Cabecera con contador** «N pendientes · triaje estimado ~X min» (derivado: `count(pendientes) × MINUTOS_POR_IDEA`, constante de UI) + select de origen + botón Refrescar. Pie con nota del coste de omisión (SIN enlace a V6 — aún no existe).

- **i18n**: nuevo bloque `triage` en el scope `gap-finder` (`frontend/public/i18n/gap-finder/{es,en}.json`) + clave `navigation.Triage` en el scope `navigation`.

## In scope

- Los tres campos de descarte en la YAML + su regeneración (back + front) + auditoría de `.origin`.
- La vista `workbench/features/triage` completa: página, columnas curadas, actions-cell, diálogo de descarte, chips «— sin dato», contador de cabecera, filas descartadas de-enfatizadas + restaurar.
- El derive puro del pre-screen (join por ticker + selección del último study + degradación honesta) y la reutilización de `deriveDebtTrafficLight`.
- El item de navegación «Bandeja de triaje» en `workbench.navigation.ts` + icono + i18n.
- El soporte de query-params (`ticker`, `origin=IDEA`) en `launch.page` y el flip de `isStudied` al estudiar.
- i18n es+en de la vista y de la navegación.

## Out of scope

- **Columna «Prioridad»** (número + microbarra que muestra el diseño §V1): `investment-idea` NO tiene campo de prioridad y el PRD no define su fuente. Fabricar un número sería inventar señal. Se OMITE la columna; como proxy de orden honesto se documenta el orden por `capturedAt` desc (frescura) — NO se etiqueta como «prioridad». Ver design.md.
- **Fetch por idea a FMP**: el pre-screen sale SOLO de datos ya ingeridos localmente (decisión cerrada). Una idea sin estudio previo muestra «— sin dato», no dispara ingesta.
- **Captura de ideas (crons dataroma/RSS/webhook n8n)**: la alimentación del inbox es de fases posteriores (Fase 5); esta change consume ideas ya presentes.
- **Enlace a V6 (post-mortem/coste de omisión)**: la vista aún no existe; el pie menciona el coste de omisión SIN enlace muerto.
- **Panel inline bajo la fila** (mecanismo que muestra el diseño): se sustituye por un diálogo (ver design.md §Mecanismo de descarte); misma arquitectura de información, menor coste que introducir expansión de fila en `au-data-table`.
- **Reconciliación pipeline→idea de `isStudied` al completar el estudio con `origin=IDEA`**: refinamiento futuro (ver design.md §isStudied); en v1 el flip es al lanzar.

## Program context (multi-change)

| Paso | Alcance | Change |
| --- | --- | --- |
| 1 | Fundaciones workbench + V9 Backtesting | `add-gap-finder-analyst-workbench-backtesting` |
| 2 | V2 «Lanzar estudio» (pipeline) | `add-gap-finder-study-pipeline` |
| 3–4 | V3 Informe · V4 Evolución | changes archivadas |
| **5 (ESTA)** | **V1 «Bandeja de triaje» + campos de descarte** | `add-gap-finder-triage-view` |
| 6..N | V5 Decisiones · V6 Post-mortem · V7 Costes IA · V8 Salud | changes futuras |

## Business rules affected

Consultado `blueprint/gap-finder/business-rules/` vía el índice (`blueprint/business-rules-index.json`).

- **BR-GAPFINDER-001 — `mantiene`**: «Toda decisión exige comentario y queda anclada al estudio (study) que la motivó». Un descarte a nivel de idea NO es una `decision`: no crea fila en `decision`, no exige `studyId`, no toca `decision.studyId` NOT NULL. La regla queda INTACTA — el descarte de idea y la decisión de inversión son planos distintos.
- **BR-GAPFINDER-016 / -017 / -018 — `mantiene`**: gobiernan el `study-run`/pipeline (dedupe FR-15, validación de ticker en vivo, `study_run`=ejecución). El cross-link «Estudiar» reutiliza el flujo de V2 sin alterarlo; el gate y el dedupe siguen aplicándose en la `launch.page`.

### Nuevas

- BR-GAPFINDER en `gap-finder/investment-idea` — El descarte de una idea es una anotación a nivel de idea (`discardCategory` de taxonomía cerrada + `discardComment` obligatorio + `discardedAt`), NO una `decision`: no crea fila en `decision`, no exige `study`, y NO invoca BR-GAPFINDER-001. Idea descartada = `discardedAt` NOT NULL; se conserva (borrado lógico reservado a `deletedAt`) para el post-mortem del coste de omisión (V6).
- BR-GAPFINDER en `gap-finder/investment-idea` — El pre-screen del triaje se deriva SOLO de datos ya ingeridos (último `study` del ticker vía `company`); un ticker sin estudio previo se muestra como «— sin dato», nunca dispara ingesta ni fabrica valor.

(Identificadores reales y cuerpo asignados por `/business-rules:promote` tras `/opsx:archive`; `investment-idea` aún no tiene fichero de reglas — este change lo estrena.)

## Harness rules applicable

Consultado `blueprint/harness-rules-index.json` (`byPath`/`byKeyword`).

- **HR-CODEGEN-001 — COMPLY (blocking, `blueprint/gap-finder/investment-idea.aurora.yaml` + `backend/src/@app|@api/gap-finder/investment-idea/**` + `frontend/.../apps/gap-finder/investment-idea/**`)**: el cambio de esquema se expresa en la YAML y se propaga con `catalyst generate`; los ficheros generados se editan/regeneran directamente y los `.origin` se reconcilian (no se crea módulo paralelo para «no tocar» el generado). La vista de triaje NO es un shadow del CRUD generado: es una feature de workbench hand-authored que CONSUME las queries generadas.
- **HR-MODULES-001 — COMPLY (blocking, `frontend/.../apps/gap-finder/**`)**: `workbench/features/triage` es una vista net-new de analista (hermana de `launch`/`report-selector`), NO una copia del `investment-idea` generado. El CRUD generado sigue intacto y alcanzable por URL.
- **HR-BARRELS-001 — COMPLY (informational, `frontend/.../apps/**`)**: los imports cruzados van por barrel — `from '@aurora'` (composables/graphql/servicios), `@spartan-ng/helm/*`, y el reuso de configs de otros módulos (`COMPANY_LIST_CONFIG`, `STUDY_LIST_CONFIG`) por el barrel del módulo (`.../gap-finder/company`, `.../gap-finder/study`), nunca por deep-path a `data-access/*`. Los imports internos del workbench usan rutas relativas `./`.
- **HR-MODES-001 — COMPLY (informational, `frontend/.../apps/**`)**: Solution mode. Se OMITE la columna de prioridad especulativa; el pre-screen y el descarte se resuelven con el mínimo código sobre la forma establecida; los componentes viven locales a `workbench/ui/` (sin promoción a `@aurora/components`).

Ninguna otra HR gobierna los paths tocados. En particular **HR-FLOWS-001 NO aplica**: esta change NO añade ningún flujo hand-written de backend (el pre-screen se ensambla en el frontend con queries generadas); si en `apply` se optase por la alternativa de query de backend (design.md §Alternativa B), HR-FLOWS-001 pasaría a gobernar y debería declararse.

## Security gate

**NO fires.** La superficie de seguridad queda intacta:

- **Sin endpoint nuevo**: el descarte/restaurar reutiliza la mutación generada `gapFinderUpdateInvestmentIdeaById`, ya existente y `@Auth`-gateada. El pre-screen reutiliza queries de paginación generadas (`gapFinderPaginateInvestmentIdeas`, `...Companies`, `...Studies`).
- **Sin permiso nuevo**: `gapFinder.investmentIdea.update` (descarte/estudiar), `.get`/`.access` (lectura) ya están sembrados (`gap-finder.seed.ts`, `roleIds: []`). La vista se gatea con permisos existentes.
- **Sin secreto** (SOPS/env), **sin auth/authz nueva** (los `@Auth` regenerados se re-emiten idénticos; el regen no cambia el wiring de guards ni de permisos), **sin uploads, sin queries raw, sin cripto/token/sesión**.
- Los campos nuevos aceptados por la update se validan por el `field-schema` generado (enum para `discardCategory`, longitud/tipo para el resto) — no es superficie de autorización.

Como el gate es basado-en-superficie, no se dispara `/security-review`. En `tasks.md` se incluye una **tarea de evaluación de superficie** que confirma este veredicto contra el diff real y solo ejecuta `/security-review` si el implementador introdujera una superficie nueva (p.ej. la Alternativa B de backend).

## Impact

- **Esquema**: `blueprint/gap-finder/investment-idea.aurora.yaml` (+3 campos).
- **Backend (regenerado, mecánico)**: `backend/src/@app/gap-finder/investment-idea/**` y `backend/src/@api/gap-finder/investment-idea/**` (field-schema, drizzle schema, DTOs, GraphQL, resolvers/controllers) + regeneración de tipos GraphQL (nuevo enum `GapFinderInvestmentIdeaDiscardCategoryEnum`). **Sin backend hand-written.** Auditoría de `.origin` obligatoria (foco: `gap-finder.seed.ts`).
- **Frontend (regenerado, mecánico)**: `frontend/.../apps/gap-finder/investment-idea/**` (columnas/form/graphql/i18n del CRUD) + `frontend/src/app/aurora.types.ts` (nuevo enum).
- **Frontend (hand-authored, aditivo)**:
  - `frontend/.../apps/gap-finder/workbench/features/triage/**` — vista nueva (página, columnas, actions-cell, diálogo de descarte, resolver, derive del pre-screen).
  - `frontend/.../apps/gap-finder/workbench/workbench.navigation.ts` — item «Bandeja de triaje».
  - `frontend/.../apps/gap-finder/workbench/workbench.routes.ts` — ruta `triage`.
  - `frontend/.../apps/gap-finder/workbench/workbench-icons.providers.ts` — icono `lucideInbox` (si no está ya registrado).
  - `frontend/.../apps/gap-finder/workbench/features/launch/launch.page.ts` — lectura de query-params `ticker`/`origin`.
  - `frontend/public/i18n/gap-finder/{es,en}.json` (bloque `triage`) + `frontend/public/i18n/navigation/{es,en}.json` (`Triage`).
- **Migración de datos**: la añade el motor de esquema al regenerar (columnas nullable — sin backfill; los `tools`/migrations no son necesarios: columnas nullable aditivas).
- **Sin dependencias nuevas**.
- **Tier**: Complex. Gates: TDD activo (lógica hand-written del pre-screen/derive/query-params/contador), `judgment-day` (doble review, fresh context) antes de commit/PR, y evaluación de superficie de seguridad (no dispara `/security-review` salvo cambio de superficie en apply).
