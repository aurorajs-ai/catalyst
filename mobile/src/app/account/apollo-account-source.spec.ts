import { ApplicationInitStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AccountSource } from '@aurora/modules/account';
import { AuthenticationService } from '@aurora/modules/authentication';
import { provideApollo } from '@aurora/modules/graphql';
import { provideLang } from '@aurora/modules/lang';
import { ToastController } from '@ionic/angular';
import { ApolloAccountSource } from './apollo-account-source';

describe('ApolloAccountSource', () => {
  const toasts: unknown[] = [];

  type Operation = 'IamMeAccountPermissions' | 'CoreLangs';
  const asked: Operation[] = [];
  let askedWhenFirstAnswered: number | undefined;

  async function sourceAnswering(reply: (operation: Operation) => Response | Error) {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: unknown, init: RequestInit) => {
        const { operationName } = JSON.parse(String(init.body)) as { operationName: Operation };
        asked.push(operationName);
        // A short wait, so that a request sent after this one answered is told apart from one sent alongside
        await new Promise((resolve) => setTimeout(resolve, 20));
        askedWhenFirstAnswered ??= asked.length;
        const outcome = reply(operationName);
        if (outcome instanceof Error) throw outcome;
        return outcome;
      }),
    );
    TestBed.configureTestingModule({
      providers: [
        ...provideLang(),
        provideApollo(),
        { provide: AccountSource, useClass: ApolloAccountSource },
        {
          provide: ToastController,
          useValue: {
            create: async (options: unknown) => {
              toasts.push(options);
              return { present: async () => undefined };
            },
          },
        },
        {
          provide: AuthenticationService,
          useValue: { accessToken: () => 't', renew: async () => 'rejected' },
        },
      ],
    });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    return TestBed.inject(AccountSource);
  }

  const json = (body: unknown): Response =>
    new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });

  const CATALOG = [
    { __typename: 'CoreLang', id: 'lang-es', iso6392: 'es' },
    { __typename: 'CoreLang', id: 'lang-en', iso6392: 'en' },
  ];
  const account = (langId: string | null, all: string[] = ['x.y']) => ({
    data: {
      iamMeAccount: {
        id: 'a',
        dPermissions: { all, roles: { r: all } },
        user: { id: 'u', langId },
      },
    },
  });
  const answers =
    (me: unknown, langs: unknown = { data: { coreGetLangs: CATALOG } }) =>
    (operation: Operation): Response | Error =>
      json(operation === 'CoreLangs' ? langs : me);

  beforeEach(() => {
    toasts.length = 0;
    asked.length = 0;
    askedWhenFirstAnswered = undefined;
  });
  afterEach(() => vi.unstubAllGlobals());

  it('reads the flat list of permissions of the account', async () => {
    const source = await sourceAnswering(
      answers(account(null, ['fixture.statefulItem.get', 'x.y'])),
    );

    expect((await source.load()).permissions).toEqual(['fixture.statefulItem.get', 'x.y']);
  });

  it('answers no permissions for an account that has none', async () => {
    const source = await sourceAnswering(
      answers({ data: { iamMeAccount: { id: 'a', dPermissions: null, user: null } } }),
    );

    expect((await source.load()).permissions).toEqual([]);
  });

  it('rejects when the connection is lost, so the caller does not mistake it for no permissions', async () => {
    const source = await sourceAnswering(() => new TypeError('Failed to fetch'));

    await expect(source.load()).rejects.toThrow();
  });

  it('rejects when the server refuses the read', async () => {
    const source = await sourceAnswering(
      answers({
        data: null,
        errors: [{ message: 'Unauthorized', extensions: { originalError: { statusCode: 401 } } }],
      }),
    );

    await expect(source.load()).rejects.toThrow();
  });

  it('leaves the failure to the caller: no global message when the read fails', async () => {
    const source = await sourceAnswering(() => new TypeError('Failed to fetch'));

    await expect(source.load()).rejects.toThrow();
    expect(toasts).toEqual([]);
  });

  describe('the language', () => {
    it('is the code of the catalog entry that matches the language of the account', async () => {
      const source = await sourceAnswering(answers(account('lang-en')));

      expect((await source.load()).language).toBe('en');
    });

    it('asks for the account and for the catalog at the same time, not one after the other', async () => {
      const source = await sourceAnswering(answers(account('lang-es')));

      await source.load();

      expect(askedWhenFirstAnswered).toBe(2);
      expect([...asked].sort()).toEqual(['CoreLangs', 'IamMeAccountPermissions']);
    });

    it.each([
      ['has none', account(null)],
      ['is not in the catalog', account('lang-unknown')],
    ])('is null when the account language %s', async (_case, me) => {
      const source = await sourceAnswering(answers(me));

      expect((await source.load()).language).toBeNull();
    });

    it('is null, and the permissions still load, when the catalog cannot be read', async () => {
      const source = await sourceAnswering((operation) =>
        operation === 'CoreLangs' ? new TypeError('Failed to fetch') : json(account('lang-en')),
      );

      const snapshot = await source.load();

      expect(snapshot).toEqual({ permissions: ['x.y'], language: null });
      expect(toasts).toEqual([]);
    });

    it('is null when the server refuses the catalog', async () => {
      const source = await sourceAnswering(
        answers(account('lang-en'), {
          data: null,
          errors: [{ message: 'Boom', extensions: { originalError: { statusCode: 500 } } }],
        }),
      );

      expect((await source.load()).language).toBeNull();
      expect(toasts).toEqual([]);
    });
  });
});
