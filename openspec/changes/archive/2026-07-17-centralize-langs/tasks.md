# Tasks: centralize-langs

## 1. Composition point de idiomas (backend, no-op funcional)

- [x] 1.1 Crear `backend/src/@config/lang/lang.providers.ts` (`langProviderBindings`) ligando `CoreGetLangsService`/`CoreGetFallbackLangService` a los adaptadores JSON actuales, espejo de `storage-account.providers.ts` (D1); incluir el comentario doctrinal del composition point y la receta de swap
- [x] 1.2 `SharedModule` hace spread de `langProviderBindings` y elimina sus `useClass` de idiomas; import deep al fichero hoja si asoma el ciclo con `@config` (gotcha metatype) — resuelto: folder barrel `@config/lang` + deep import a `@aurora/modules/lang`; build en verde
- [ ] 1.3 Verificar arrancando el backend (no solo build): boot sin errores de DI y `coreGetLangs` responde igual que antes — CONSOLIDADO tras grupo 4 (boot único cuando el binding pase al adaptador tabla, riesgo real de ciclo)

## 2. Panel gobernado por environment.lang (frontend)

- [x] 2.1 TEST primero (`pnpm --filter aurora-front test`): computed `panel` de `LangService` — `environment.lang.langs` resuelto contra el catálogo por `iso6392` sin gate de `isActive`, ORDEN = posición en el array (no `sort` del catálogo), excluye idioma del catálogo ausente del entorno, incluye idioma del entorno inactivo en catálogo, omite idioma del entorno sin entrada en catálogo — 4 tests en verde
- [x] 2.2 Implementar `panel` en `LangService` (único punto de intersección, D3)
- [x] 2.3 TEST primero: factoría pura que deriva la config de Transloco desde `environment.lang` (`defaultLang` y fallback de claves desde `fallback`, `availableLangs`=langs; `base` NO interviene) — `transloco-lang.factory.ts`, 4 tests en verde
- [x] 2.4 `app.config.ts` consume la factoría (desaparece el `'es'` hardcodeado); JSDoc de `Environment['lang']` en `environment.type.ts` con la semántica de los tres campos; `'pt'` huérfano eliminado de `environment.local.ts` (no existe `public/i18n/pt.json`)
- [x] 2.5 `site-header.ts`: el switcher consume `panel` en lugar de `active`
- [x] 2.6 `account.resolvers.ts`: `langOptions$()` consume `panel` (delta `iam-account-form`); form sigue persistiendo el UUID del catálogo — verificado
- [ ] 2.7 SEGUIMIENTO: `LangService.active` (filtro por `isActive`) quedó SIN consumidores en frontend tras 2.5/2.6; decidir retirada junto a la open question del rol de `isActive` (no borrar aún)

## 3. BC common: YAMLs, generación y seed

- [x] 3.1 `lang.aurora.yaml` ya alineado con `CoreLang` (verificado, no-op). `administrative-area-level-1/2/3` NO generados en este slice (fuera de camino crítico). `country` dejado SIN adaptar: `i18nStrategy` aún no existe en el schema publicado — es material de briefing
- [x] 3.2 `catalyst generate back module --name=common/lang` (sin `.origin`; GraphQL types +69 líneas aditivas); migración OFFLINE generada `database/migrations/drizzle/20260715151843_add-common-lang/` (NO aplicada, por decisión de BD del usuario)
- [x] 3.3 TEST primero: seed de `CommonLang` — UUIDs/metadatos exactos de `coreLangs` (importado como fuente única), idempotencia find-then-create (`upsert` excluido en el YAML) — 4 tests en verde
- [x] 3.4 Seed implementado en `@app/common/shared/services/common-lang.seeder.ts` (D4; `CoreLangDir→CommonLangDirEnum` vía Record, sin double cast; registrado en `common.module.ts`)
- [ ] 3.5 Boot completo + smoke de `commonGetLangs` — DIFERIDO al entorno del usuario (requiere aplicar migración + seed a BD; consolidado con 1.3 y 4.3)
- [ ] 3.6 SEGUIMIENTO briefing: el CLI generó handlers `update`/`delete` pese a estar en `excludedOperations` de `lang.aurora.yaml` (quirk); anotar para el briefing de aurora-catalyst-cli

