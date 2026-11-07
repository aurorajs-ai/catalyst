import '@angular/compiler';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CurrentAccountService } from '@aurora/modules/authentication';
import { TranslocoService } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { BehaviorSubject, firstValueFrom, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ManualService } from './manual.service';

const TOUR = {
  __typename: 'ManualTour',
  id: 'iam.users',
  title: 'Users',
  screen: null,
  steps: [
    { __typename: 'ManualTourStep', target: 'iam.users.table', title: 'Table', text: 'The table' },
  ],
};

const GENERAL_LIST_TOUR = {
  __typename: 'ManualTour',
  id: 'general.list',
  title: 'Lists',
  screen: 'list',
  steps: [{ __typename: 'ManualTourStep', target: 'table', title: 'Table', text: 'The rows' }],
};

const GENERAL_FORM_TOUR = {
  __typename: 'ManualTour',
  id: 'general.form',
  title: 'Forms',
  screen: 'form',
  steps: [{ __typename: 'ManualTourStep', target: 'save', title: 'Save', text: 'Stores it' }],
};

const action = (id: string, route: string, kind: 'open' | 'create', label: string) => ({
  __typename: 'ManualIndexAction',
  id,
  route,
  kind,
  label,
  tourId: null,
});

const INDEX_BY_LANG: Record<
  string,
  {
    id: string;
    title: string;
    route: string | null;
    tour?: typeof TOUR | typeof GENERAL_LIST_TOUR | null;
    actions: ReturnType<typeof action>[];
  }[]
> = {
  en: [
    { id: 'general.welcome', title: 'Welcome', route: null, tour: null, actions: [] },
    { id: 'general.lists', title: 'Lists', route: null, tour: GENERAL_LIST_TOUR, actions: [] },
    { id: 'general.forms', title: 'Forms', route: null, tour: GENERAL_FORM_TOUR, actions: [] },
    {
      id: 'iam.users',
      title: 'Users',
      route: '/iam/users',
      tour: TOUR,
      actions: [
        action('open-users', '/iam/users', 'open', 'Open users'),
        action('create-user', '/iam/users', 'create', 'Create a user'),
      ],
    },
    {
      id: 'iam.roles',
      title: 'Roles',
      route: '/iam/roles',
      tour: null,
      actions: [action('open-roles', '/iam/roles', 'open', 'Open roles')],
    },
  ],
  es: [
    { id: 'general.welcome', title: 'Bienvenida', route: null, actions: [] },
    { id: 'iam.users', title: 'Usuarios', route: '/iam/users', actions: [] },
  ],
};

function setup(chapterResult?: () => unknown) {
  const lang$ = new BehaviorSubject('en');
  const accountId = signal<string | null>('account-1');
  const query = vi.fn(
    (options: { variables: { lang: string; id?: string }; query: { definitions: unknown[] } }) => {
      const isIndex = options.variables.id === undefined;
      if (isIndex) {
        return of({ data: { manualIndex: INDEX_BY_LANG[options.variables.lang] ?? [] } });
      }
      return chapterResult ? chapterResult() : of({ data: undefined });
    },
  );

  TestBed.configureTestingModule({
    providers: [
      { provide: Apollo, useValue: { query } },
      { provide: CurrentAccountService, useValue: { accountId } },
      {
        provide: TranslocoService,
        useValue: { langChanges$: lang$.asObservable(), getActiveLang: () => lang$.value },
      },
    ],
  });

  const service = TestBed.inject(ManualService);
  // `start()` plus the effect flush `toObservable(accountId)` needs to emit.
  const start = () => {
    service.start();
    TestBed.tick();
  };

  return { service, lang$, query, accountId, start };
}

