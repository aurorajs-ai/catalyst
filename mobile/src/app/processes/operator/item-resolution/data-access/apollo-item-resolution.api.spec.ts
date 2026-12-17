import { ApplicationInitStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthenticationService } from '@aurora/modules/authentication';
import { provideApollo } from '@aurora/modules/graphql';
import { provideLang } from '@aurora/modules/lang';
import { ToastController } from '@ionic/angular';
import { ApolloItemResolutionApi } from './apollo-item-resolution.api';
import { ItemResolutionApi } from './item-resolution.api';

const ERROR_STATE_ID = '5b6b8d52-3d8b-4d4a-9f55-0f4f4f1f0001';

interface Sent {
  body: BodyInit | null | undefined;
  headers: Record<string, string>;
  operation?: { operationName: string; variables: Record<string, any> };
}

describe('ApolloItemResolutionApi (through the real transport)', () => {
  const toast = vi.fn(async () => ({ present: async () => undefined }));
  const sent: Sent[] = [];
  let answer: (operation: string, variables: Record<string, any>) => Response | Error;

  const json = (body: unknown, status = 200): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

  const row = (index: number) => ({
    id: `id-${index}`,
    code: `ITEM-${index}`,
    channel: index % 2 ? 'WEB' : null,
    rowId: 100 + index,
    stateId: ERROR_STATE_ID,
    quantity: null,
    photo: null,
  });

  /** A server that knows the `ERROR` state and 45 items in it. */
  const server = (operation: string, variables: Record<string, any>): Response => {
    switch (operation) {
      case 'FixtureItemResolutionErrorState':
        return json({
          data: {
            automationFindStateMachineState: { __typename: 'X', id: ERROR_STATE_ID, code: 'ERROR' },
          },
        });
      case 'FixtureItemResolutionPaginate': {
        const { where, limit } = variables['query'];
        // Like the server: `total` ignores the filter (it counts the whole table), `count` applies it
        const matching = Array.from({ length: 45 }, (_, index) => row(index)).filter(
          (item) => !where.rowId || item.rowId > where.rowId.gt,
        );
        const rows = matching.slice(0, limit);
        return json({
          data: {
            fixturePaginateStatefulItems: { total: 145, count: matching.length, rows },
          },
        });
      }
      case 'FixtureItemResolutionFind':
        return variables['id'] === 'id-3'
          ? json({ data: { fixtureFindStatefulItemById: row(3) } })
          : json({
              data: { fixtureFindStatefulItemById: null },
              errors: [
                {
                  message: 'Not Found',
                  extensions: { originalError: { statusCode: 404, message: 'not found' } },
                },
              ],
            });
      default:
        return json({ data: { fixtureResolveStatefulItem: { id: variables['payload']['id'] } } });
    }
  };

  async function setup() {
    sent.length = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init: RequestInit) => {
        const headers = Object.fromEntries(new Headers(init.headers).entries());
        const entry: Sent = { body: init.body, headers };
        sent.push(entry);
        if (typeof init.body === 'string') {
          entry.operation = JSON.parse(init.body);
        } else if (init.body instanceof FormData) {
          entry.operation = JSON.parse(init.body.get('operations') as string);
        }
        const outcome = answer(entry.operation!.operationName, entry.operation!.variables);
        if (outcome instanceof Error) throw outcome;
        return outcome;
      }),
    );
    TestBed.configureTestingModule({
      providers: [
        ...provideLang(),
        provideApollo(),
        { provide: ItemResolutionApi, useClass: ApolloItemResolutionApi },
        { provide: ToastController, useValue: { create: toast } },
        {
          provide: AuthenticationService,
          useValue: { accessToken: () => 'access-token', renew: async () => 'rejected' },
        },
      ],
    });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    return TestBed.inject(ItemResolutionApi);
  }

  beforeEach(() => {
    toast.mockClear();
    answer = server;
  });
  afterEach(() => vi.unstubAllGlobals());

  describe('the list', () => {
    it('reads the items in the ERROR state, a page at a time', async () => {
      const api = await setup();

      const first = await api.listPage({ after: null, limit: 20 });
      expect(first.hasMore).toBe(true);
      expect(first.items).toHaveLength(20);

      const page = await api.listPage({ after: 119, limit: 20 });

      expect(page.hasMore).toBe(true);
      expect(page.items.map((item) => item.id)).toEqual(
        Array.from({ length: 20 }, (_, index) => `id-${index + 20}`),
      );
      expect(page.items[1]).toEqual({ id: 'id-21', code: 'ITEM-21', channel: 'WEB', rowId: 121 });
      expect((await api.listPage({ after: 139, limit: 20 })).hasMore).toBe(false);

      const statements = sent
        .filter((s) => s.operation?.operationName === 'FixtureItemResolutionPaginate')
        .map((s) => s.operation!.variables['query']);
      expect(statements[0].where).toEqual({ stateId: { eq: ERROR_STATE_ID } });
      const statement = statements[1];
      expect(statement.where).toEqual({
        stateId: { eq: ERROR_STATE_ID },
        rowId: { gt: 119 },
      });
      expect(statement).toMatchObject({ limit: 20 });
      expect(statement.offset).toBeUndefined();
      expect(statement.order).toEqual([{ field: 'rowId', dir: 'asc' }]);
    });

    it('finds the ERROR state by its code, in the machine of the item, and only once', async () => {
      const api = await setup();

      await api.listPage({ after: null, limit: 20 });
      await api.listPage({ after: 119, limit: 20 });

      const lookups = sent.filter(
        (s) => s.operation?.operationName === 'FixtureItemResolutionErrorState',
      );
      expect(lookups).toHaveLength(1);
      expect(lookups[0].operation!.variables['query'].where).toEqual({
        code: { eq: 'ERROR' },
        machine: { entityType: { eq: 'FixtureStatefulItem' }, field: { eq: 'stateId' } },
      });
    });

    it('fails, so the page can offer a retry, when the connection is lost', async () => {
      const api = await setup();
      answer = () => new TypeError('Failed to fetch');

      await expect(api.listPage({ after: null, limit: 20 })).rejects.toThrow();
    });

    it('fails when the server has no ERROR state', async () => {
      const api = await setup();
      answer = (operation) =>
        operation === 'FixtureItemResolutionErrorState'
          ? json({ data: { automationFindStateMachineState: null } })
          : server(operation, {});

      await expect(api.listPage({ after: null, limit: 20 })).rejects.toThrow();
    });

    it('fails when the server rejects the read', async () => {
      const api = await setup();
      answer = () =>
        json({
          data: null,
          errors: [{ message: 'Forbidden', extensions: { originalError: { statusCode: 403 } } }],
        });

      await expect(api.listPage({ after: null, limit: 20 })).rejects.toThrow();
    });
  });

  describe('one item', () => {
    it('says whether it is still in ERROR', async () => {
      const api = await setup();

      expect(await api.find('id-3')).toEqual({
        id: 'id-3',
        code: 'ITEM-3',
        channel: 'WEB',
        inError: true,
      });
    });

    it('says it is no longer in ERROR when its state is another one', async () => {
      const api = await setup();
      answer = (operation, variables) =>
        operation === 'FixtureItemResolutionFind'
          ? json({ data: { fixtureFindStatefulItemById: { ...row(3), stateId: 'ready-state' } } })
          : server(operation, variables);

      expect((await api.find('id-3'))?.inError).toBe(false);
    });

    it('answers null when the item does not exist', async () => {
      const api = await setup();

      expect(await api.find('zzz')).toBeNull();
    });
  });

  describe('resolving', () => {
    const photo = new File(['jpeg-bytes'], 'photo.jpg', { type: 'image/jpeg' });

    it('sends a multipart request with the photo as a file, never a state', async () => {
      const api = await setup();

      const outcome = await api.resolve({ id: 'id-3', quantity: 5, photo });

      expect(outcome).toEqual({ kind: 'resolved' });
      const request = sent.find(
        (s) => s.operation?.operationName === 'FixtureItemResolutionResolve',
      )!;
      const body = request.body as FormData;
      expect(body).toBeInstanceOf(FormData);
      expect(request.operation!.variables).toEqual({
        payload: { id: 'id-3', quantity: 5, photo: null },
      });
      const map = JSON.parse(body.get('map') as string) as Record<string, string[]>;
      expect(Object.values(map)).toEqual([['variables.payload.photo']]);
      const part = body.get(Object.keys(map)[0]) as File;
      expect(await part.text()).toBe('jpeg-bytes');
      expect(request.headers['apollo-require-preflight']).toBe('true');
      expect(request.headers['authorization']).toBe('Bearer access-token');
    });

    it('answers the server explanation when it refuses, translating the key it knows', async () => {
      const api = await setup();
      answer = () =>
        json({
          data: null,
          errors: [
            {
              message: 'Bad Request',
              extensions: {
                originalError: {
                  statusCode: 400,
                  translation: 'automation.error.stateMachineTransitionForbidden',
                  message: 'None of your roles is authorized to run this transition.',
                },
              },
            },
          ],
        });

      const outcome = await api.resolve({ id: 'id-3', quantity: 5, photo });

      expect(outcome).toEqual({
        kind: 'rejected',
        message: 'None of your roles is authorized to run this transition.',
      });
    });

    it('falls back to the message of the server for a key the application does not translate', async () => {
      const api = await setup();
      answer = () =>
        json({
          data: null,
          errors: [
            {
              message: 'Bad Request',
              extensions: {
                originalError: {
                  statusCode: 400,
                  translation: 'automation.error.somethingNew',
                  message: 'Something the server explains itself.',
                },
              },
            },
          ],
        });

      const outcome = await api.resolve({ id: 'id-3', quantity: 5, photo });

      expect(outcome).toEqual({
        kind: 'rejected',
        message: 'Something the server explains itself.',
      });
    });

    it('answers a plain message of the server as it is', async () => {
      const api = await setup();
      answer = () =>
        json({
          data: null,
          errors: [
            {
              message: 'Bad Request',
              extensions: {
                originalError: { statusCode: 400, message: 'The photo must be a JPEG.' },
              },
            },
          ],
        });

      expect(await api.resolve({ id: 'id-3', quantity: 5, photo })).toEqual({
        kind: 'rejected',
        message: 'The photo must be a JPEG.',
      });
    });

    it('answers offline when the request does not reach the server', async () => {
      const api = await setup();
      answer = () => new TypeError('Failed to fetch');

      expect(await api.resolve({ id: 'id-3', quantity: 5, photo })).toEqual({ kind: 'offline' });
    });

    it('does not blame the connection when a proxy answers with an HTTP error', async () => {
      const api = await setup();
      answer = () => new Response('Bad gateway', { status: 502 });

      const outcome = await api.resolve({ id: 'id-3', quantity: 5, photo });

      expect(outcome.kind).toBe('rejected');
    });

    it('leaves the explanation to the page: no toast for a failed resolution', async () => {
      const api = await setup();
      answer = () => new TypeError('Failed to fetch');

      await api.resolve({ id: 'id-3', quantity: 5, photo });

      expect(toast).not.toHaveBeenCalled();
    });
  });
});