## 4. Adaptador tabla y swap (último paso backend)

- [x] 4.1 TEST primero: `CommonGetLangsFromTableService` (mapping fila→`CoreLang`, cache key `common/langs`, error accionable con tabla vacía) y `CommonGetFallbackLangFromTableService` (resolución `APP_FALLBACK_LANG` por `iso6392`) — 5 tests en verde, TDD rojo→verde verificado
- [x] 4.2 Adaptadores en `@app/common/lang/infrastructure/` (D2; lectura vía repositorio Drizzle generado; mapeo `dir` vía Record explícito sin double cast; función de mapeo pura compartida; solo exportados en barrel, sin cablear)
- [ ] 4.3 Swap del binding en `@config/lang/lang.providers.ts` al adaptador tabla (dogfooding); verificar boot + `coreGetLangs` sirviendo desde tabla + switcher y form de Account intactos — DIFERIDO al entorno del usuario (requiere migración+seed aplicados a BD). NOTA judgment-day: al hacer el swap, garantizar que `CommonLangSeeder` corre ANTES del `onApplicationBootstrap` del adaptador tabla (si no, `init()` rechaza sobre tabla vacía — no fatal, se recupera al primer `get()` tras el seed, pero evítalo)

## 5. Briefings, skill y documentación

- [x] 5.1 Briefing `openspec/changes/centralize-langs/briefings/aurora-catalyst-cli.md`: codegen embedded (`<campo>_i18n` + `<campo>_i18n_search_text`, naming por generador, `translatedLocales` unión, recálculo vía servicio de framework) + porte del codegen tabla desde el legacy `aurora-cli` (derivación completa de la companion, cascada APLICATIVA en el delete handler por `<agregado>Id` sin constraint de BD) + contrato UX de gestión de traducciones (D7: columna de traducciones con desplegable por idioma de `environment.lang.langs` y bandera del catálogo por `iso6392`, bloqueo de campos no traducibles, idioma principal `environment.lang.base`, "Borrar traducción" solo en no principales) + open questions (ubicación del servicio de recálculo, variantes `ietf`, enforcement server-side del idioma base, rol residual de `isActive`) + `country.aurora.yaml` como ejemplo ejecutable
- [x] 5.2 Briefing `openspec/changes/centralize-langs/briefings/aurora-json-schema.md`: propiedad `i18nStrategy` (aggregate-level, `embedded|table`, default `embedded`) y semántica vigente de `isI18n` — ubicación exacta en aurora-2.0.json
- [x] 5.3 Skill `.claude/skills/catalyst-langs/SKILL.md` (mecanismo completo) + doc de desarrollador `docs/langs/README.md`
- [x] 5.4 REGISTRY.md actualizado con `catalyst-langs` (Aurora Domain, monorepo scope)

## 6. Gates de verificación (contexto fresco, NO el implementador)

- [x] 6.1 `/security-review` sobre el diff (contexto fresco) — LIMPIO: endpoints `common/lang` con `@Auth` (incl. escrituras), seeds de permisos con `roleIds:[]`, adaptadores vía DSL sin SQL crudo, seed sin input, frontend sin DOM inseguro. Sin hallazgos de alta confianza
- [x] 6.2 `judgment-day` (dual review ciego, 2×opus) → ambos APPROVED. Sin CRITICAL ni WARNING real; calidad de tests confirmada no-tautológica por ambos. Fixes de polish aplicados inline (no-lógica, sin re-judge): JSDoc de `active` marcado como no-panel (trampa detectada por ambos jueces) + ruta correcta del seeder en el mensaje de error de tabla vacía
- [ ] 6.3 Tras `/opsx:archive`: invocar `/business-rules:promote` para cristalizar las 2 BR nuevas declaradas en el proposal (`common/lang`)
