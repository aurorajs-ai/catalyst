/**
 * Integration spec for the Apollo link chain built by createAuroraGraphqlLinks: every operation
 * carries the cookie and the identity key and no token, and a session failure goes to the
 * `SessionRecoveryCoordinatorService` (resolved lazily) without a second send.
 */

import '@angular/compiler';
import { Injector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { ApolloLink } from '@apollo/client/core';
import {
  provideTransloco,
  TranslocoService,
  type Translation,
  type TranslocoLoader,
} from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { forkJoin, lastValueFrom, Observable, of } from 'rxjs';
import navigationEn from '../../../../public/i18n/navigation/en.json';
import navigationEs from '../../../../public/i18n/navigation/es.json';
import { BrowserSessionApi } from '../authentication/shared/browser-session.api';
import { LandingResolverService } from '../authentication/shared/landing-resolver.service';
import { SessionRecoveryCoordinatorService } from '../authentication/shared/session-recovery-coordinator.service';
import {
  SessionStore,
  type BrowserSessionState,
} from '../authentication/shared/session-store.service';
import { createAuroraGraphqlLinks } from './apollo.factory';
import type { GraphQLErrorHandler } from './graphql.types';
import { auroraGraphqlErrorHandlerFactory } from './handlers/aurora-graphql-error.handler';

/** ErrorLink reads `operation.client.queryManager` while it inspects a result. */
const MOCK_APOLLO_CLIENT = {
  queryManager: {
    incrementalHandler: {
      isIncrementalResult: (): boolean => false,
      extractErrors: (): undefined => undefined,
    },
  },
} as unknown as import('@apollo/client/core').ApolloClient;

const SIGNED_IN: BrowserSessionState = {
  isAuthenticated: true,
  accountId: 'operator-1',
  actorAccountId: null,
  identityKey: 'key-operator',
  expiresAt: '2030-01-01T00:00:00.000Z',
};

const document_ = (operation: 'query' | 'mutation', name: string) =>
  ({
    kind: 'Document',
    definitions: [
      {
        kind: 'OperationDefinition',
        operation,
        name: { kind: 'Name', value: name },
        selectionSet: {
          kind: 'SelectionSet',
          selections: [{ kind: 'Field', name: { kind: 'Name', value: name } }],
        },
      },
    ],
  }) as unknown as import('graphql').DocumentNode;

const DUMMY_QUERY = document_('query', 'dummy');
const DUMMY_MUTATION = document_('mutation', 'doIt');

/** The GraphQL shape of a refusal of the backend: HTTP 200, the exception body in `originalError`. */
const failure = (statusCode: number, error: string) =>
  ({
    errors: [
      {
        message: 'Refused',
        extensions: {
          originalError: { statusCode, error, error_description: 'Refused by the backend' },
        },
      },
    ],
  }) as import('@apollo/client/core').ApolloLink.Result;

/** Terminating link that records what reached the transport. */
function transport(result: () => import('@apollo/client/core').ApolloLink.Result) {
  const sent: Array<Record<string, any>> = [];
  const link = new ApolloLink(
    (operation) =>
      new Observable((observer) => {
        sent.push(operation.getContext());
        observer.next(result());
        observer.complete();
      }),
  );
  return { link, sent };
}

function executeLink(
  link: ApolloLink,
  query: import('graphql').DocumentNode,
  context: Record<string, unknown> = {},
): Promise<import('@apollo/client/core').ApolloLink.Result | null> {
  return new Promise((resolve, reject) => {
    let emitted: import('@apollo/client/core').ApolloLink.Result | null = null;
    ApolloLink.execute(
      link,
      { query, variables: {}, context },
      { client: MOCK_APOLLO_CLIENT },
    ).subscribe({
      next: (result) => (emitted = result),
      error: (err: unknown) => reject(err as Error),
      complete: () => resolve(emitted),
    });
  });
}

function makeErrorHandler() {
  return {
    handleGraphQLErrors: vi.fn(),
    handleNetworkError: vi.fn(),
  } satisfies GraphQLErrorHandler;
}

/** A REAL coordinator over a real store; only the backend read and the navigation are doubles. */
function wireSession(initial: BrowserSessionState = SIGNED_IN) {
  const state = vi.fn(() => of({ ...SIGNED_IN, identityKey: 'key-operator-2' }));
  const apply = vi.fn();
  const injector = Injector.create({
    providers: [
      SessionStore,
      SessionRecoveryCoordinatorService,
      { provide: BrowserSessionApi, useValue: { state } },
      { provide: LandingResolverService, useValue: { apply } },
      { provide: Router, useValue: { url: '/iam/accounts' } },
      { provide: TranslocoService, useValue: { translate: (key: string) => key } },
    ],
  });
  const store = injector.get(SessionStore);
  store.set(initial);
  return { injector, store, state, apply };
}

function build(
  httpLink: ApolloLink,
  session: ReturnType<typeof wireSession> = wireSession(),
  errorHandler = makeErrorHandler(),
) {
  const link = createAuroraGraphqlLinks({
    translocoService: { translate: (key: string) => key } as unknown as TranslocoService,
    errorHandler,
    sessionStore: session.store,
    injector: session.injector,
    httpLink,
  });
  return { link, errorHandler, ...session };
}

let assignedHref: string;
let toastInfo: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  sessionStorage.clear();
  assignedHref = '';
  vi.stubGlobal('location', {
    get href() {
      return assignedHref;
    },
    set href(value: string) {
      assignedHref = value;
    },
  });
  toastInfo = vi.spyOn(toast, 'info').mockImplementation(() => undefined as never);
});

