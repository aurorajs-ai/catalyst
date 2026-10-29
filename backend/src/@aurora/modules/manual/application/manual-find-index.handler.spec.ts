import type { ManualLanguage } from '../domain/index.js';
import { ManualFindIndexHandler } from './manual-find-index.handler.js';

const entry = (id: string, permission: string | null) => ({
  id,
  title: `Title ${id}`,
  route: permission ? `/${id}` : null,
  permission,
  sectionIds: [],
});

describe('ManualFindIndexHandler', () => {
  const language: ManualLanguage = {
    index: [
      entry('welcome', null),
      entry('accounts', 'iam.account.get'),
      entry('roles', 'iam.role.get'),
      entry('about', null),
    ],
    sections: [],
  };
  const catalog = { get: vi.fn() };
  const handler = new ManualFindIndexHandler(catalog as never);

  beforeEach(() => {
    catalog.get.mockReset();
    catalog.get.mockReturnValue(language);
  });

  it('keeps general chapters and the chapters whose permission the principal holds, in order', () => {
    const result = handler.main({ lang: 'es', permissions: ['iam.role.get'] });

    expect(result.map((chapter) => chapter.id)).toEqual(['welcome', 'roles', 'about']);
  });

  it('drops every permission-gated chapter for a principal without permissions', () => {
    const result = handler.main({ lang: 'es', permissions: [] });

    expect(result.map((chapter) => chapter.id)).toEqual(['welcome', 'about']);
  });

  it('exposes id, title and route only, never the permission', () => {
    const [first, second] = handler.main({
      lang: 'es',
      permissions: ['iam.account.get'],
    });

    expect(first).toEqual({ id: 'welcome', title: 'Title welcome', route: null });
    expect(second).toEqual({ id: 'accounts', title: 'Title accounts', route: '/accounts' });
  });

  it('asks the catalog for the requested language', () => {
    handler.main({ lang: 'en', permissions: [] });

    expect(catalog.get).toHaveBeenCalledWith('en');
  });
});
