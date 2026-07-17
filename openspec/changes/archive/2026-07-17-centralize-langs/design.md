# Design: centralize-langs

## Context

Cuatro catálogos de idiomas conviven desconectados (ver proposal). El puerto ya existe: `CoreGetLangsService` / `CoreGetFallbackLangService` son clases abstractas de `@aurorajs.dev/core-back` con `get<T>()` genérico; el tipo `CoreLang` lo define este repo en `backend/src/@aurora/modules/graphql/core.graphql` — extender el mecanismo no toca core-back. El binding actual vive en `SharedModule` (`@aurora`), apuntando a los adaptadores JSON de `@aurora/modules/lang/`. El precedente de composición explícita ya existe: `@config/storage-account/storage-account.providers.ts` (patrón D2, skill `catalyst-provider-composition`). Las decisiones de diseño se cerraron en conversación y están registradas en engram (`topic architecture/lang-centralization`).

## Goals / Non-Goals

**Goals:**

- Una única fuente de verdad runtime para el catálogo de idiomas (`coreGetLangs`), con adaptador conmutando por edición explícita de código.
- `environment.lang` como gobierno build-time de los idiomas del panel (Transloco), eliminando la config muerta y el `'es'` hardcodeado.
- BC `common` generado y sembrado sin romper `IamUser.langId`.
- Convención de autoría i18n de datos cerrada y comunicada por briefing a `aurora-catalyst-cli` y `aurora-json-schema`.
- Skill de IA + documentación de desarrollador del mecanismo completo.

**Non-Goals:**

- Implementar el codegen embedded/tabla en este repo (vive en `aurora-catalyst-cli`; aquí solo el contrato).
- Generar `country` (bloqueado hasta que el CLI soporte tabla companion).
- Regenerar `custom-field-*` con campos i18n generados (change futuro, post-CLI).
- Persistir la elección de idioma del switcher o aplicar `IamUser.langId` al login (gap conocido, change aparte).
- Tocar `@aurorajs.dev/core-back`.

## Decisions

### D1. Composition point en `@config/lang/lang.providers.ts` (HR-PORTS-001)

`langProviderBindings: Provider[]` es el ÚNICO fichero que liga `CoreGetLangsService` y `CoreGetFallbackLangService` a un adaptador concreto; `SharedModule` hace spread del array y deja de decidir. Espejo exacto de `storageAccountProviderBindings`.

- **Por qué no un flag/env**: la selección de provider es una decisión de PROYECTO en código (doctrina D2 ya establecida en storage); un env var oculta la decisión y habilita estados imposibles (flag=table sin BC common instalado).
- **Por qué no dejarlo en `SharedModule`**: cuando el binding apunte al adaptador tabla habría import `@aurora → @app/common`, anchor pattern prohibido por HR-PORTS-001. `@config` es capa de composición y puede importar de cualquier capa.
- **Gotcha vigente**: si el import del providers cierra ciclo con `SharedModule`, importar deep al fichero hoja (crash metatype ya sufrido en `@config`; HR-BARRELS-001 es informational y admite esta excepción documentada).
- Este repo termina cableado al adaptador **tabla** (dogfooding); el default documentado para proyectos sin BC common es JSON.

### D2. Adaptador tabla en `@app/common`, misma forma que el JSON

`CommonGetLangsFromTableService` (y `CommonGetFallbackLangFromTableService`) viven en `@app/common/lang/` — implementan el puerto de framework consultando el repositorio generado de `CommonLang`, mapean fila → forma `CoreLang` (mismos nombres de campo: el YAML de lang ya calca la forma) y cachean vía `CACHE_MANAGER` con la misma key `common/langs` que el JSON. El fallback resuelve `APP_FALLBACK_LANG` (config) contra la tabla por `iso6392`, igual que el JSON lo hace contra el array.

