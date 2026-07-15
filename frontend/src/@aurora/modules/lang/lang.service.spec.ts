/**
 * TDD spec for `LangService.panel` (centralize-langs, slice 2, task 2.1).
 *
 * `panel` resolves `environment.lang.langs` against the fetched catalog
 * (`all`) by `iso6392` — the environment ACTIVATES the language (universe
 * of the installation), the catalog only DESCRIBES it (name, flag, UUID).
 * See openspec/changes/centralize-langs/design.md (D3) and
 * specs/panel-lang-configuration/spec.md for the four scenarios covered
 * below.
 *
 * Each test is written to FAIL if the resolution logic is absent, gates by
 * `isActive`, or orders by catalog `sort` instead of array position.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { vi } from 'vitest';
import type { CoreLang } from '../../../app/aurora.types';
import { SessionService } from '../session';

// vi.mock is hoisted so the factory must be self-contained.
// We export the mock object via a module-level variable that the factory
// closes over, then mutate `lang.langs` per-test (same pattern as
// no-local-auth.guard.spec.ts).
vi.mock('environments/environment', () => ({
  environment: {
    lang: { base: 'es', fallback: 'es', langs: ['es', 'en'] },
  },
}));

// Import AFTER the mock so LangService's closure uses the mocked object.
import { environment } from 'environments/environment';
import { LangService } from './lang.service';

function makeLang(overrides: Partial<CoreLang> & { iso6392: string }): CoreLang {
  const base = {
    __typename: 'CoreLang',
    id: `id-${overrides.iso6392}`,
    name: overrides.iso6392.toUpperCase(),
    image: `${overrides.iso6392}.svg`,
    iso6393: overrides.iso6392,
    ietf: overrides.iso6392,
    customCode: null,
    dir: 'LTR' as CoreLang['dir'],
    sort: 0,
    isActive: true,
    createdAt: null,
    updatedAt: null,
    deletedAt: null,
  };
  return { ...base, ...overrides } as CoreLang;
}

function setEnvLangs(langs: string[]): void {
  (environment as { lang: { langs: string[] } }).lang.langs = langs;
}

function makeService(catalog: CoreLang[]): LangService {
  TestBed.configureTestingModule({
    providers: [
      LangService,
      { provide: Apollo, useValue: { query: vi.fn() } },
      {
        provide: SessionService,
        useValue: {
          get: (key: string) => (key === 'langs' ? catalog : undefined),
          set: vi.fn(),
        },
      },
    ],
  });
  return TestBed.inject(LangService);
}

describe('LangService — panel', () => {
  afterEach(() => {
    setEnvLangs(['es', 'en']);
  });

  it('omits a catalog language absent from environment.lang.langs', () => {
    setEnvLangs(['es', 'en']);
    const catalog = [
      makeLang({ iso6392: 'es' }),
      makeLang({ iso6392: 'en' }),
      makeLang({ iso6392: 'fr', isActive: true }),
    ];

    const service = makeService(catalog);

    expect(service.panel().map((lang) => lang.iso6392)).not.toContain('fr');
  });

  it('includes an environment language that is inactive in the catalog, with its catalog metadata', () => {
    setEnvLangs(['es', 'de']);
    const catalog = [
      makeLang({ iso6392: 'es' }),
      makeLang({ iso6392: 'de', isActive: false, name: 'Deutsch', image: 'de.svg' }),
    ];

    const service = makeService(catalog);

    const de = service.panel().find((lang) => lang.iso6392 === 'de');
    expect(de).toBeDefined();
    expect(de?.name).toBe('Deutsch');
    expect(de?.image).toBe('de.svg');
  });

  it('omits an environment language with no entry in the catalog', () => {
    setEnvLangs(['es', 'ja']);
    const catalog = [makeLang({ iso6392: 'es' })];

    const service = makeService(catalog);

    expect(service.panel().map((lang) => lang.iso6392)).not.toContain('ja');
    expect(service.panel()).toHaveLength(1);
  });

  it('orders the panel by array position, not by catalog sort', () => {
    setEnvLangs(['en', 'es']);
    const catalog = [
      makeLang({ iso6392: 'es', sort: 1 }),
      makeLang({ iso6392: 'en', sort: 2 }),
    ];

    const service = makeService(catalog);

    expect(service.panel().map((lang) => lang.iso6392)).toEqual(['en', 'es']);
  });
});
