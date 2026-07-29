# Archive memo — canonicalize-validation-message-pipe (CLI)

Fase 1 del rename del pipe de validación. Archivado el 2026-06-15.

## Efecto en regeneración (repo solución)

Tras adoptar este CLI (`pnpm build`) y regenerar cualquier módulo con formulario,
el import del pipe se reescribe como propuesta `.origin`:
`SignalValidationMessagePipe` → `ValidationMessagePipe`. Resolución esperada:
`catalyst origin accept` por fichero. **Ningún selector cambia**
(`field-errors.eta` sigue emitiendo `| signalValidationMessage`), así que el
markup del formulario es idéntico: el diff es puramente de nombre de símbolo.

## Coordinación cross-repo (lote atómico)

Se aplicó JUNTO con el change hermano del mismo nombre en `aurora-catalyst`
(frontend: `@aurora/pipes` + 15 formularios). NO regenerar el repo solución a
menos que AMBOS estén en su sitio: el codegen emite `ValidationMessagePipe` y el
barrel `@aurora` del frontend debe exportar ese símbolo, o la regeneración rompe
el build.

## Fase 2 (pendiente — gated por el fin de la migración SignalForms)

- Swap de selector: el pipe canónico toma `validationMessage` (hoy conserva
  `signalValidationMessage`); actualizar `field-errors.eta` y los templates.
- Borrado del pipe legacy (`ValidationMessageLegacyPipe` / `-legacy`) una vez
  ningún formulario consuma Reactive Forms y el selector `validationMessage`
  quede libre. El motor compartido ya vive en el canónico, así que será un
  borrado limpio.

## Nota operativa

La CLI de `openspec` no estaba instalada en el entorno; este change se creó y
archivó a mano espejando la estructura de los changes existentes. El delta de
`frontend-module-generator` ya se aplicó al spec vivo durante la fase de apply.
