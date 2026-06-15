# Archive memo — canonicalize-validation-message-pipe (frontend)

Fase 1 del rename del pipe de validación. Archivado el 2026-06-15.

## Qué cambió

`@aurora/pipes/`: el pipe Signal Forms pasa a canónico
(`validation-message.pipe.ts`, clase `ValidationMessagePipe`) y aloja el motor
compartido (`VALIDATION_MESSAGE_RULES`, `DEFAULT_VALIDATION_RULES`,
`provideValidationMessages`, tipos). El clásico pasa a
`validation-message-legacy.pipe.ts` (clase `ValidationMessageLegacyPipe`) e
importa el motor del canónico. 15 formularios actualizados (6 → canónico,
9 → legacy). **Selectores sin cambios** (`signalValidationMessage` /
`validationMessage`).

## Coordinación cross-repo

Lote atómico con el change hermano del mismo nombre en `aurora-catalyst-cli`
(scaffold + codegen). No regenerar hasta que ambos estén aplicados.

## Nota de incidente (apply)

El writer de apply se cortó tras renombrar los pipes, antes de los 15
formularios y de arreglar los imports de los 2 specs. Se recuperó a mano (rename
de imports en los forms + import de clase que faltaba en los specs). Verificado
en verde: `ng build` AOT (strictTemplates) exit 0 sin errores, y 27 tests de los
pipes en verde (Vitest, no karma).

## Fase 2 (pendiente — gated por el fin de la migración SignalForms)

Swap del selector del canónico a `validationMessage` y borrado del pipe legacy,
cuando ningún formulario consuma ya Reactive Forms.
