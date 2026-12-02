import { Logger } from '@nestjs/common';
import type { ManualLanguage } from '../domain/index.js';
import { ManualSearchHandler } from './manual-search.handler.js';

const section = (id: string, permission: string | null) => ({
  id,
  chapterId: `chapter.${id}`,
  route: permission ? `/${id}` : null,
  permission,
  title: `Title ${id}`,
  html: `<p>${id}</p>`,
  text: `text ${id}`,
  actions: [],
  links: [],
  navPath: [],
});

const language: ManualLanguage = {
  index: [],
  sections: [
    section('welcome', null),
    section('accounts', 'iam.account.get'),
    section('roles', 'iam.role.get'),
  ],
};

describe('ManualSearchHandler', () => {
  const catalog = { get: vi.fn(), languages: vi.fn() };
  const engine = { index: vi.fn(), search: vi.fn() };
  const handler = new ManualSearchHandler(catalog as never, engine);
  let log: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    catalog.get.mockReset().mockReturnValue(language);
    catalog.languages.mockReset().mockReturnValue(['es']);
    engine.index.mockReset().mockResolvedValue(undefined);
    engine.search.mockReset().mockResolvedValue([]);
    log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
  });

  describe('indexing at bootstrap', () => {
    it('indexes the id, title and text of every section of every language', async () => {
      catalog.languages.mockReturnValue(['es', 'en']);

      await handler.onApplicationBootstrap();

      expect(engine.index).toHaveBeenCalledTimes(2);
      expect(engine.index).toHaveBeenCalledWith('es', [
        { id: 'welcome', title: 'Title welcome', text: 'text welcome' },
        { id: 'accounts', title: 'Title accounts', text: 'text accounts' },
        { id: 'roles', title: 'Title roles', text: 'text roles' },
      ]);
      expect(engine.index).toHaveBeenCalledWith('en', expect.any(Array));
    });
  });

  describe('main', () => {
    it('searches the engine in the requested language with the trimmed query', async () => {
      await handler.main({ lang: 'es', query: '  bloquear cuenta ', permissions: [] });

      expect(engine.search).toHaveBeenCalledWith('es', 'bloquear cuenta');
    });

    it('answers with the section identity, route and excerpt, in the order of the engine', async () => {
      engine.search.mockResolvedValue([
        { id: 'roles', excerpt: 'about roles' },
        { id: 'welcome', excerpt: 'about welcome' },
      ]);

      const result = await handler.main({
        lang: 'es',
        query: 'x',
        permissions: ['iam.role.get'],
      });

      expect(result).toEqual([
        {
          id: 'roles',
          chapterId: 'chapter.roles',
          title: 'Title roles',
          route: '/roles',
          excerpt: 'about roles',
        },
        {
          id: 'welcome',
          chapterId: 'chapter.welcome',
          title: 'Title welcome',
          route: null,
          excerpt: 'about welcome',
        },
      ]);
    });

    it('drops the sections of screens the principal has no permission for', async () => {
      engine.search.mockResolvedValue([
        { id: 'accounts', excerpt: 'a' },
        { id: 'roles', excerpt: 'r' },
        { id: 'welcome', excerpt: 'w' },
      ]);

      const result = await handler.main({
        lang: 'es',
        query: 'x',
        permissions: ['iam.role.get'],
      });

      expect(result.map((hit) => hit.id)).toEqual(['roles', 'welcome']);
    });

    it('returns no result when every hit belongs to a forbidden screen', async () => {
      engine.search.mockResolvedValue([{ id: 'accounts', excerpt: 'a' }]);

      expect(await handler.main({ lang: 'es', query: 'cuenta', permissions: [] })).toEqual([]);
    });

    it('ignores a hit whose section is no longer in the manual', async () => {
      engine.search.mockResolvedValue([{ id: 'gone', excerpt: 'g' }]);

      expect(await handler.main({ lang: 'es', query: 'x', permissions: [] })).toEqual([]);
    });

    it('caps the answer at 20 sections', async () => {
      const many = Array.from({ length: 30 }, (_, index) => section(`s${index}`, null));
      catalog.get.mockReturnValue({ index: [], sections: many });
      engine.search.mockResolvedValue(many.map(({ id }) => ({ id, excerpt: id })));

      const result = await handler.main({ lang: 'es', query: 'x', permissions: [] });

      expect(result).toHaveLength(20);
      expect(result[0]?.id).toBe('s0');
    });

    describe('route of the open screen', () => {
      // Engine order: accounts-a, welcome, roles-a, accounts-b, roles-b.
      const ranked: ManualLanguage = {
        index: [],
        sections: [
          { ...section('accounts-a', 'iam.account.get'), route: '/iam/account' },
          section('welcome', null),
          { ...section('roles-a', 'iam.role.get'), route: '/iam/role' },
          { ...section('accounts-b', 'iam.account.get'), route: '/iam/account' },
          { ...section('roles-b', 'iam.role.get'), route: '/iam/role' },
        ],
      };
      const permissions = ['iam.account.get', 'iam.role.get'];
      const engineOrder = ranked.sections.map(({ id }) => ({ id, excerpt: id }));

      beforeEach(() => {
        catalog.get.mockReturnValue(ranked);
        engine.search.mockResolvedValue(engineOrder);
      });

      it('moves the hits of that route first and keeps every other hit after them', async () => {
        const result = await handler.main({
          lang: 'es',
          query: 'x',
          permissions,
          route: '/iam/role',
        });

        expect(result.map(({ id }) => id)).toEqual([
          'roles-a',
          'roles-b',
          'accounts-a',
          'welcome',
          'accounts-b',
        ]);
      });

      it('keeps the relevance order inside each group', async () => {
        const result = await handler.main({
          lang: 'es',
          query: 'x',
          permissions,
          route: '/iam/account',
        });

        expect(result.map(({ id }) => id)).toEqual([
          'accounts-a',
          'accounts-b',
          'welcome',
          'roles-a',
          'roles-b',
        ]);
      });

      it('keeps the order of relevance without a route', async () => {
        const result = await handler.main({ lang: 'es', query: 'x', permissions });

        expect(result.map(({ id }) => id)).toEqual(engineOrder.map(({ id }) => id));
      });

      it('keeps the order of relevance for a route no section has', async () => {
        const result = await handler.main({
          lang: 'es',
          query: 'x',
          permissions,
          route: '/nowhere',
        });

        expect(result.map(({ id }) => id)).toEqual(engineOrder.map(({ id }) => id));
      });

      it('treats a form of the screen (a deeper path) as that screen', async () => {
        const result = await handler.main({
          lang: 'es',
          query: 'x',
          permissions,
          route: '/iam/account/edit/1',
        });

        expect(result.map(({ id }) => id)).toEqual([
          'accounts-a',
          'accounts-b',
          'welcome',
          'roles-a',
          'roles-b',
        ]);
      });

      it('matches a screen only on whole path segments', async () => {
        const result = await handler.main({
          lang: 'es',
          query: 'x',
          permissions,
          route: '/iam/accounts',
        });

        expect(result.map(({ id }) => id)).toEqual(engineOrder.map(({ id }) => id));
      });

      it('never reveals a screen the principal may not read, even on its own route', async () => {
        const result = await handler.main({
          lang: 'es',
          query: 'x',
          permissions: ['iam.account.get'],
          route: '/iam/role',
        });

        expect(result.map(({ id }) => id)).toEqual(['accounts-a', 'welcome', 'accounts-b']);
      });

      it('applies the cap of 20 after the reordering, so the open screen is never cut', async () => {
        const others = Array.from({ length: 25 }, (_, index) => section(`other${index}`, null));
        const open = { ...section('open', 'iam.role.get'), route: '/iam/role' };
        catalog.get.mockReturnValue({ index: [], sections: [...others, open] });
        engine.search.mockResolvedValue([...others, open].map(({ id }) => ({ id, excerpt: id })));

        const result = await handler.main({
          lang: 'es',
          query: 'x',
          permissions,
          route: '/iam/role',
        });

        expect(result).toHaveLength(20);
        expect(result[0]?.id).toBe('open');
        expect(result[1]?.id).toBe('other0');
      });

      it('sends the sections of the open screen the query does not match after the two best hits of other screens', async () => {
        engine.search.mockResolvedValue([
          { id: 'accounts-a', excerpt: 'matched accounts-a' },
          { id: 'welcome', excerpt: 'welcome' },
          { id: 'accounts-b', excerpt: 'matched accounts-b' },
          { id: 'roles-b', excerpt: 'matched roles-b' },
        ]);

        const result = await handler.main({
          lang: 'es',
          query: 'x',
          permissions,
          route: '/iam/role',
        });

        expect(result.map(({ id }) => id)).toEqual([
          'roles-b',
          'accounts-a',
          'welcome',
          'roles-a',
          'accounts-b',
        ]);
        expect(result[3]).toEqual({
          id: 'roles-a',
          chapterId: 'chapter.roles-a',
          title: 'Title roles-a',
          route: '/iam/role',
          excerpt: 'text roles-a',
        });
      });

      it('sends the sections of the open screen when no word of the query matches the manual', async () => {
        engine.search.mockResolvedValue([]);

        const result = await handler.main({
          lang: 'es',
          query: 'xyzzy',
          permissions,
          route: '/iam/account/edit/1',
          isFailureLogged: false,
        });

        expect(result.map(({ id }) => id)).toEqual(['accounts-a', 'accounts-b']);
      });

      it('never sends an unmatched section of the open screen the principal may not read', async () => {
        engine.search.mockResolvedValue([]);

        const result = await handler.main({
          lang: 'es',
          query: 'x',
          permissions: ['iam.account.get'],
          route: '/iam/role',
          isFailureLogged: false,
        });

        expect(result).toEqual([]);
      });

      it('cuts the excerpt of an unmatched section to the opening of its text', async () => {
        const long = {
          ...section('long', 'iam.role.get'),
          route: '/iam/role',
          text: 'a'.repeat(400),
        };
        catalog.get.mockReturnValue({ index: [], sections: [long] });
        engine.search.mockResolvedValue([]);

        const result = await handler.main({
          lang: 'es',
          query: 'x',
          permissions,
          route: '/iam/role',
          isFailureLogged: false,
        });

        expect(result[0]?.excerpt).toBe('a'.repeat(180));
      });

      it('takes the open screen from the longest matching route, never from a parent screen', async () => {
        catalog.get.mockReturnValue({
          index: [],
          sections: [
            { ...section('hub-a', 'iam.role.get'), route: '/reporting' },
            { ...section('hub-b', 'iam.role.get'), route: '/reporting' },
            { ...section('report-a', 'iam.role.get'), route: '/reporting/report' },
            { ...section('report-b', 'iam.role.get'), route: '/reporting/report' },
          ],
        });
        engine.search.mockResolvedValue([
          { id: 'hub-a', excerpt: 'hub-a' },
          { id: 'report-b', excerpt: 'report-b' },
        ]);

        const result = await handler.main({
          lang: 'es',
          query: 'x',
          permissions,
          route: '/reporting/report/edit/1',
        });

        expect(result.map(({ id }) => id)).toEqual(['report-b', 'hub-a', 'report-a']);
      });

      it('logs a failed search when no word matches, even though the open screen sections are sent', async () => {
        engine.search.mockResolvedValue([]);

        await handler.main({ lang: 'es', query: 'xyzzy', permissions, route: '/iam/role' });

        expect(log).toHaveBeenCalledTimes(1);
      });

      it('does not log a failed search with a route when isFailureLogged is false', async () => {
        engine.search.mockResolvedValue([]);

        await handler.main({
          lang: 'es',
          query: 'xyzzy',
          permissions,
          route: '/iam/role',
          isFailureLogged: false,
        });

        expect(log).not.toHaveBeenCalled();
      });
    });

    it('does not search nor log for a blank query', async () => {
      expect(await handler.main({ lang: 'es', query: '   ', permissions: [] })).toEqual([]);

      expect(engine.search).not.toHaveBeenCalled();
      expect(log).not.toHaveBeenCalled();
    });

    describe('failed-search log', () => {
      it('logs one structured line, without any user identifier, when nothing matches', async () => {
        await handler.main({ lang: 'es', query: 'xyzzy', permissions: ['iam.role.get'] });

        expect(log).toHaveBeenCalledTimes(1);
        const line = JSON.parse(log.mock.calls[0]?.[0] as string) as Record<string, unknown>;
        expect(Object.keys(line).sort()).toEqual(['at', 'event', 'lang', 'query', 'reason']);
        expect(line).toMatchObject({
          event: 'manual.search.failed',
          reason: 'no-result',
          query: 'xyzzy',
          lang: 'es',
        });
        expect(Number.isNaN(Date.parse(line.at as string))).toBe(false);
      });

      it('does not log a failed search when isFailureLogged is false', async () => {
        await handler.main({
          lang: 'es',
          query: 'xyzzy',
          permissions: [],
          isFailureLogged: false,
        });

        expect(log).not.toHaveBeenCalled();
      });

      it('logs a failed search when isFailureLogged is true', async () => {
        await handler.main({ lang: 'es', query: 'xyzzy', permissions: [], isFailureLogged: true });

        expect(log).toHaveBeenCalledTimes(1);
      });

      it('logs when the only matches were forbidden: the user saw no result', async () => {
        engine.search.mockResolvedValue([{ id: 'accounts', excerpt: 'a' }]);

        await handler.main({ lang: 'es', query: 'cuenta', permissions: [] });

        expect(log).toHaveBeenCalledTimes(1);
      });

      it('does not log when the user receives results', async () => {
        engine.search.mockResolvedValue([{ id: 'welcome', excerpt: 'w' }]);

        await handler.main({ lang: 'es', query: 'x', permissions: [] });

        expect(log).not.toHaveBeenCalled();
      });
    });
  });
});
