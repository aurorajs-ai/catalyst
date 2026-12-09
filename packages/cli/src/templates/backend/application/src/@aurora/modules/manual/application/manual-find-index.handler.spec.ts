import type { ManualActionRecord, ManualLanguage, ManualTourRecord } from '../domain/index.js';
import { ManualFindIndexHandler } from './manual-find-index.handler.js';

const TOUR = {
  id: 'accounts',
  title: 'Title accounts',
  screen: null,
  steps: [{ target: 'accounts.header', title: 'Header', text: 'The page header' }],
};

const ACTION: ManualActionRecord = {
  id: 'create-account',
  route: '/accounts',
  kind: 'create',
  tourId: 'accounts',
  label: 'Create an account',
  permission: 'iam.account.get',
  prefill: [{ field: 'priority', options: ['NORMAL', 'EXPRESS'] }],
  detailMode: 'view',
};

const entry = (
  id: string,
  permission: string | null,
  tour: ManualTourRecord | null = null,
  actions: ManualActionRecord[] = [],
) => ({
  id,
  title: `Title ${id}`,
  route: permission ? `/${id}` : null,
  permission,
  sectionIds: [],
  tour,
  actions,
});

describe('ManualFindIndexHandler', () => {
  const language: ManualLanguage = {
    index: [
      entry('welcome', null),
      entry('accounts', 'iam.account.get', TOUR, [ACTION]),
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

  it('returns the actions of a readable chapter without their permission', () => {
    const result = handler.main({ lang: 'es', permissions: ['iam.account.get'] });

    const { permission, prefill, ...exposed } = ACTION;
    expect(permission).toBe('iam.account.get');
    expect(prefill).toEqual([{ field: 'priority', options: ['NORMAL', 'EXPRESS'] }]);
    expect(result.find((chapter) => chapter.id === 'accounts')?.actions).toEqual([exposed]);
    expect(result.find((chapter) => chapter.id === 'welcome')?.actions).toEqual([]);
  });

  it('returns no action of a chapter the principal may not read', () => {
    const result = handler.main({ lang: 'es', permissions: [] });

    expect(result.flatMap((chapter) => chapter.actions)).toEqual([]);
  });

  it('exposes id, title, route, tour and actions only, never the permission', () => {
    const [first, second] = handler.main({
      lang: 'es',
      permissions: ['iam.account.get'],
    });

    expect(first).toEqual({
      id: 'welcome',
      title: 'Title welcome',
      route: null,
      tour: null,
      actions: [],
    });
    expect(second).toEqual({
      id: 'accounts',
      title: 'Title accounts',
      route: '/accounts',
      tour: TOUR,
      actions: [
        {
          id: 'create-account',
          route: '/accounts',
          kind: 'create',
          tourId: 'accounts',
          label: 'Create an account',
          detailMode: 'view',
        },
      ],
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
