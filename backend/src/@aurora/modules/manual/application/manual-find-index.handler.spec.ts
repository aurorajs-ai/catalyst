import type { ManualLanguage, ManualTourRecord } from '../domain/index.js';
import { ManualFindIndexHandler } from './manual-find-index.handler.js';

const TOUR = {
  id: 'accounts',
  title: 'Title accounts',
  screen: null,
  steps: [{ target: 'accounts.header', title: 'Header', text: 'The page header' }],
};

const entry = (id: string, permission: string | null, tour: ManualTourRecord | null = null) => ({
  id,
  title: `Title ${id}`,
  route: permission ? `/${id}` : null,
  permission,
  sectionIds: [],
  tour,
});

describe('ManualFindIndexHandler', () => {
  const language: ManualLanguage = {
    index: [
      entry('welcome', null),
      entry('accounts', 'iam.account.get', TOUR),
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

  it('exposes id, title, route and tour only, never the permission', () => {
    const [first, second] = handler.main({
      lang: 'es',
      permissions: ['iam.account.get'],
    });

    expect(first).toEqual({ id: 'welcome', title: 'Title welcome', route: null, tour: null });
    expect(second).toEqual({
      id: 'accounts',
      title: 'Title accounts',
      route: '/accounts',
      tour: TOUR,
    });
  });

  it('returns the general tour of a general chapter with its kind and chapter title', () => {
    const generalTour: ManualTourRecord = {
      id: 'general.list',
      title: 'Lists',
      screen: 'list',
      steps: [{ target: 'table', title: 'Table', text: 'The rows' }],
    };
    catalog.get.mockReturnValue({
      index: [entry('general.02-lists', null, generalTour)],
      sections: [],
    });

    const [chapter] = handler.main({ lang: 'es', permissions: [] });

    expect(chapter.tour).toEqual(generalTour);
  });

  it('asks the catalog for the requested language', () => {
    handler.main({ lang: 'en', permissions: [] });

    expect(catalog.get).toHaveBeenCalledWith('en');
  });
});
