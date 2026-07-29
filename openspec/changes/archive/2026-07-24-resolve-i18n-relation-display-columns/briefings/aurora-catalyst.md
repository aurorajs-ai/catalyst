# Briefing — helper de runtime `resolveI18nValue` (consumidor `aurora-catalyst`)

Este change del CLI emite LLAMADAS a un helper de runtime que NO vive en este repo. El helper es hand-authored en el frontend del consumidor `aurora-catalyst`, igual que `useAggregateShell` (`@aurora/composables/presets/use-aggregate-shell.ts` — NO en `@aurora/lib/`, ver nota de ubicación abajo) y `ToOptionsPipe` (`@aurora/pipes/to-options.pipe.ts`) — el CLI nunca lo genera, solo consume su símbolo. Sin este fichero, los `columns.ts` regenerados que resuelven display embedded-i18n NO compilan (símbolo inexistente).

## Qué crear

Fichero: `aurora-catalyst/frontend/src/@aurora/lib/resolve-i18n-value.ts`.

Re-export: añadirlo al barrel de `@aurora` (`@aurora/lib/index.ts` vía `export * from './resolve-i18n-value'`) para que `import { resolveI18nValue } from '@aurora'` resuelva (el columns template lo importa por ese path, el mismo que ya usa para `DataTableColumnDef`/`BooleanCell`/`EnumCell`).

**Nota de ubicación:** `useAggregateShell` vive en `@aurora/composables/presets/`, NO en `@aurora/lib/` — la analogía "hand-authored, no emitido por el CLI" se mantiene, pero el vecino de fichero real es distinto. El path CONTRACTUAL de `resolveI18nValue` (`@aurora/lib/resolve-i18n-value.ts`) no cambia por esto.

## Firma y contrato

```ts
import { environment } from 'environments/environment';

/**
 * Resuelve el valor a mostrar de un mapa embedded-i18n (`<campo>I18n`) por locale.
 * Cadena de fallback: idioma activo -> idioma base del panel -> primer locale
 * traducido de la fila (translatedLocales[0]) -> cadena vacía.
 *
 * @param map               el mapa per-locale de la fila (p. ej. row.labelI18n / row.<rel>?.labelI18n)
 * @param activeLang        el idioma activo, resuelto por el caller como
 *                          `translator?.getActiveLang()`. Puede ser `undefined`
 *                          cuando no hay translator disponible: en ese caso se
 *                          salta directo al fallback de `environment.lang.base`
 *                          (el helper ya lo aplica internamente).
 * @param translatedLocales los locales presentes en la fila destino (row.translatedLocales
 *                          o row.<rel>?.translatedLocales)
 */
export function resolveI18nValue(
  map: Record<string, string> | null | undefined,
  activeLang: string | undefined,
  translatedLocales?: string[] | null,
): string {
  const m = map ?? {};
  const fallbackLocale = translatedLocales?.[0];
  return (
    (activeLang ? m[activeLang] : undefined) ??
    m[environment.lang.base] ??
    (fallbackLocale ? m[fallbackLocale] : undefined) ??
    ''
  );
}
```

Notas de contrato (deben cumplirse exactamente, porque el CLI emite las llamadas asumiéndolas):

- El idioma activo se pasa como ARGUMENTO (el helper NO inyecta `TranslocoService`; se mantiene puro y testeable). El caller SIEMPRE pasa `translator?.getActiveLang()` — SIN fallback a `environment.lang.base` en el call site: ese fallback vive DENTRO del helper (revisión de código, 2026-07-24 — el doble fallback en cada llamada era redundante).
- `activeLang` es `string | undefined` (no `string`): un `translator` ausente hace que `getActiveLang()` no se llame en absoluto (`translator?.getActiveLang()` es `undefined` en ese caso), y el helper salta directo al segundo eslabón.
- El helper importa `environment` de su propio proyecto para el segundo eslabón (idioma base del panel). Es legítimo: vive en `@aurora` del consumidor.
- Un mapa `null`/`undefined` o sin la clave buscada cae al siguiente eslabón; si todos fallan devuelve `''` (nunca `undefined`).

## Forma de las llamadas que emite el CLI

- Columna propia: `resolveI18nValue(row.labelI18n as Record<string, string> | undefined, translator?.getActiveLang(), row.translatedLocales)`
- Columna de relación FK/HasOne: `resolveI18nValue(row.section?.labelI18n as Record<string, string> | undefined, translator?.getActiveLang(), row.section?.translatedLocales)`
- Columna m2m (por fila relacionada): `(row.sections ?? []).map((section) => resolveI18nValue(section?.labelI18n as Record<string, string> | undefined, translator?.getActiveLang(), section?.translatedLocales)).filter(Boolean).join(', ')`

## Orden de trabajo

1. Crear el helper + re-export en el consumidor (este briefing).
2. Regenerar en el consumidor un módulo con FK/m2m a un target embedded-i18n (`catalyst generate front module --name=<bc>/<mod> --force`).
3. Aceptar los `.origin` de `columns.ts` (migran los closures `resolve<Field>` propios y las columnas de relación al helper).
4. Verificar compilación (`pnpm --filter aurora-front build`). Recordatorio operativo: el catalyst linkado corre desde `dist/` — `pnpm build` del CLI antes de regenerar en el consumidor.
