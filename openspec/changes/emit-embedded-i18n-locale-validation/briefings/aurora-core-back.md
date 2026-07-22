# Briefing: servicio de framework i18n embedded (`@aurorajs.dev/core-back`)

> Documento **contrato autosuficiente** hacia el repo `aurora-core-back`. Quien lo abra para
> arrancar el change counterpart NO tiene acceso a la conversación de origen (repo
> `aurora-catalyst-cli`, change `emit-embedded-i18n-locale-validation`). Toda la información
> necesaria para implementar está aquí o en las rutas literales que se citan. Patrón espejo
> del `briefings/aurora-catalyst-cli.md` que `centralize-langs` entregó hacia el CLI (D6).

## 1. Objetivo

El codegen embedded-i18n del CLI (`aurora-catalyst-cli`) va a emitir handlers de escritura que
inyectan y llaman a UN servicio de framework de `@aurorajs.dev/core-back` para (a) validar las
claves de locale de un mapa i18n contra el catálogo de idiomas activos y (b) recomputar las
columnas derivadas de búsqueda/locales. Ese servicio **no existe todavía** en core-back. Este
briefing especifica el símbolo que el CLI asumirá presente. **Orden de release: core-back
primero, CLI después** (los templates del CLI quedan gateados a la publicación de este símbolo).

## 2. Estado verificado en `@aurorajs.dev/core-back` (v3.0.0)

- `CoreGetLangsService` EXISTE: `src/domain/services/core-get-langs.service.ts` —
  `export abstract class CoreGetLangsService implements OnApplicationBootstrap { abstract get<T = any>(): Promise<T[]>; abstract init(): Promise<void>; abstract onApplicationBootstrap(): void; }`.
  Es un port abstracto (dos adapters swappables por proyecto: JSON en `@aurora`, tabla `CommonLang`
  en `@app/common`). Esta es la dependencia del servicio nuevo — **ya existe, no se crea**.
- Barrel de servicios de dominio: `src/domain/services/index.ts` (re-exporta `core-get-langs.service`,
  `core-get-fallback-lang.service`, `core-get-search-key-lang.service`).
- Los servicios de dominio son `@Injectable()` (ver `core-get-search-key-lang.service.ts` como
  patrón: `@Injectable()` con inyección por constructor).
- **NO existe** un tipo `Lang` con `isActive`/`iso6392` en core-back. El consumidor tipa `CoreLang`
  desde SU `@api/graphql` (generado). Un servicio de core-back NO puede importar el `@api/graphql`
  del consumidor — ver §5.

## 3. Servicio a crear

Nombre recomendado: **`CoreI18nEmbeddedService`** (alineado con el dominio `i18n-embedded` /
`isEmbeddedI18n` que el CLI ya usa). `@Injectable()`, ubicado en `src/domain/services/`,
exportado en el barrel `src/domain/services/index.ts` y alcanzable desde el punto de entrada
público del paquete (donde `CoreGetLangsService` ya es importable por los consumidores).

Es la **generalización fiel** del servicio de referencia hand-written que hoy vive en el
consumidor `aurora-catalyst`:
`backend/src/@app/tools/shared/services/tools-custom-field-i18n.service.ts`. Cópialo como
referencia de la LÓGICA (no del naming: usa `labelI18n`/`searchText` porque solo cubría un campo;
aquí es genérico por mapa).

### Firma

```ts
import { Injectable, BadRequestException } from '@nestjs/common';
import { CoreGetLangsService } from './core-get-langs.service';

/** Forma estructural mínima del lang que este servicio necesita (§5). */
interface CoreI18nLang {
  isActive: boolean;
  iso6392: string;
}

/** Mapa i18n embedded: { locale: valor }. */
type I18nMap = Record<string, string> | null | undefined;

@Injectable()
export class CoreI18nEmbeddedService {
  constructor(private readonly getLangsService: CoreGetLangsService) {}

  /**
   * Rechaza un mapa i18n cuyas claves de locale no sean TODAS idiomas activos del
   * catálogo. Un mapa null/undefined/vacío no tiene nada que validar (no-op, y en ese
   * caso el catálogo NO se consulta). `fieldName`, si se da, nombra el campo en el
   * mensaje de error — útil cuando un aggregate valida varios campos i18n y el mensaje
   * debe decir cuál falló.
   */
  async assertActiveLocales(map: I18nMap, fieldName?: string): Promise<void> {
    const locales = map ? Object.keys(map) : [];
    if (locales.length === 0) return;
    const langs = await this.getLangsService.get<CoreI18nLang>();
    const active = new Set(langs.filter((l) => l.isActive).map((l) => l.iso6392));
    const invalid = locales.filter((locale) => !active.has(locale));
    if (invalid.length > 0) {
      throw new BadRequestException(
        `${fieldName ?? 'i18n map'} contains locale(s) not in the active system-language list: ${invalid.join(', ')}`,
      );
    }
  }

  /** Concatenación de todos los valores del mapa — persistido como `<campo>_i18n_search_text`. */
  computeSearchText(map: I18nMap): string {
    if (!map) return '';
    return Object.values(map).join(' ').trim();
  }

  /** Claves de locale presentes en el mapa — insumo para la unión `translated_locales`. */
  computeTranslatedLocales(map: I18nMap): string[] {
    if (!map) return [];
    return Object.keys(map);
  }

  /**
   * Resuelve el valor para un locale pedido, con fallback al primer locale disponible
   * en vez de string vacío. Uso de lectura/display (el CLI NO lo cablea en los handlers
   * de escritura de este change; se incluye por fidelidad con la referencia).
   */
  resolveLabel(map: I18nMap, requestedLocale: string, translatedLocales?: string[] | null): string {
    if (!map) return '';
    if (map[requestedLocale]) return map[requestedLocale];
    const fallback = (translatedLocales ?? Object.keys(map)).find((l) => map[l]);
    return fallback ? map[fallback] : '';
  }
}
```