describe('ManualService', () => {
  describe('chapterForRoute', () => {
    it('returns the chapter id whose route equals the screen route', () => {
      const { service, start } = setup();
      start();

      expect(service.chapterForRoute('/iam/users')).toBe('iam.users');
    });

    it('resolves a form route to the chapter of its list route', () => {
      const { service, start } = setup();
      start();

      expect(service.chapterForRoute('/iam/users/edit/42')).toBe('iam.users');
    });

    it('does not match a route that only shares the start of a segment', () => {
      const { service, start } = setup();
      start();

      expect(service.chapterForRoute('/iam/usersx')).toBeNull();
      expect(service.chapterForRoute('/iam/users-archive/1')).toBeNull();
    });

    it('prefers the longest matching route', () => {
      const audit = {
        id: 'iam.users.audit',
        title: 'Audit',
        route: '/iam/users/audit',
        actions: [],
      };
      INDEX_BY_LANG['en'].push(audit);
      try {
        const { service, start } = setup();
        start();

        expect(service.chapterForRoute('/iam/users/audit/2026')).toBe('iam.users.audit');
        expect(service.chapterForRoute('/iam/users/audit')).toBe('iam.users.audit');
        expect(service.chapterForRoute('/iam/users/edit/1')).toBe('iam.users');
      } finally {
        INDEX_BY_LANG['en'].pop();
      }
    });

    it('ignores the query string and the fragment', () => {
      const { service, start } = setup();
      start();

      expect(service.chapterForRoute('/iam/users?page=2')).toBe('iam.users');
      expect(service.chapterForRoute('/iam/users/edit/42#top')).toBe('iam.users');
    });

    it('returns null for a route no chapter documents', () => {
      const { service, start } = setup();
      start();

      expect(service.chapterForRoute('/hr/payroll')).toBeNull();
    });

    it('returns null before the index has loaded', () => {
      const { service } = setup();

      expect(service.chapterForRoute('/iam/users')).toBeNull();
    });
  });

  describe('toursForRoute', () => {
    it('returns every general tour and the own tour of the screen, without GraphQL typenames', () => {
      const { service, start } = setup();
      start();

      expect(service.toursForRoute('/iam/users')).toEqual([
        {
          id: 'general.list',
          title: 'Lists',
          screen: 'list',
          steps: [{ target: 'table', title: 'Table', text: 'The rows' }],
        },
        {
          id: 'general.form',
          title: 'Forms',
          screen: 'form',
          steps: [{ target: 'save', title: 'Save', text: 'Stores it' }],
        },
        {
          id: 'iam.users',
          title: 'Users',
          screen: null,
          steps: [{ target: 'iam.users.table', title: 'Table', text: 'The table' }],
        },
      ]);
    });

    it('returns only the general tours for a documented screen whose chapter has no tour', () => {
      const { service, start } = setup();
      start();

      expect(service.toursForRoute('/iam/roles').map((tour) => tour.id)).toEqual([
        'general.list',
        'general.form',
      ]);
    });

    it('returns the general tours for a route no chapter documents, so a form route gets them', () => {
      const { service, start } = setup();
      start();

      expect(service.toursForRoute('/iam/users/new').map((tour) => tour.id)).toEqual([
        'general.list',
        'general.form',
      ]);
    });

    it('returns no tour before the index has loaded', () => {
      const { service } = setup();

      expect(service.toursForRoute('/iam/users')).toEqual([]);
    });

    it('asks the index for the tour', () => {
      const { query, start } = setup();
      start();

      const document = JSON.stringify(query.mock.calls[0][0].query);
      expect(document).toContain('tour');
      expect(document).toContain('target');
      expect(document).toContain('screen');
    });
  });

  describe('actions', () => {
    it('lists every action of the index in reading order', () => {
      const { service, start } = setup();
      start();

      expect(service.actions().map((item) => item.id)).toEqual([
        'open-users',
        'create-user',
        'open-roles',
      ]);
    });

    it('is empty before the index has loaded', () => {
      const { service } = setup();

      expect(service.actions()).toEqual([]);
    });

    it('returns the actions of one chapter, and an empty list for an unknown or action-less id', () => {
      const { service, start } = setup();
      start();

      expect(service.actionsForChapter('iam.users').map((item) => item.id)).toEqual([
        'open-users',
        'create-user',
      ]);
      expect(service.actionsForChapter('general.welcome')).toEqual([]);
      expect(service.actionsForChapter('hr.payroll')).toEqual([]);
    });
  });

  describe('tourById', () => {
    it('returns the tour with that id, wherever its chapter lives', () => {
      const { service, start } = setup();
      start();

      expect(service.tourById('iam.users')).toEqual({
        id: 'iam.users',
        title: 'Users',
        screen: null,
        steps: [{ target: 'iam.users.table', title: 'Table', text: 'The table' }],
      });
    });

    it('returns null for an unknown id and before the index has loaded', () => {
      const { service, start } = setup();
      expect(service.tourById('iam.users')).toBeNull();

      start();
      expect(service.tourById('hr.payroll')).toBeNull();
    });
  });

  describe('index loading', () => {
    it('loads the index of the active language when started', () => {
      const { service, query, start } = setup();
      start();

      expect(query).toHaveBeenCalledTimes(1);
      expect(query.mock.calls[0][0].variables).toEqual({ lang: 'en' });
      expect(service.index().map((chapter) => chapter.title)).toEqual([
        'Welcome',
        'Lists',
        'Forms',
        'Users',
        'Roles',
      ]);
    });

    it('reloads the index when the language changes', () => {
      const { service, lang$, query, start } = setup();
      start();

      lang$.next('es');

      expect(query).toHaveBeenCalledTimes(2);
      expect(query.mock.calls[1][0].variables).toEqual({ lang: 'es' });
      expect(service.index().map((chapter) => chapter.title)).toEqual(['Bienvenida', 'Usuarios']);
    });

    it('replaces the previous subscription when started again (sign-out then sign-in)', () => {
      const { lang$, query, start } = setup();
      start();
      start();
      expect(query).toHaveBeenCalledTimes(2);

      lang$.next('es');

      expect(query).toHaveBeenCalledTimes(3);
    });

    it('flags the index as loaded once the first response arrives, even an empty one', () => {
      const { service, query, start } = setup();
      query.mockReturnValueOnce(of({ data: { manualIndex: [] } }) as never);
      expect(service.indexLoaded()).toBe(false);

      start();

      expect(service.indexLoaded()).toBe(true);
      expect(service.index()).toEqual([]);
    });

    it('keeps the previous index and still flags it loaded when a reload fails', () => {
      const { service, lang$, query, start } = setup();
      start();
      query.mockReturnValueOnce(of({ data: undefined, error: new Error('boom') }) as never);

      lang$.next('es');

      expect(service.index().map((chapter) => chapter.title)).toEqual([
        'Welcome',
        'Lists',
        'Forms',
        'Users',
        'Roles',
      ]);
      expect(service.indexLoaded()).toBe(true);
    });

    it('flags the index as loaded when the very first request fails', () => {
      const { service, query, start } = setup();
      query.mockReturnValueOnce(throwError(() => new Error('network')) as never);

      start();

      expect(service.index()).toEqual([]);
      expect(service.indexLoaded()).toBe(true);
    });

    it('queries again after a failure when the language changes', () => {
      const { service, lang$, query, start } = setup();
      query.mockReturnValueOnce(throwError(() => new Error('network')) as never);
      start();

      lang$.next('es');

      expect(query).toHaveBeenCalledTimes(2);
      expect(service.index().map((chapter) => chapter.title)).toEqual(['Bienvenida', 'Usuarios']);
    });

    it('drops the previous account chapters when the new account index fails', () => {
      const { service, query, accountId, start } = setup();
      start();
      query.mockReturnValueOnce(throwError(() => new Error('network')) as never);

      accountId.set('account-2');
      TestBed.tick();

      expect(service.index()).toEqual([]);
    });
  });

  describe('session account', () => {
    it('reloads the index when the account switches (impersonation)', () => {
      const { service, query, accountId, start } = setup();
      start();
      query.mockReturnValueOnce(
        of({
          data: { manualIndex: [{ id: 'hr.payroll', title: 'Payroll', route: null }] },
        }) as never,
      );

      accountId.set('account-2');
      TestBed.tick();

      expect(query).toHaveBeenCalledTimes(2);
      expect(service.index().map((chapter) => chapter.id)).toEqual(['hr.payroll']);
    });

    it('clears the index and sends no query after the account goes away', () => {
      const { service, lang$, query, accountId, start } = setup();
      start();

      accountId.set(null);
      TestBed.tick();
      lang$.next('es');

      expect(service.index()).toEqual([]);
      expect(service.indexLoaded()).toBe(false);
      expect(query).toHaveBeenCalledTimes(1);
    });

    it('loads again when an account appears after the clear', () => {
      const { service, query, accountId, start } = setup();
      start();
      accountId.set(null);
      TestBed.tick();

      accountId.set('account-3');
      TestBed.tick();

      expect(query).toHaveBeenCalledTimes(2);
      expect(service.indexLoaded()).toBe(true);
    });
  });

  describe('chapter', () => {
    const CHAPTER = {
      id: 'iam.users',
      title: 'Users',
      sections: [{ id: 'iam.users--intro', title: 'Intro', html: '<p>Hi</p>' }],
    };

    it('asks the backend for the id in the active language and returns the chapter', async () => {
      const { service, query } = setup(() => of({ data: { manualChapter: CHAPTER } }));

      const chapter = await firstValueFrom(service.chapter('iam.users'));

      expect(chapter).toEqual(CHAPTER);
      expect(query.mock.calls[0][0].variables).toEqual({ lang: 'en', id: 'iam.users' });
    });

    it('returns null when the backend answers with an error (refused or unknown chapter)', async () => {
      const { service } = setup(() => of({ data: undefined, error: new Error('not found') }));

      expect(await firstValueFrom(service.chapter('hr.payroll'))).toBeNull();
    });

    it('returns null when the request itself fails', async () => {
      const { service } = setup(() => throwError(() => new Error('network')));

      expect(await firstValueFrom(service.chapter('iam.users'))).toBeNull();
    });
  });
});
