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