- **Por qué `@app/common` y no `@bridges`**: la frontera es framework ↔ app (HR-PORTS-001), no BC ↔ BC (HR-BRIDGES-001). Precedente: `StorageAccountLocalFileManagerService` en `@app/storage-account`.
- **Arranque**: el adaptador falla con error explícito y accionable si la tabla está vacía ("run seed") — no hay fallback silencioso al JSON, que enmascararía un seed roto.

### D3. Panel gobernado por `environment.lang`; semántica de los tres campos

`app.config.ts` lee `environment.lang` para Transloco: `defaultLang` y el fallback de claves desde `fallback`, `availableLangs` desde `langs`. **`base` NO interviene en el panel**: es el idioma principal de DATOS (D7). Definición de los tres campos: `langs` = universo de idiomas de la instalación (switcher del panel Y banderas de gestión de traducciones de datos); `fallback` = idioma por defecto del frontend (arranque, claves faltantes, contextos pre-auth como el login); `base` = idioma principal de datos. `fallback` y `base` casi siempre coinciden, pero son conceptos distintos y se documentan por separado. `transloco.config.ts` (tooling de keysManager) se mantiene alineado manualmente — es dev-tooling, no runtime. El `isActive` del catálogo queda como interruptor server-side de locales de datos (`tools-custom-field-i18n.service` valida contra él); su rol final se revisa en open questions.

- **Resolución en un solo sitio**: `LangService` (frontend) expone un computed nuevo `panel` = idiomas de `environment.lang.langs` resueltos contra el catálogo por `iso6392` (el environment ACTIVA el idioma; el catálogo DESCRIBE — nombre, bandera, UUID — sin gate de `isActive`). El ORDEN lo define la posición en el array `langs` — no el `sort` del catálogo: quien activa decide también el orden, reordenable sin tocar BD (`sort` queda como orden interno del catálogo para otros usos). Un idioma de `langs` sin entrada en el catálogo no puede mostrarse (sin metadatos) y se omite. Switcher del toolbar y selector del form de Account consumen `panel`; nadie más repite la resolución.
- **Por qué build-time y no runtime**: los ficheros `public/i18n/xx.json` son assets del build; un idioma "activado" en runtime sin su fichero rompe el switcher (fallo verificado). Quien añade un idioma a `environment.lang.langs` es responsable de añadir su JSON de traducciones — documentado en la guía de desarrollador.
- El campo `Environment['lang']` pasa de muerto a operativo; su JSDoc en `environment.type.ts` documenta la semántica y la responsabilidad del fichero i18n.

### D4. Seed de `CommonLang` con UUIDs preservados

El seed del BC common inserta los 5 idiomas con los UUIDs, nombres y metadatos EXACTOS de `core-langs.ts` (`IamUser.langId` ya referencia esos UUIDs sin FK física — columna `uuid` sin `.references()`). Idempotente (upsert por id). Tras generarse la tabla, `core-langs.ts` queda como dato del adaptador JSON default, no se borra.

### D5. Convención YAML i18n (contrato para los briefings)

- Declaración: `isI18n: true` por campo de negocio (propiedad ya existente en `aurora-2.0.json`) + `i18nStrategy: embedded | table` a nivel de aggregate (propiedad NUEVA para `aurora-json-schema`; default `embedded`).
- El desarrollador NO declara columnas técnicas: en `embedded` el CLI emite `<campo>_i18n` (jsonb) + `<campo>_i18n_search_text` (text) con naming controlado por el generador (nunca `snakeCase()` de lodash, que produce `label_i_18_n`); en `table` el CLI deriva la tabla companion `<agregado>_i18n` completa (id, rowId, FK al padre, langId, unique compuesto, timestamps) — a diferencia del legacy, donde se repetían a mano.
- `translatedLocales` (embedded): UNIÓN de los locales presentes en cualquier campo i18n de la fila. Barato, monotónico, responde a "¿existe contenido traducido?"; la completitud por campo la resuelve el `search_text` por columna. Alternativa descartada: intersección (penaliza filas parcialmente traducidas y complica el recálculo).
- El recálculo de `search_text`/`translatedLocales` en handlers generados invocará un servicio de framework (generalización del actual `tools-custom-field-i18n.service`); DÓNDE vive (core-back vs `@aurora` scaffold) se decide en el change del CLI — apuntado como open question del briefing.
- `country.aurora.yaml` se adapta YA a esta convención (campos de negocio marcados, `i18nStrategy: table`) aunque su generación quede gateada — el YAML es el ejemplo canónico del briefing.

