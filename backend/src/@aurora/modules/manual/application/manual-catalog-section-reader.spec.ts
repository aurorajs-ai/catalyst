import type { ManualLanguage } from '../domain/index.js';
import { ManualCatalogSectionReader } from './manual-catalog-section-reader.js';

const action = (id: string, permission: string | null) => ({
  id,
  route: `/${id}`,
  kind: 'open' as const,
  label: `Label ${id}`,
  permission,
});

const section = (
  id: string,
  permission: string | null,
  actions = [] as ReturnType<typeof action>[],
) => ({
  id,
  chapterId: `chapter.${id}`,
  route: permission ? `/${id}` : null,
  permission,
  title: `Title ${id}`,
  html: `<p>${id}</p>`,
  text: `text ${id}`,
  actions,
});

const language: ManualLanguage = {
  index: [],
  sections: [
    section('welcome', null),
    section('accounts', 'iam.account.get', [
      action('open-accounts', 'iam.account.get'),
      action('open-roles', 'iam.role.get'),
      action('open-help', null),
    ]),
    section('roles', 'iam.role.get'),
  ],
};

describe('ManualCatalogSectionReader', () => {
  const catalog = { get: vi.fn() };
  const reader = new ManualCatalogSectionReader(catalog as never);

  beforeEach(() => {
    catalog.get.mockReset().mockReturnValue(language);
  });

  it('reads the requested sections of the language, without the html and the route', async () => {
    const sections = await reader.read({
      lang: 'es',
      sectionIds: ['welcome'],
      permissions: [],
    });

    expect(catalog.get).toHaveBeenCalledWith('es');
    expect(sections).toEqual([
      {
        id: 'welcome',
        chapterId: 'chapter.welcome',
        title: 'Title welcome',
        text: 'text welcome',
        actions: [],
      },
    ]);
  });

  it('returns with each section the actions of its chapter whose permission the principal holds', async () => {
    const [accounts] = await reader.read({
      lang: 'es',
      sectionIds: ['accounts'],
      permissions: ['iam.account.get'],
    });

    expect(accounts.actions.map(({ id }) => id)).toEqual(['open-accounts', 'open-help']);
    expect(accounts.actions[0]).toEqual({
      id: 'open-accounts',
      route: '/open-accounts',
      kind: 'open',
      label: 'Label open-accounts',
    });
  });

  it('returns the actions of every permission the principal holds, in declaration order', async () => {
    const [accounts] = await reader.read({
      lang: 'es',
      sectionIds: ['accounts'],
      permissions: ['iam.account.get', 'iam.role.get'],
    });

    expect(accounts.actions.map(({ id }) => id)).toEqual([
      'open-accounts',
      'open-roles',
      'open-help',
    ]);
  });

  it('drops the sections whose permission the principal does not hold', async () => {
    const sections = await reader.read({
      lang: 'es',
      sectionIds: ['welcome', 'accounts', 'roles'],
      permissions: ['iam.role.get'],
    });

    expect(sections.map(({ id }) => id)).toEqual(['welcome', 'roles']);
  });

  it('keeps general sections (no permission) for a principal without permissions', async () => {
    const sections = await reader.read({
      lang: 'es',
      sectionIds: ['welcome', 'accounts'],
      permissions: [],
    });

    expect(sections.map(({ id }) => id)).toEqual(['welcome']);
  });

  it('drops unknown ids and returns the sections in the order requested, once each', async () => {
    const sections = await reader.read({
      lang: 'es',
      sectionIds: ['roles', 'missing', 'welcome', 'roles'],
      permissions: ['iam.role.get'],
    });

    expect(sections.map(({ id }) => id)).toEqual(['roles', 'welcome']);
  });

  it('returns nothing for a language without a manual', async () => {
    catalog.get.mockReturnValue({ index: [], sections: [] });

    await expect(
      reader.read({ lang: 'fr', sectionIds: ['welcome'], permissions: [] }),
    ).resolves.toEqual([]);
  });
});
