import { ApplicationInitStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PermissionSource } from '@aurora/modules/account';
import { AuthenticationService } from '@aurora/modules/authentication';
import { provideApollo } from '@aurora/modules/graphql';
import { provideLang } from '@aurora/modules/lang';
import { ToastController } from '@ionic/angular';
import { ApolloPermissionSource } from './apollo-permission-source';

describe('ApolloPermissionSource', () => {
  const toasts: unknown[] = [];

  async function sourceAnswering(reply: () => Response | Error) {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        const outcome = reply();
        if (outcome instanceof Error) throw outcome;
        return outcome;
      }),
    );
    TestBed.configureTestingModule({
      providers: [
        ...provideLang(),
        provideApollo(),
        { provide: PermissionSource, useClass: ApolloPermissionSource },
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
    return TestBed.inject(PermissionSource);
  }

  const json = (body: unknown): Response =>
    new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });

  beforeEach(() => (toasts.length = 0));
  afterEach(() => vi.unstubAllGlobals());

  it('reads the flat list of permissions of the account', async () => {
    const source = await sourceAnswering(() =>
      json({
        data: {
          iamMeAccount: {
            id: 'a',
            dPermissions: { all: ['fixture.statefulItem.get', 'x.y'], roles: { r: ['x.y'] } },
          },
        },
      }),
    );

    expect(await source.load()).toEqual(['fixture.statefulItem.get', 'x.y']);
  });

  it('answers no permissions for an account that has none', async () => {
    const source = await sourceAnswering(() =>
      json({ data: { iamMeAccount: { id: 'a', dPermissions: null } } }),
    );

    expect(await source.load()).toEqual([]);
  });

  it('rejects when the connection is lost, so the caller does not mistake it for no permissions', async () => {
    const source = await sourceAnswering(() => new TypeError('Failed to fetch'));

    await expect(source.load()).rejects.toThrow();
  });

  it('rejects when the server refuses the read', async () => {
    const source = await sourceAnswering(() =>
      json({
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
});
