# Proposal: centralize-langs

## Why

Hoy conviven cuatro catálogos de idiomas desconectados: el JSON hardcodeado del backend (`core-langs.ts`, servido por `coreGetLangs`), la lista de Transloco (`transloco.config.ts`), la config muerta `environment.lang` (declarada en los cinco environments, cero consumidores) y el aggregate `CommonLang` (`blueprint/common/lang.aurora.yaml`, nunca generado). Además, las traducciones de datos se implementan a mano (patrón jsonb artesanal en `tools/custom-field-group`) porque el CLI catalyst perdió el codegen de tablas i18n al migrar del legacy `aurora-cli`. Centralizamos: una única fuente de verdad, activación explícita por entorno para el panel, y dos estrategias de traducción de datos generables por el CLI.

## What Changes

- **Puerto + dos adaptadores para el catálogo de idiomas**: `CoreGetLangsService` / `CoreGetFallbackLangService` (puerto ya existente en `@aurorajs.dev/core-back`) pasan a tener dos adaptadores: el JSON actual (`@aurora`, default para proyectos sin BC common) y uno nuevo respaldado por la tabla `CommonLang` (`@app/common`). El cableado se mueve de `SharedModule` a un composition point `@config/lang/lang.providers.ts` (patrón D2 de `storage-account`); el swap de adaptador es un edit explícito de ese fichero, sin flags ni imports dinámicos. Este repo termina cableado al adaptador tabla (dogfooding).
- **`environment.lang` revive como gobierno de idiomas de la instalación**: `langs` = universo de idiomas (switcher del panel y banderas de gestión de traducciones de datos), `fallback` = idioma por defecto del frontend (arranque, claves faltantes, pre-auth), `base` = idioma principal de DATOS. `app.config.ts` deja de hardcodear `defaultLang: 'es'` y configura Transloco desde `fallback`/`langs` en build-time. Al `isActive` del catálogo le queda la validación server-side de locales de datos; su rol final es open question del briefing.
- **Importación y generación del BC common**: se adaptan los YAMLs (`lang`, `country`, `administrative-area-level-1/2/3`) y se genera el BC con el CLI actual. `lang` y `administrative-area-level-*` se generan ya; `country` queda gateado a que el CLI soporte el codegen de tabla companion (ver dependencia externa). El seed de `CommonLang` **conserva los UUIDs de `core-langs.ts`** — `IamUser.langId` ya los referencia en producción.
- **Convención YAML para campos i18n de datos**: los YAMLs declaran solo los campos de negocio traducibles y la estrategia (`embedded` jsonb | `table` companion); el CLI deriva las columnas técnicas (nada de repetir `id`/`rowId`/FKs a mano como en el legacy). Naming de columnas controlado por el generador: `<campo>_i18n` + `<campo>_i18n_search_text` (evita el bug lodash `label_i_18_n` y las colisiones de un `search_text` global).
- **Contrato UX de gestión visual de traducciones** (basado en el patrón probado del legacy Aurora): columna "Traducciones" en los listados de módulos i18n con desplegable por idioma de `environment.lang.langs` (bandera del catálogo + Editar/Nuevo según exista la traducción, icono destacado si falta alguna), edición de traducción no principal con los campos no traducibles bloqueados y acción "Borrar traducción", idioma principal (`environment.lang.base`) con formulario completo y sin borrado de traducción, y borrado del ítem en cascada aplicativa (el delete handler borra las traducciones companion) sobre todas sus traducciones. La implementación de esta UI la emite el CLI (gateada como `country`); este change fija el contrato.
- **Briefings para repos externos**: `aurora-catalyst-cli` (codegen embedded + portar codegen tabla del legacy `aurora-cli` + contrato de la UI de traducciones en los componentes generados) y `aurora-json-schema` (propiedad de estrategia i18n; `isI18n` ya existe en `aurora-2.0.json`). Cada repo ejecuta su propio change; este repo produce el contrato.
- **Skill para IA + documentación para desarrollador** describiendo el mecanismo completo (catálogo, activación panel/datos, estrategias i18n, swap de adaptador).

Sin cambios **BREAKING**: los UUIDs del catálogo se preservan, `CoreLang` no cambia de forma, y el comportamiento por defecto (JSON) se mantiene para proyectos sin BC common.

## Capabilities

### New Capabilities