### D6. Briefings como artefactos del change

Dos briefings en `openspec/changes/centralize-langs/briefings/`: `aurora-catalyst-cli.md` (codegen embedded + portar codegen tabla del legacy `aurora-cli`, que conserva `Property.isI18n`, filtros y naming pero perdió el template de segunda tabla) y `aurora-json-schema.md` (`i18nStrategy`, semántica de `isI18n`). Mismo patrón que SPEC-08: cada repo ejecuta su propio change; el briefing es el contrato.

### D7. UX de gestión de traducciones (contrato, implementación gateada al CLI)

Patrón probado del legacy Aurora, adoptado como contrato para los módulos i18n generados:

- **Columna "Traducciones"** en el listado: icono con desplegable que lista los idiomas de **`environment.lang.langs`** en el orden del array — estén o no activos en el catálogo de BD: la gestión de traducciones de datos la gobierna el environment, igual que el panel. Cada entrada muestra la bandera (metadatos del catálogo matcheados por `iso6392`, sin gate de `isActive`) y ofrece **Editar** si la traducción existe o **Nuevo** si falta; el icono se destaca (rojo) cuando falta alguna traducción de un idioma de `environment.lang.langs`. Fuente del estado: `availableLangs` (estrategia tabla) / `translatedLocales` (embedded) contra `environment.lang.langs`.
- **Editar traducción no principal**: formulario con los campos NO traducibles bloqueados (solo lectura, valores del idioma principal como referencia) y solo los campos `isI18n` editables; acción **"Borrar traducción"** disponible.
- **Idioma principal de datos** = `environment.lang.base` (esa es su única semántica, D3). Editarlo = formulario completo (campos base + traducibles), sin opción de borrar traducción.
- **`environment.lang.fallback`** = idioma por defecto del frontend (D3): arranque del panel, claves faltantes y contextos sin preferencia resoluble (login y demás pantallas pre-auth). Mecanismos de preferencia pre-auth (cookie/variable de sesión) quedan fuera — enlazan con el gap ya conocido de persistencia de elección de idioma (non-goal).
- **Borrado del ítem** desde el listado: elimina la fila principal Y todas sus traducciones mediante **cascada aplicativa** — el delete handler generado borra las filas companion por `<agregado>Id`, SIN constraint de BD (el legacy usaba `avoidConstraint: true`; el patrón se conserva). En embedded es intrínseco (los mapas viven en la fila).
- **Invariante de dominio** (a enforcar en el change que implemente la UI): la traducción del idioma base es obligatoria e imborrable. El backend no conoce `environment.lang.base` (build del frontend) — la fuente de enforcement server-side queda como open question del briefing.

Implementación: los componentes de listado/detalle los emite el CLI, así que este contrato viaja ENTERO en el briefing de `aurora-catalyst-cli` (con `country` como piloto); las piezas compartidas de frontend (celda de traducciones, menú de banderas) se diseñarán como componentes de `@aurora` en ese change posterior, no en este.

### D8. Estrategia de tests (TDD activo, tier Complex)

Lógica hand-written y su runner:

