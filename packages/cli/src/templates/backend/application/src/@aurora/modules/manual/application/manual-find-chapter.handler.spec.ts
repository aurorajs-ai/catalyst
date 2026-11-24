import { NotFoundException } from '@nestjs/common';
import type { ManualLanguage } from '../domain/index.js';
import { ManualFindChapterHandler } from './manual-find-chapter.handler.js';

function section(id: string, chapterId: string, permission: string | null) {
  return {
    id,
    chapterId,
    route: null,
    permission,
    title: id,
    html: `<p>${id}</p>`,
    text: id,
    actions: [],
    links: [],
    navPath: [],
  };
}

describe('ManualFindChapterHandler', () => {
  const language: ManualLanguage = {
    index: [
      {
        id: 'welcome',
        title: 'Welcome',
        route: null,
        permission: null,
        sectionIds: ['welcome#a'],
        tour: null,
        actions: [],
      },
      {
        id: 'accounts',
        title: 'Accounts',
        route: '/accounts',
        permission: 'iam.account.get',
        sectionIds: ['accounts#b', 'accounts#a'],
        tour: null,
        actions: [],
      },
    ],
    sections: [
      section('welcome#a', 'welcome', null),
      section('accounts#a', 'accounts', 'iam.account.get'),
      section('accounts#b', 'accounts', 'iam.account.get'),
    ],
  };
  const catalog = { get: vi.fn() };
  const handler = new ManualFindChapterHandler(catalog as never);

  beforeEach(() => {
    catalog.get.mockReset();
    catalog.get.mockReturnValue(language);
  });

  it('returns a general chapter to any principal', () => {
    const result = handler.main({ lang: 'es', id: 'welcome', permissions: [] });

    expect(result).toEqual({
      id: 'welcome',
      title: 'Welcome',
      sections: [{ id: 'welcome#a', title: 'welcome#a', html: '<p>welcome#a</p>' }],
    });
  });

  it('returns the sections of an allowed chapter in the order of the index', () => {
    const result = handler.main({
      lang: 'es',
      id: 'accounts',
      permissions: ['iam.account.get'],
    });

    expect(result.sections.map((entry) => entry.id)).toEqual(['accounts#b', 'accounts#a']);
  });

  it('does not expose permission, route or text of a section', () => {
    const result = handler.main({
      lang: 'es',
      id: 'accounts',
      permissions: ['iam.account.get'],
    });

    expect(Object.keys(result.sections[0]).sort()).toEqual(['html', 'id', 'title']);
  });

  it('throws NotFoundException for an unknown chapter', () => {
    expect(() => handler.main({ lang: 'es', id: 'nope', permissions: [] })).toThrow(
      NotFoundException,
    );
  });

  it('throws the same not-found response for a chapter the principal may not read', () => {
    const capture = (id: string) => {
      try {
        handler.main({ lang: 'es', id, permissions: [] });
      } catch (error) {
        return error as NotFoundException;
      }
      throw new Error('expected a throw');
    };

    const forbidden = capture('accounts');
    const unknown = capture('nope');

    expect(forbidden).toBeInstanceOf(NotFoundException);
    expect(forbidden.getResponse()).toEqual(unknown.getResponse());
  });

  it('throws not found for a language without a manual', () => {
    catalog.get.mockReturnValue({ index: [], sections: [] });

    expect(() => handler.main({ lang: 'fr', id: 'welcome', permissions: [] })).toThrow(
      NotFoundException,
    );
  });
});
