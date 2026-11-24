---
bounded_contexts:
  - common
aggregates:
  - common/lang
last_updated: 2026-07-17
keywords:
  - catálogo de idiomas
  - lang catalog
  - CommonLang
  - environment.lang
paths:
  - backend/src/@app/common/lang/**
  - backend/src/@config/lang/**
  - frontend/src/@aurora/modules/lang/**
  - frontend/src/environments/**
---

# Reglas de Lang (common)

---

---

## BR-COMMON-LANG-001 — Los UUIDs del catálogo de idiomas son estables e inmutables

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                                |
| Severidad | `blocking`                                                              |
| Origen    | `openspec/changes/archive/2026-07-17-centralize-langs/proposal.md`      |

### Enunciado

El seed de `CommonLang` SHALL conservar exactamente los `id` (UUID) y metadatos de `coreLangs`
(`core-langs.ts`) para cada idioma, sin regenerarlos ni tocarlos en reinicios sucesivos. Estos
UUIDs son la identidad estable del catálogo porque `IamUser.langId` ya los referencia en
producción **sin FK física** (columna `type: id` simple, no una relación con constraint de BD):
si el seed regenerara ids en cada boot, cualquier `langId` persistido quedaría huérfano de forma
silenciosa (sin error de integridad referencial que lo detecte).

### Casos exhaustivos

| # | Estado de la tabla `common_lang` | Acción del seeder | Resultado |
| - | --------------------------------- | ------------------ | --------- |
| 1 | Tabla vacía (primer boot) | Crea las 5 filas con el `id`/metadata exactos de `coreLangs` | Filas creadas, ids = `core-langs.ts` |
| 2 | Fila ya existe para un idioma | No la toca (ni recrea ni actualiza) | Fila original preservada, incluido su `id` |
| 3 | Solo algunas filas existen (estado parcial) | Crea únicamente las filas faltantes | Idiomas ya sembrados quedan intactos, solo se completan los ausentes |
| 4 | Error inesperado al verificar/crear una fila | Se registra el error y se continúa con el resto; el boot NO se aborta | La fila puede sembrarse en el siguiente boot; no hay caída del arranque |

### Implementa

- `backend/src/@app/common/shared/services/common-lang.seeder.ts:40-71` — `CommonLangSeeder.onApplicationBootstrap`/`seedOne`: find-then-create idempotente por `id`, nunca sobrescribe una fila existente (línea 50).
- `backend/src/@aurora/modules/lang/core-langs.ts` — fuente única de los UUIDs y metadatos (`coreLangs`), importada por el seeder en lugar de redeclarar valores.
- `blueprint/iam/user.module.yaml:59` — `langId` declarado como `type: id` (referencia sin FK física a `common/lang`).

### Tests

- `backend/src/@app/common/shared/services/common-lang.seeder.spec.ts:27` — `'creates all 5 coreLangs rows with the exact ids and metadata from core-langs.ts when the table is empty'`.
- `backend/src/@app/common/shared/services/common-lang.seeder.spec.ts:51` — `'is idempotent: a second run does not create rows that already exist (no duplicates, no new ids)'`.

---

## BR-COMMON-LANG-002 — `environment.lang` gobierna los idiomas de la instalación en build-time

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                                |
| Severidad | `informational`                                                        |
| Origen    | `openspec/changes/archive/2026-07-17-centralize-langs/proposal.md`      |

### Enunciado

Los idiomas que sirve una instalación de Aurora Catalyst (switcher del panel y banderas de
gestión de traducciones de datos) SHALL derivarse de `environment.lang` en build-time, no del
flag `isActive` del catálogo de idiomas. `environment.lang.langs` es el universo de idiomas
activados por el proyecto; `environment.lang.fallback` es el idioma por defecto del frontend
(arranque, claves faltantes, pre-auth); `environment.lang.base` es el idioma principal de DATOS
(no interviene en el panel). El flag `isActive` del catálogo queda como interruptor server-side
de locales de datos, cuyo rol final es una open question documentada en el briefing
`openspec/changes/archive/2026-07-17-centralize-langs/briefings/aurora-catalyst-cli.md`.

### Casos exhaustivos

| # | Fuente consultada | `isActive` del catálogo | Resultado en el panel |
| - | ------------------ | ------------------------ | ----------------------- |
| 1 | `environment.lang.langs` contiene el idioma | `true` | Aparece en el switcher y en el selector de idioma de Account |
| 2 | `environment.lang.langs` contiene el idioma | `false` | Aparece igualmente (el gate de panel es el environment, no `isActive`) |
| 3 | `environment.lang.langs` NO contiene el idioma | `true` o `false` | No aparece en el panel (el catálogo aporta metadatos, no activación) |
| 4 | Idioma en `environment.lang.langs` sin fila correspondiente en el catálogo | — | Se omite (no hay metadatos con qué pintarlo) |

### Implementa

- `frontend/src/environments/environment.type.ts:44-77` — JSDoc contractual de `Environment['lang']` (`base`/`fallback`/`langs`).
- `frontend/src/@aurora/modules/lang/lang.service.ts:67` — `LangService.panel`: único punto de intersección entre `environment.lang.langs` y el catálogo, por `iso6392`, sin gate de `isActive`.
- `frontend/src/app/transloco-lang.factory.ts` — `buildTranslocoLangConfig`: deriva la config de Transloco (`defaultLang`/`fallbackLang`/`availableLangs`) de `fallback`/`langs`; `base` nunca interviene.
- `frontend/src/app/app.config.ts:20` — consume la factoría en vez de un `defaultLang` hardcodeado.
- `frontend/src/app/domains/admin/layout/site-header.ts:230` — el switcher del toolbar consume `LangService.panel`.

### Tests

- `frontend/src/@aurora/modules/lang/lang.service.spec.ts` — suite `'LangService — panel'` (líneas 75-127): excluye idiomas fuera del environment, incluye idiomas inactivos en catálogo, omite idiomas del environment sin entrada en catálogo, ordena por posición del array (no por `sort` del catálogo).
- `frontend/src/app/transloco-lang.factory.spec.ts` — verifica que `base` no interviene y que `fallback`/`langs` alimentan `defaultLang`/`availableLangs`.