- **Backend** (`pnpm --filter aurora-back test -- --testPathPattern=<scope>`): adaptadores tabla (mapping fila→CoreLang, cache, error de tabla vacía, fallback por `APP_FALLBACK_LANG`), seed idempotente con UUIDs preservados. Gotcha conocido: no unit-testear clases `@Auth`-decoradas (limitación ESM de ts-jest) — los adaptadores no son resolvers, no aplica.
- **Frontend** (`pnpm --filter aurora-front test -- <fichero>`): computed `panel` de `LangService` (intersección, matching por `iso6392`, orden por `sort`), wiring de `app.config` (defaultLang/fallback desde environment).
- Los generados del BC common NO se testean unit (artefacto del CLI, exención objetiva); smoke por arranque + e2e de endpoints si aplica en `backend/test/acceptance/common/`.

## Risks / Trade-offs

- [Tabla `common_lang` vacía en boot con adaptador tabla cableado] → error explícito y accionable del adaptador + seed idempotente incluido en el mismo change; el swap del binding es el ÚLTIMO paso del apply.
- [Ciclo de barrels en `@config` (crash metatype)] → import deep al fichero hoja; verificación = arranque del backend, no solo build.
- [Divergencia `environment.lang.langs` ↔ ficheros `public/i18n/*.json`] → responsabilidad documentada en la guía + el computed `panel` interseca con el catálogo, así que un idioma sin traducciones nunca aparece por accidente desde el backend; el riesgo residual (env declara idioma sin JSON) es build-time y del desarrollador.
- [Match por `iso6392` entre environment y catálogo] → convención documentada; si un proyecto necesita variantes regionales (`pt-BR`), el campo `ietf` existe en el catálogo pero NO se soporta en esta iteración (open question del briefing).
- [Briefings se desactualizan respecto a la implementación real del CLI] → el briefing declara contrato mínimo + open questions; la verdad final la fija el change del CLI, y `country.aurora.yaml` versionado aquí es el ejemplo ejecutable contra el que validar.
- [Dogfooding tabla en este repo divergiendo del default JSON de proyectos nuevos] → ambos adaptadores comparten forma y cache key; la skill documenta el swap en ambos sentidos (rollback = revertir el edit del providers).

## Migration Plan

1. Backend: composition point + spread en `SharedModule` (binding sigue JSON — no-op funcional, verificable por arranque).
2. Frontend: `environment.lang` → Transloco + computed `panel` + consumidores (switcher, account form).
3. YAMLs common adaptados + `catalyst generate` (lang, AAL 1-3) + seed UUIDs + migración de BD.
4. Adaptador tabla + tests + swap del binding en `@config` (último paso backend).
5. Briefings + skill + docs + registry.

**Rollback**: revertir el edit de `lang.providers.ts` al adaptador JSON (un fichero); el resto es aditivo. Sin migración de datos destructiva.

## Open Questions

- Ubicación del servicio de framework para recálculo de `search_text`/`translatedLocales` (core-back vs scaffold `@aurora`) — se decide en el change de `aurora-catalyst-cli`; el briefing lo lleva como open question.
- Soporte de variantes regionales (`ietf`, `pt-BR`) en el matching panel↔catálogo — fuera de esta iteración, apuntado en el briefing.
- Fuente de enforcement server-side del idioma principal de datos (la traducción base es imborrable, D7): el backend no conoce `environment.lang.base`; candidatas: reutilizar `APP_FALLBACK_LANG` o introducir `APP_BASE_LANG` alineado por convención — se decide en el change que implemente la UI.
- Rol residual de `isActive` en el catálogo: con panel y gestión de traducciones gobernados por `environment.lang` (D3/D7), a `isActive` solo le queda la validación server-side de locales de datos (`tools-custom-field-i18n.service`). El backend no puede leer `environment.lang.langs` (build frontend), así que hay que elegir: convención `environment.lang.langs ⊆ catálogo activo` (documentada), cambiar la fuente de validación, o retirar el flag. Se decide en el briefing/change del CLI.
- Preferencia de idioma pre-auth vía cookie/variable de sesión (login) — enlaza con el gap de persistencia de elección de idioma; fuera de esta iteración.