### Semántica por método (contrato observable)

| Método | Entrada | Salida / efecto | No-op / borde |
| --- | --- | --- | --- |
| `assertActiveLocales(map, fieldName?)` | mapa i18n + nombre de campo opcional | lanza `BadRequestException` si alguna clave ∉ activos (mensaje nombra `fieldName` si se da, si no `'i18n map'`) | `null`/`undefined`/`{}` → return sin lanzar y SIN consultar el catálogo |
| `computeSearchText(map)` | mapa i18n | `Object.values(map).join(' ').trim()` | `null`/`undefined` → `''` |
| `computeTranslatedLocales(map)` | mapa i18n | `Object.keys(map)` | `null`/`undefined` → `[]` |
| `resolveLabel(map, locale, translated?)` | mapa + locale pedido | valor del locale, o fallback al primero disponible | `null` → `''` |

## 4. Fuente de la validación: `isActive` del catálogo (decisión fija)

La lista de "locales válidos" es el conjunto de `iso6392` de las filas de `coreLangs` con
`isActive: true`, vía `CoreGetLangsService.get()`. Esto resuelve la open question 4 del briefing
origen: el rol residual de `isActive` es esta validación server-side de locales de datos.
**No** se compara contra variantes regionales (`ietf`) — solo `iso6392` (open question 2 fuera de
alcance). No cambiar la fuente ni retirar `isActive`.

## 5. Tipado del lang sin depender del consumidor

`CoreGetLangsService.get<T>()` es genérico. El servicio define una forma estructural mínima local
(`interface CoreI18nLang { isActive: boolean; iso6392: string }`) y llama `get<CoreI18nLang>()`.
NO importar `CoreLang` de `@api/graphql` (es tipo del consumidor, inaccesible desde core-back). Si
core-back ya tuviera o quisiera un tipo de lang canónico en `src/domain/types/`, puede reusarse en
su lugar — pero el mínimo estructural anterior es suficiente y desacoplado.

## 6. Registro y export

- `@Injectable()` en `src/domain/services/core-i18n-embedded.service.ts`.
- Añadir `export * from './core-i18n-embedded.service';` al barrel `src/domain/services/index.ts`.
- Verificar que el símbolo es importable por los consumidores por la misma ruta pública que hoy
  exporta `CoreGetLangsService` (los handlers emitidos harán `import { CoreI18nEmbeddedService } from '@aurorajs.dev/core-back'`).
- El adapter concreto de `CoreGetLangsService` ya está registrado por proyecto (composición en
  `@config/lang/lang.providers.ts` del consumidor); el servicio nuevo NO necesita provider propio
  más allá de estar disponible en el módulo donde ya vive `CoreGetLangsService`.

## 7. Cómo lo usará el CLI (para validar la firma)

Los handlers emitidos (create/create-many/update-by-id/update-many/upsert) inyectarán
`private readonly i18nService: CoreI18nEmbeddedService` y llamarán, antes de persistir:
`await this.i18nService.assertActiveLocales(payload.<campo>I18n, '<campo>I18n')` (create-many:
sobre la unión de los mapas de todos los elementos, una sola vez por campo — el segundo argumento
sigue nombrando el campo), y en el recálculo
`this.i18nService.computeSearchText(src.<campo>I18n)` / `computeTranslatedLocales(...)`. Las
guardas de no-destructividad (presencia en payload, override atómico del jsonb en update-by-id)
las orquesta el template del CLI, no el servicio.

## 8. Criterio de hecho (counterpart)

- `CoreI18nEmbeddedService` implementado, `@Injectable()`, exportado en el barrel y en el entrypoint
  público, importable como `@aurorajs.dev/core-back`.
- Tests unitarios de core-back para los cuatro métodos (incluyendo el no-op de mapa null y el
  rechazo de locale inactivo).
- Publicado un release de `@aurorajs.dev/core-back` que expone el símbolo, ANTES de liberar el
  change del CLI.
