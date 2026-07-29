## Why

El monorepo tiene un gate de **frescura** para las plantillas del CLI, no de **corrección**. El check
de deriva (`cli-template-drift-check.yml`, introducido en `consolidate-cli-into-monorepo`) verifica
que el espejo commiteado coincida con lo que el packager emite. No verifica que lo emitido **sirva**.

La diferencia dejó de ser teórica: hoy el espejo está perfectamente sincronizado —el gate pasa en
verde— y **el backend que emite no compila**. `app.module.ts` importa 6 módulos `@api/*` que la
plantilla no contiene y `bridges.module.ts` otros 5. Cualquier app creada con `catalyst new` desde
este espejo arranca rota. Lo encontró una revisión adversarial leyendo el fichero emitido; ninguna
comprobación automática lo señaló.

La causa es conocida y está documentada (decisión D9 de aquel change): `cleanAppModule()` y
`cleanBridgesModule()` en `scripts/packager/backend/application.mjs` enumeran nombres de bounded
context a mano, y no se actualizaron para los BCs añadidos desde 2026-07-14. Es la MISMA clase de
defecto ya corregida en el frontend, donde los clean-steps se apoyan en la señal `./apps/` de los
imports en vez de adivinar identificadores.

Y hay una asimetría que explica por qué el frontend se arregló y el backend no: el frontend tiene una
guarda de regresión (`FORBIDDEN_SUBSTRING = 'apps'`) que **aborta ruidosamente** cuando un clean-step
deja algo atrás. El backend no tiene equivalente, así que emite imports rotos en silencio.

## What Changes

- **Job de CI que ensambla un scaffold completo y lo CONSTRUYE.** No basta con instalar: el `tsc` del
  backend es lo único que habría gritado con esos imports. Debe cubrir el ensamblaje real
  (`catalyst new` + los paquetes `backend/application` y `frontend/application`), no solo el export
  del monorepo — verificado que son árboles de plantilla distintos, emitidos por scripts distintos
  del packager, y que probar solo el monorepo NO habría detectado este fallo.
- **Llevar los clean-steps del backend a señal estructural**, como ya están los del frontend: derivar
  qué eliminar de los imports reales en vez de enumerar nombres de BC.
- **Dar al backend una guarda de regresión equivalente a la del frontend**, para que un clean-step
  incompleto aborte el packager en vez de emitir en silencio.
- **BREAKING (flujo de publicación)**: retirar el aviso `⚠️ NO PUBLICAR TODAVÍA` de
  `scripts/release-cli.ts` una vez el scaffold construya de verdad. Ese aviso es el único guardarraíl
  actual contra publicar un CLI que genera proyectos rotos.

## Capabilities

### New Capabilities
- `scaffold-build-verification`: garantía, verificada en CI, de que el scaffold que el CLI distribuye
  se instala y **construye**; y guarda de regresión en el packager del backend equivalente a la que
  ya protege al frontend.

### Modified Capabilities
- `cli-workspace-package`: el requirement "A stale template mirror fails CI" cubre frescura. Se le
  añade el eslabón que falta — que el espejo, además de fresco, produzca un proyecto que construye.

## Business rules affected

None.

## Harness rules applicable

None. Las rutas afectadas (`scripts/packager/**`, `.github/workflows/**`, `packages/cli/**`) no
coinciden con ningún patrón `byPath` del catálogo, que apunta a `backend/src/**` y `frontend/src/**`.

## Impact

- **Código**: `scripts/packager/backend/application.mjs` (clean-steps + guarda),
  `.github/workflows/` (job nuevo), `scripts/release-cli.ts` (retirar el aviso al final).
- **CI**: el job es lento — instalación completa de un monorepo NestJS + Angular. No encaja en cada
  PR; debe dispararse por cambios en `packages/cli/src/templates/**` o de forma programada. Lo que
  no puede es depender de que alguien se acuerde: el packager estuvo roto dos semanas exactamente
  por eso.
- **Sin impacto en**: runtime de `backend/` ni `frontend/`; lógica de negocio de ningún BC.

## Open Questions

- ¿El criterio de "pasa" incluye ejecutar `catalyst generate` de un módulo y reconstruir? Ejercitaría
  el codegen, que es el otro camino por el que el scaffold se rompe, a cambio de más tiempo de CI.
