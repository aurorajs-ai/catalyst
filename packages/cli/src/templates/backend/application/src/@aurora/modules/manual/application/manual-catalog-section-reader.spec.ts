import type { ManualLanguage, ManualLink } from '../domain/index.js';
import { ManualCatalogSectionReader } from './manual-catalog-section-reader.js';

const action = (
  id: string,
  permission: string | null,
  prefill: { field: string; options: string[] }[] = [],
  kind: 'open' | 'create' = 'open',
  detailMode?: 'view' | 'dialog',
) => ({
  id,
  route: `/${id}`,
  kind,
  label: `Label ${id}`,
  permission,
  prefill,
  ...(detailMode ? { detailMode } : {}),
});

const section = (
  id: string,
  permission: string | null,
  actions = [] as ReturnType<typeof action>[],
  links = [] as ManualLink[],
) => ({
  id,
  chapterId: `chapter.${id}`,
  route: permission ? `/${id}` : null,
  permission,
  navPath: permission ? ['Platform', `Nav ${id}`] : [],
  title: `Title ${id}`,
  html: `<p>${id}</p>`,
  text: `text ${id}`,
  actions,
  links,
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
    section('orders', 'sales.order.get', [
      action(
        'create-order',
        'sales.order.get',
        [
          { field: 'priority', options: ['NORMAL', 'EXPRESS'] },
          { field: 'isUrgent', options: ['true', 'false'] },
        ],
        'create',
        'dialog',
      ),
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

  it('names every permission the sections and the actions of a language declare, once each', () => {
    expect(reader.permissions('es')).toEqual([
      'iam.account.get',
      'iam.role.get',
      'sales.order.get',
    ]);
    expect(catalog.get).toHaveBeenCalledWith('es');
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
        screen: null,
        route: null,
        navPath: [],
        linkedFrom: null,
        actions: [],
      },
    ]);
  });

  it('carries the navigation path compiled for the section', async () => {
    const [accounts] = await reader.read({
      lang: 'es',
      sectionIds: ['accounts'],
      permissions: ['iam.account.get'],
    });

    expect(accounts.navPath).toEqual(['Platform', 'Nav accounts']);
  });

  it('keeps the prefill fields with their options on a readable action and still hides the permission', async () => {
    const [orders] = await reader.read({
      lang: 'es',
      sectionIds: ['orders'],
      permissions: ['sales.order.get'],
    });

    expect(orders.actions).toEqual([
      {
        id: 'create-order',
        route: '/create-order',
        kind: 'create',
        label: 'Label create-order',
        detailMode: 'dialog',
        prefill: [
          { field: 'priority', options: ['NORMAL', 'EXPRESS'] },
          { field: 'isUrgent', options: ['true', 'false'] },
        ],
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
      prefill: [],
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

  describe('one-hop expansion of links', () => {
    const chapter = (
      id: string,
      title: string,
      route: string | null,
      permission: string | null,
    ) => ({
      id,
      title,
      route,
      permission,
      sectionIds: [] as string[],
      tour: null,
      actions: [],
    });
    const part = (
      chapterId: string,
      slug: string,
      route: string | null,
      permission: string | null,
      links: ManualLink[] = [],
    ) => ({
      ...section(`${chapterId}.${slug}`, permission, [], links),
      chapterId,
      route,
    });

    const draft: ManualLanguage = {
      index: [
        chapter('general.forms', 'Forms', null, null),
        chapter('app.keys', 'Keys', '/keys', 'app.key.get'),
        chapter('app.roles', 'Roles', '/roles', 'app.role.get'),
        chapter('app.bare', 'Bare', '/bare', null),
      ],
      sections: [
        part('app.keys', 'intro', '/keys', 'app.key.get'),
        part('app.keys', 'create', '/keys', 'app.key.get', [
          { chapterId: 'general.forms' },
          { chapterId: 'app.roles' },
          { sectionId: 'app.keys.delete' },
        ]),
        part('app.keys', 'delete', '/keys', 'app.key.get', [{ chapterId: 'general.forms' }]),
        part('general.forms', 'intro', null, null, [{ chapterId: 'app.keys' }]),
        part('general.forms', 'save', null, null),
        part('app.roles', 'intro', '/roles', 'app.role.get', [{ sectionId: 'app.keys.delete' }]),
        part('app.roles', 'assign', '/roles', 'app.role.get'),
        part('app.bare', 'use', '/bare', null, []),
        part('app.bare', 'see', '/bare', null, [{ chapterId: 'app.bare' }]),
      ],
    };
    const linked: ManualLanguage = {
      ...draft,
      index: draft.index.map((entry) => ({
        ...entry,
        sectionIds: draft.sections.filter((s) => s.chapterId === entry.id).map((s) => s.id),
      })),
    };
    const all = ['app.key.get', 'app.role.get'];

    const read = (sectionIds: string[], permissions = all) => {
      catalog.get.mockReturnValue(linked);
      return reader.read({ lang: 'es', sectionIds, permissions });
    };
    const view = (sections: Awaited<ReturnType<typeof read>>) =>
      sections.map(({ id, linkedFrom }) => [id, linkedFrom]);

    it('gives an added section its own path, not the path of the section that linked it', async () => {
      const sections = await read(['app.keys.create']);

      const byId = Object.fromEntries(sections.map(({ id, navPath }) => [id, navPath]));
      expect(byId['app.keys.create']).toEqual(['Platform', 'Nav app.keys.create']);
      expect(byId['general.forms.intro']).toEqual([]);
      expect(byId['app.roles.intro']).toEqual(['Platform', 'Nav app.roles.intro']);
    });

    it('names the screen, the route and no origin on a searched screen section', async () => {
      const [keys] = await read(['app.keys.delete']);

      expect(keys).toMatchObject({ screen: 'Keys', route: '/keys', linkedFrom: null });
    });

    it('adds the anchored section, every section of a general chapter and only the intro of a screen chapter, in link order', async () => {
      const sections = await read(['app.keys.create']);

      expect(view(sections)).toEqual([
        ['app.keys.create', null],
        ['general.forms.intro', 'app.keys.create'],
        ['general.forms.save', 'app.keys.create'],
        ['app.roles.intro', 'app.keys.create'],
        ['app.keys.delete', 'app.keys.create'],
      ]);
      expect(sections[1]).toMatchObject({ screen: null, route: null });
      expect(sections[3]).toMatchObject({ screen: 'Roles', route: '/roles' });
    });

    it('does not send a linked section whose screen the principal may not open', async () => {
      const sections = await read(['app.keys.create'], ['app.key.get']);

      expect(sections.map(({ id }) => id)).toEqual([
        'app.keys.create',
        'general.forms.intro',
        'general.forms.save',
        'app.keys.delete',
      ]);
    });

    it('adds a section once even when several sections link it or it was searched', async () => {
      const sections = await read(['app.keys.create', 'app.keys.delete']);

      expect(view(sections)).toEqual([
        ['app.keys.create', null],
        ['app.keys.delete', null],
        ['general.forms.intro', 'app.keys.create'],
        ['general.forms.save', 'app.keys.create'],
        ['app.roles.intro', 'app.keys.create'],
      ]);
    });

    it('does not expand an added section again', async () => {
      // general.forms.intro links to app.keys: its intro must not come in.
      const sections = await read(['app.roles.assign', 'app.keys.delete']);

      expect(sections.map(({ id }) => id)).not.toContain('app.keys.intro');
      expect(view(sections)).toEqual([
        ['app.roles.assign', null],
        ['app.keys.delete', null],
        ['general.forms.intro', 'app.keys.delete'],
        ['general.forms.save', 'app.keys.delete'],
      ]);
    });

    it('adds nothing for a link to a screen chapter without introduction', async () => {
      const sections = await read(['app.bare.see']);

      expect(sections.map(({ id }) => id)).toEqual(['app.bare.see']);
    });

    it('adds nothing for a link whose chapter is not in the index', async () => {
      catalog.get.mockReturnValue({
        index: [],
        sections: [part('x.y', 'a', null, null, [{ chapterId: 'x.missing' }])],
      });

      const sections = await reader.read({ lang: 'es', sectionIds: ['x.y.a'], permissions: [] });

      expect(sections.map(({ id }) => id)).toEqual(['x.y.a']);
    });
  });
});
