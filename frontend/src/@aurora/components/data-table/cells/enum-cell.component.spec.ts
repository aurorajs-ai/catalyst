import '@angular/compiler';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoService, TranslocoTestingModule } from '@jsverse/transloco';
import { deriveLanguageLoadedSignal, resolveEnumLabel } from './enum-cell.component';

describe('resolveEnumLabel', () => {
  const prefix = 'production-planning.equipment.Type';

  it('returns the translated label when the key resolves to a real translation', () => {
    const translator = {
      translate: (key: string) => (key === `${prefix}.MOBILE` ? 'Móvil' : key),
    };

    expect(resolveEnumLabel(translator, prefix, 'MOBILE')).toBe('Móvil');
  });

  it('falls back to the raw value when the key is missing (translate echoes the key back)', () => {
    const translator = { translate: (key: string) => key };

    expect(resolveEnumLabel(translator, prefix, 'UNKNOWN_ENUM')).toBe('UNKNOWN_ENUM');
  });

  it('falls back to the raw value when no translator is available', () => {
    expect(resolveEnumLabel(null, prefix, 'MOBILE')).toBe('MOBILE');
  });

  it('returns an empty string when value is null', () => {
    const translator = { translate: (key: string) => key };

    expect(resolveEnumLabel(translator, prefix, null)).toBe('');
  });

  it('returns an empty string when value is undefined', () => {
    const translator = { translate: (key: string) => key };

    expect(resolveEnumLabel(translator, prefix, undefined)).toBe('');
  });

  it('returns an empty string when value is an empty string', () => {
    const translator = { translate: (key: string) => key };

    expect(resolveEnumLabel(translator, prefix, '')).toBe('');
  });
});

// ── deriveLanguageLoadedSignal — reactivity to a runtime language switch ─────────────────
//
// Regression coverage for the "label goes stale on runtime language switch" defect:
// EnumCell is an OnPush flex-render cell, so it only re-renders when the TanStack cell
// context changes — NOT when Transloco's active language changes. `deriveLanguageLoadedSignal`
// is the reactive trigger that makes `EnumCell.label` recompute anyway.
//
// This test proves the signal itself reacts to a language switch, without needing a full
// flex-render harness (`injectFlexRenderContext`'s token is exported type-only from
// `@tanstack/angular-table`, so it cannot be provided from outside the library — see report).
describe('deriveLanguageLoadedSignal', () => {
  const prefixKey = 'production-planning.equipment.Type';
  const scope = 'production-planning';

  function setup() {
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          // Keyed `'<scope>/<lang>'` — Transloco's own scope-loading convention (mirrors how
          // `TranslocoHttpLoader` resolves `public/i18n/production-planning/{lang}.json`). The
          // raw nested shape is what `TestingLoader` hands back; Transloco flattens it onto
          // `translations.get(lang)` as dot-path keys (`'production-planning.equipment.Type.MOBILE'`)
          // once `selectTranslation(scope)` triggers the load — which is why plain `.translate()`
          // with the full dotted key resolves afterwards.
          langs: {
            [`${scope}/en`]: { equipment: { Type: { MOBILE: 'Mobile' } } },
            [`${scope}/es`]: { equipment: { Type: { MOBILE: 'Móvil' } } },
          },
          translocoConfig: {
            defaultLang: 'en',
            availableLangs: ['en', 'es'],
            // Matches `app.config.ts`'s real `provideTransloco` config: without this, Transloco
            // auto-camelCases dashed scope names ('production-planning' -> 'productionPlanning'),
            // silently breaking every dotted lookup for a dashed bounded-context (known project
            // gotcha — see the `catalyst-langs` skill / kebab-scope memory).
            scopes: { keepCasing: true },
          },
          preloadLangs: false,
        }),
      ],
    });
    return TestBed.inject(TranslocoService);
  }

  it('re-emits after a language switch, and the label recomputes to the new language', () => {
    const transloco = setup();
    const prefix = signal(prefixKey);

    const languageLoaded = TestBed.runInInjectionContext(() =>
      deriveLanguageLoadedSignal(transloco, prefix),
    );
    // Flushes the `effect` inside `toObservable(prefix)` so it subscribes for the first time —
    // required once, synchronously, before any emission (initial or subsequent) is observable.
    TestBed.flushEffects();

    // Baseline: 'en' is active — establishes the value BEFORE the switch so the assertion
    // below can prove it actually changed (not just that it has "a" value).
    const beforeSwitch = languageLoaded();
    expect(resolveEnumLabel(transloco, prefixKey, 'MOBILE')).toBe('Mobile');

    transloco.setActiveLang('es');

    // If the signal never re-emitted, `afterSwitch` would be reference-equal to `beforeSwitch`
    // (toSignal caches the last value until the source pushes a new one) — this line FAILS if
    // the reactive wiring (toObservable→switchMap→selectTranslation) is broken or removed.
    const afterSwitch = languageLoaded();
    expect(afterSwitch).not.toBe(beforeSwitch);

    // And the mechanism this signal exists to drive — the label — now resolves in Spanish,
    // proving the recomputation isn't just "some new object" but the correct new language.
    expect(resolveEnumLabel(transloco, prefixKey, 'MOBILE')).toBe('Móvil');
  });

  it('derives the scope from the first dot-segment of prefix', () => {
    const transloco = setup();
    const prefix = signal(prefixKey);
    const selectTranslationSpy = vi.spyOn(transloco, 'selectTranslation');

    TestBed.runInInjectionContext(() => deriveLanguageLoadedSignal(transloco, prefix));
    TestBed.flushEffects();

    expect(selectTranslationSpy).toHaveBeenCalledWith(scope);
  });
});