- `lang-provider-selection`: composition point `@config/lang/lang.providers.ts` que liga los puertos de idiomas a un adaptador concreto (JSON de `@aurora` o tabla de `@app/common`); swap explícito en código, espejo de `storage-account-provider-selection`.
- `common-bc-modules`: BC `common` generado (lang, administrative-area-level-1/2/3; country gateado al codegen tabla del CLI), YAMLs adaptados a la convención i18n nueva, seed de `CommonLang` con UUIDs preservados de `core-langs.ts`.
- `panel-lang-configuration`: `environment.lang` como única fuente build-time de los idiomas del panel (Transloco `base`/`fallback`/`langs`); switcher y selectores muestran la intersección entorno ∩ catálogo.
- `data-i18n-conventions`: convención de autoría YAML para campos traducibles (estrategia `embedded`/`table`, naming `<campo>_i18n` / `<campo>_i18n_search_text`, semántica de `search_text` por campo), materializada en los briefings a `aurora-catalyst-cli` y `aurora-json-schema`, la skill de IA y la documentación de desarrollador.
- `data-i18n-management-ui`: contrato UX de la gestión visual de traducciones en los módulos i18n generados (columna de traducciones, flujos Editar/Nuevo/Borrar traducción por idioma, bloqueo de campos no traducibles, idioma principal por `environment.lang.base`, cascada de borrado); se especifica ahora y se implementa vía el codegen del CLI (gateado como `country`).

### Modified Capabilities

- `iam-account-form`: el selector de idioma del usuario deja de listar `catálogo.isActive` a secas y pasa a listar `environment.lang.langs` resuelto contra el catálogo por `iso6392`, sin gate de `isActive` (la preferencia de panel del usuario solo puede ser un idioma que el panel realmente sirve).

## Business rules affected

Ninguna regla existente se contradice ni se modifica: las BR de `tools` (custom-field) quedan intactas — `tools-custom-field-i18n.service` ya valida locales de datos contra `isActive`, semántica que este change conserva; el BC `common` no tiene reglas.

### Nuevas

- BR-COMMON-LANG en `common/lang` — Los UUIDs del catálogo de idiomas son estables e inmutables: el seed de `CommonLang` conserva los identificadores de `core-langs.ts` porque `IamUser.langId` los referencia sin FK física.
- BR-COMMON-LANG en `common/lang` — Los idiomas de la instalación (panel y gestión de traducciones de datos) los gobierna `environment.lang` en build-time; `isActive` del catálogo queda como interruptor server-side de locales de datos (rol final pendiente de la open question del briefing).

## Harness rules applicable

- **HR-PORTS-001** — COMPLY: puerto en framework (`core-back`), adaptador JSON sin deps de app permanece en `@aurora`, adaptador tabla (app-coupled) en `@app/common`; el binding sale de `SharedModule` (`@aurora`) hacia `@config`, eliminando todo import `@aurora → @app`.
- **HR-BRIDGES-001** — COMPLY: no se crea dependencia cross-BC; el adaptador tabla implementa un puerto de framework (frontera `@aurora ↔ app`), no BC↔BC; no se toca `@bridges/`.
- **HR-CODEGEN-001** — COMPLY: el BC common se genera con `catalyst generate`; las customizaciones (adaptador, seed) se editan sobre los generados y `.origin` reconcilia.
- **HR-MODULES-001** — COMPLY: sin módulos sombra; el adaptador se registra vía el composition point y el módulo generado del BC.
- **HR-BARRELS-001** (informational) — COMPLY con excepción puntual documentada: si el providers de `@config/lang` cierra un ciclo con `SharedModule`, se importa deep al fichero hoja (gotcha metatype ya sufrido en `@config`).
- **HR-BARRELS-002** — COMPLY: no se toca `@bridges/`.
- **HR-FLOWS-001** — COMPLY: no hay flujos hand-written nuevos.
- **HR-ACL-001** — COMPLY: los adaptadores consumen los tipos canónicos (`@api/graphql` / dominio generado), sin double cast.
- **HR-MODES-001** (informational) — COMPLY: trabajo de framework declarado como tal; sin atajos YAGNI sobre generados.

## Impact

- **Backend**: `@config/lang/` (nuevo composition point), `@aurora/shared.module.ts` (deja de decidir el binding), `@aurora/modules/lang/` (adaptadores JSON se mantienen), `@app/common/` + `@api/common/` (BC generado + adaptador tabla + seed), `database/` (migración tablas common).
- **Frontend**: `environments/*.ts` (la config `lang` pasa de muerta a operativa), `app.config.ts` (Transloco lee environment), `@aurora/modules/lang/lang.service.ts` (expone la intersección), `site-header.ts` (switcher), `iam/account` (resolver + form del selector).
- **Schemas**: `blueprint/common/*.aurora.yaml` adaptados a la convención i18n nueva.
- **Docs/skills**: skill nueva del mecanismo de idiomas + documentación de desarrollador; actualización del registry de skills.
- **Dependencia externa (gating)**: el codegen embedded/tabla vive en `aurora-catalyst-cli` (+ `aurora-json-schema` para la propiedad de estrategia). Este change produce los briefings; la generación de `country` (estrategia tabla) y la futura regeneración de `custom-field-*` con campos i18n generados quedan bloqueadas hasta que ese change externo se archive. La regeneración de `custom-field-*` queda explícitamente FUERA de este change.
- **Datos existentes**: `IamUser.langId` sigue siendo válido (UUIDs preservados). Sin migración de datos.