afterEach(() => {
  toastInfo.mockRestore();
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

describe('createAuroraGraphqlLinks — what every operation carries', () => {
  it.each([
    ['query', DUMMY_QUERY],
    ['mutation', DUMMY_MUTATION],
  ])('sends a %s with credentials, the identity key and no Authorization', async (_, query) => {
    const { link: http, sent } = transport(() => ({ data: {} }));
    const { link } = build(http);

    await executeLink(link, query);

    expect(sent[0]['credentials']).toBe('include');
    expect(sent[0]['headers']['X-Aurora-Session']).toBe('key-operator');
    expect(sent[0]['headers']['X-Timezone']).toBeTruthy();
    expect(Object.keys(sent[0]['headers']).map((k) => k.toLowerCase())).not.toContain(
      'authorization',
    );
  });

  it('reads the key at the time of each request and keeps the headers of the operation', async () => {
    const { link: http, sent } = transport(() => ({ data: {} }));
    const { link, store } = build(http);

    await executeLink(link, DUMMY_QUERY);
    store.set({ ...SIGNED_IN, identityKey: 'key-operator-2' });
    await executeLink(link, DUMMY_QUERY, { headers: { 'Content-Language': 'es' } });

    expect(sent[1]['headers']['X-Aurora-Session']).toBe('key-operator-2');
    expect(sent[1]['headers']['Content-Language']).toBe('es');
  });

  it('sends no key header without a session', async () => {
    const { link: http, sent } = transport(() => ({ data: {} }));
    const { link, store } = build(http);
    store.clear();

    await executeLink(link, DUMMY_QUERY);

    expect(sent[0]['headers']).not.toHaveProperty('X-Aurora-Session');
  });
});

describe('createAuroraGraphqlLinks — session failures', () => {
  it.each([
    [401, 'invalid_token', 'navigation.Session.ExpiredNotice'],
    [409, 'session_identity_changed', 'navigation.Session.IdentityChangedNotice'],
    [503, 'session_unavailable', 'navigation.Session.UnavailableNotice'],
  ])(
    '%i %s: sends the mutation once, hands the error to its caller and gives one notice',
    async (statusCode, code, notice) => {
      const { link: http, sent } = transport(() => failure(statusCode, code));
      const { link, errorHandler } = build(http);

      const result = await executeLink(link, DUMMY_MUTATION);
      await new Promise((resolve) => setTimeout(resolve));

      expect(sent).toHaveLength(1);
      expect(result?.errors).toHaveLength(1);
      expect(toastInfo.mock.calls.map((call: unknown[]) => call[0])).toEqual([notice]);
      expect(errorHandler.handleGraphQLErrors).not.toHaveBeenCalled();
    },
  );

  it('401: concurrent operations give one notice, clear the state and start the sign-in', async () => {
    const { link: http, sent } = transport(() => failure(401, 'invalid_token'));
    const { link, store } = build(http);

    await Promise.all([
      executeLink(link, DUMMY_QUERY),
      executeLink(link, DUMMY_QUERY),
      executeLink(link, DUMMY_MUTATION),
    ]);

    expect(sent).toHaveLength(3);
    expect(toastInfo).toHaveBeenCalledTimes(1);
    expect(store.authenticated()).toBe(false);
    expect(sessionStorage.getItem('redirectURL')).toBe('/iam/accounts');
    expect(assignedHref).toContain('/auth/login');
  });

  it('409: concurrent operations read the state once and reload once', async () => {
    const { link: http, sent } = transport(() => failure(409, 'session_identity_changed'));
    const { link, state, apply } = build(http);

    await Promise.all([executeLink(link, DUMMY_QUERY), executeLink(link, DUMMY_MUTATION)]);
    await new Promise((resolve) => setTimeout(resolve));

    expect(sent).toHaveLength(2);
    expect(state).toHaveBeenCalledTimes(1);
    expect(apply).toHaveBeenCalledTimes(1);
    expect(toastInfo).toHaveBeenCalledTimes(1);
  });

  it('503: keeps the user signed in on the same page', async () => {
    const { link: http } = transport(() => failure(503, 'session_unavailable'));
    const { link, store } = build(http);

    await executeLink(link, DUMMY_QUERY);

    expect(store.authenticated()).toBe(true);
    expect(assignedHref).toBe('');
  });

  it('a permission 403 is not a session failure', async () => {
    const { link: http } = transport(() => failure(403, 'Forbidden'));
    const { link, errorHandler, store } = build(http);

    await executeLink(link, DUMMY_QUERY);

    expect(errorHandler.handleGraphQLErrors).toHaveBeenCalledOnce();
    expect(toastInfo).not.toHaveBeenCalled();
    expect(store.authenticated()).toBe(true);
  });

  it('does not resolve the coordinator when the chain is built or an operation succeeds', async () => {
    const { link: http } = transport(() => ({ data: {} }));
    const session = wireSession();
    const get = vi.spyOn(session.injector, 'get');
    const { link } = build(http, session);

    await executeLink(link, DUMMY_QUERY);

    expect(get).not.toHaveBeenCalledWith(SessionRecoveryCoordinatorService);
  });
});

describe('refused impersonation → translated toast (navigation scope)', () => {
  class ShippedCatalogLoader implements TranslocoLoader {
    getTranslation(path: string): Observable<Translation> {
      const catalogs: Record<string, Translation> = {
        en: {},
        es: {},
        'navigation/en': navigationEn as unknown as Translation,
        'navigation/es': navigationEs as unknown as Translation,
      };
      return of(catalogs[path] ?? {});
    }
  }

  async function bootstrapTranslocoLikeTheApp(lang: 'en' | 'es'): Promise<TranslocoService> {
    TestBed.configureTestingModule({
      providers: [
        provideTransloco({
          config: {
            availableLangs: ['en', 'es'],
            defaultLang: lang,
            fallbackLang: lang,
            reRenderOnLangChange: true,
            prodMode: false,
            scopes: { keepCasing: true },
          },
          loader: ShippedCatalogLoader,
        }),
      ],
    });

    const transloco = TestBed.inject(TranslocoService);
    await lastValueFrom(forkJoin([transloco.load(lang), transloco.load(`navigation/${lang}`)]));
    return transloco;
  }

  function refusalLink(translation: string, message: string): ApolloLink {
    return new ApolloLink(
      () =>
        new Observable((observer) => {
          observer.next({
            errors: [
              {
                message: 'Forbidden',
                extensions: { originalError: { statusCode: 403, message, translation } },
              },
            ],
          } as import('@apollo/client/core').ApolloLink.Result);
          observer.complete();
        }),
    );
  }

  const REFUSAL_KEYS = Object.keys(navigationEn.Impersonation.Errors);

  let toastError: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    TestBed.resetTestingModule();
    toastError = vi.spyOn(toast, 'error').mockImplementation(() => undefined as never);
  });

  afterEach(() => {
    toastError.mockRestore();
  });

  it('shows the TRANSLATED refusal — not the raw key, not "undefined" — for a payload the backend veto produces', async () => {
    const transloco = await bootstrapTranslocoLikeTheApp('en');
    const errorHandler = TestBed.runInInjectionContext(() => auroraGraphqlErrorHandlerFactory());
    const { injector, store } = wireSession();

    const link = createAuroraGraphqlLinks({
      translocoService: transloco,
      errorHandler,
      sessionStore: store,
      injector,
      httpLink: refusalLink(
        'navigation.Impersonation.Errors.TargetPrivileged',
        'The target account is privileged',
      ),
    });

    await executeLink(link, DUMMY_QUERY);

    const shown = toastError.mock.calls[0]?.[0];
    expect(shown).toBe(navigationEn.Impersonation.Errors.TargetPrivileged);
    expect(shown).not.toBe('navigation.Impersonation.Errors.TargetPrivileged');
    expect(String(shown)).not.toContain('undefined');
    expect(shown).not.toBe('The target account is privileged');
  });

  it.each(['en', 'es'] as const)(
    'resolves every impersonation refusal key in %s through the eagerly loaded navigation scope',
    async (lang) => {
      const transloco = await bootstrapTranslocoLikeTheApp(lang);

      expect(REFUSAL_KEYS.length).toBeGreaterThan(0);
      for (const key of REFUSAL_KEYS) {
        const fullKey = `navigation.Impersonation.Errors.${key}`;
        const translated = transloco.translate(fullKey);

        expect(translated).not.toBe(fullKey);
        expect(typeof translated).toBe('string');
        expect((translated as string).length).toBeGreaterThan(0);
      }
    },
  );

  it('depends on the eager scope load: the same key does NOT resolve before it', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideTransloco({
          config: {
            availableLangs: ['en', 'es'],
            defaultLang: 'en',
            fallbackLang: 'en',
            prodMode: false,
            scopes: { keepCasing: true },
          },
          loader: ShippedCatalogLoader,
        }),
      ],
    });
    const transloco = TestBed.inject(TranslocoService);
    await lastValueFrom(transloco.load('en'));

    const fullKey = 'navigation.Impersonation.Errors.TargetPrivileged';
    expect(transloco.translate(fullKey)).toBe(fullKey);

    await lastValueFrom(transloco.load('navigation/en'));
    expect(transloco.translate(fullKey)).toBe(navigationEn.Impersonation.Errors.TargetPrivileged);
  });
});

