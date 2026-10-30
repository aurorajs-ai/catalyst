import type { ManualLanguage } from '../domain/index.js';
import { ManualCatalogSectionReader } from './manual-catalog-section-reader.js';

const section = (id: string, permission: string | null) => ({
  id,
  chapterId: `chapter.${id}`,
  route: permission ? `/${id}` : null,
  permission,
  title: `Title ${id}`,
  html: `<p>${id}</p>`,
  text: `text ${id}`,
});

const language: ManualLanguage = {
  index: [],
  sections: [
    section('welcome', null),
    section('accounts', 'iam.account.get'),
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
      { id: 'welcome', chapterId: 'chapter.welcome', title: 'Title welcome', text: 'text welcome' },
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
