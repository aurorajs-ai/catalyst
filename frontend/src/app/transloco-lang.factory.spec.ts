/**
 * TDD spec for `buildTranslocoLangConfig` (centralize-langs, slice 2, task 2.3).
 *
 * Pure factory deriving the Transloco runtime lang config from
 * `environment.lang`: `defaultLang` and the key-fallback come from
 * `fallback`, `availableLangs` comes from `langs`. `base` (principal data
 * language, D3) MUST NOT intervene — it is not even read.
 *
 * See openspec/changes/centralize-langs/specs/panel-lang-configuration/spec.md
 * (Requirement: "Transloco configurado desde environment.lang").
 */
import { buildTranslocoLangConfig } from './transloco-lang.factory';

describe('buildTranslocoLangConfig', () => {
  it('derives defaultLang from environment.lang.fallback', () => {
    const config = buildTranslocoLangConfig({ base: 'en', fallback: 'es', langs: ['es', 'en'] });

    expect(config.defaultLang).toBe('es');
  });

  it('derives fallbackLang from environment.lang.fallback', () => {
    const config = buildTranslocoLangConfig({ base: 'en', fallback: 'es', langs: ['es', 'en'] });

    expect(config.fallbackLang).toBe('es');
  });

  it('derives availableLangs exactly from environment.lang.langs, preserving order', () => {
    const config = buildTranslocoLangConfig({ base: 'es', fallback: 'es', langs: ['en', 'es'] });

    expect(config.availableLangs).toEqual(['en', 'es']);
  });

  it('does NOT let base leak into defaultLang, fallbackLang, or availableLangs', () => {
    const config = buildTranslocoLangConfig({ base: 'fr', fallback: 'es', langs: ['es', 'en'] });

    expect(config.defaultLang).not.toBe('fr');
    expect(config.fallbackLang).not.toBe('fr');
    expect(config.availableLangs).not.toContain('fr');
  });
});