describe('createAuroraGraphqlLinks — other errors keep their normal handling', () => {
  const answer = (originalError: Record<string, unknown>) =>
    transport(
      () =>
        ({
          errors: [{ message: 'Refused', extensions: { originalError } }],
        }) as import('@apollo/client/core').ApolloLink.Result,
    ).link;

  it('calls handleGraphQLErrors for a domain error', async () => {
    const { link, errorHandler } = build(
      answer({ statusCode: 500, message: 'Internal server error', translation: 'errors.internal' }),
    );

    await executeLink(link, DUMMY_QUERY);

    expect(errorHandler.handleGraphQLErrors).toHaveBeenCalledOnce();
  });

  it('classifies by the error code, never by the message of a 401', async () => {
    const { link, store } = build(
      answer({ statusCode: 401, message: 'OAuthAccessToken not allowed for this operation' }),
    );

    await executeLink(link, DUMMY_QUERY);

    expect(store.authenticated()).toBe(true);
    expect(toastInfo).not.toHaveBeenCalled();
  });

  it('suppresses the toast of a code listed in skipGlobalErrors', async () => {
    const { link, errorHandler } = build(answer({ statusCode: 400, error: 'invalid_grant' }));

    await executeLink(link, DUMMY_QUERY, { skipGlobalErrors: ['invalid_grant'] });

    expect(errorHandler.handleGraphQLErrors).not.toHaveBeenCalled();
  });

  it('calls handleNetworkError for network-level errors', async () => {
    const offline = new ApolloLink(
      () => new Observable((observer) => observer.error(new Error('Network failure'))),
    );
    const { link, errorHandler } = build(offline);

    await expect(executeLink(link, DUMMY_QUERY)).rejects.toThrow('Network failure');
    expect(errorHandler.handleNetworkError).toHaveBeenCalledOnce();
  });
});
