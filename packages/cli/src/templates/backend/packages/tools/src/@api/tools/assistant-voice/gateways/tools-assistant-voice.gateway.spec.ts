import { ToolsAssistantVoiceService } from '@app/tools/assistant-voice/application/index.js';
import { ToolsAssistantVoiceError } from '@app/tools/assistant-voice/domain/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import {
  ACCESS_TOKEN_STATE_READER,
  ACCOUNT_LOADER,
  BROWSER_SESSION_RESOLVER,
  HUB_SESSION_MANAGER,
} from '@aurora/modules/authentication/domain/ports/index.js';
import {
  AccessTokenLivenessService,
  AudienceConfinementService,
  BrowserSessionCredentialService,
} from '@aurora/modules/authentication/infrastructure/strategies/index.js';
import { RequestContext } from '@aurorajs.dev/core-back';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { HttpException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import type { Mock } from 'vitest';
import {
  MAX_VOICE_CONTEXT_BYTES,
  MAX_VOICE_PHRASE_BYTES,
  MAX_VOICE_PHRASE_SECONDS,
  ToolsAssistantVoiceGateway,
  type ToolsAssistantVoiceSocket,
} from './tools-assistant-voice.gateway.js';

const ACCOUNT_ID = 'account-1';
const TOKEN_ID = 'jti-1';
const USERNAME = 'maria.lopez';
const CONVERSATION_ID = '0b9a5f4e-2f3c-4a3f-8d4e-9a1f1c2d3e4f';
const FORM = { formId: 'billing.invoice', mode: 'new', fields: [] };
const SCREEN = { screenId: 'billing.invoice' };
const ASK = 'tools.assistant.ask';
const MCP_URL = 'https://erp.example/mcp';
const APP_ORIGIN = 'https://app.example';

describe('ToolsAssistantVoiceGateway', () => {
  let gateway: ToolsAssistantVoiceGateway;
  const hubSessionManager = { verifyAccessToken: vi.fn() };
  const accessTokenStateReader = { findById: vi.fn() };
  const accountLoader = { loadById: vi.fn() };
  const cache = { get: vi.fn(), set: vi.fn() };
  const voiceService = { runTurn: vi.fn() };
  const sessionResolver = { hasSessionCookie: vi.fn(), resolve: vi.fn() };
  let env: Record<string, string>;
  const keyValueConfig = { getKeyValue: vi.fn() };
  let keyValues: Record<string, unknown>;
  let permissions: string[];

  const liveRow = (overrides: Record<string, unknown> = {}) => ({
    accountId: ACCOUNT_ID,
    isRevoked: false,
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
    ...overrides,
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    env = {
      OAUTH_STRATEGY: 'local-provider',
      MCP_RESOURCE_URL: MCP_URL,
      APP_CORS_ORIGIN: `${APP_ORIGIN}, https://other.example`,
    };
    voiceService.runTurn.mockReset();
    cache.get.mockResolvedValue(undefined);
    keyValues = {
      'tools.assistant.isEnabled': true,
      'tools.assistant.isPushToTalkEnabled': true,
      'tools.assistant.isHandsFreeEnabled': false,
    };
    permissions = [ASK];
    keyValueConfig.getKeyValue.mockImplementation(async (key: string) => keyValues[key] ?? null);
    hubSessionManager.verifyAccessToken.mockReturnValue({
      jti: TOKEN_ID,
      accountId: ACCOUNT_ID,
      actorId: null,
    });
    accessTokenStateReader.findById.mockResolvedValue(liveRow());
    accountLoader.loadById.mockImplementation(async () => ({
      id: ACCOUNT_ID,
      username: USERNAME,
      roles: [{ id: 'role-1' }, { id: 'role-2' }],
      isActive: true,
      dTenants: ['tenant-1', 'tenant-2'],
      impersonatedBy: null,
      dPermissions: { all: permissions },
    }));

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsAssistantVoiceGateway,
        // The REAL liveness service runs over fakes, so revoked/inactive cases exercise the check
        // the HTTP guard applies, not a mock of it.
        AccessTokenLivenessService,
        AudienceConfinementService,
        BrowserSessionCredentialService,
        { provide: ConfigService, useValue: { get: (key: string) => env[key] } },
        { provide: BROWSER_SESSION_RESOLVER, useValue: sessionResolver },
        { provide: HUB_SESSION_MANAGER, useValue: hubSessionManager },
        { provide: ACCESS_TOKEN_STATE_READER, useValue: accessTokenStateReader },
        { provide: ACCOUNT_LOADER, useValue: accountLoader },
        { provide: CACHE_MANAGER, useValue: cache },
        { provide: ToolsAssistantVoiceService, useValue: voiceService },
        { provide: ToolsKeyValueConfigService, useValue: keyValueConfig },
      ],
    }).compile();

    gateway = moduleRef.get(ToolsAssistantVoiceGateway);
  });

  type Client = Omit<ToolsAssistantVoiceSocket, 'emit' | 'disconnect'> & {
    emit: Mock;
    disconnect: Mock;
  };

  function buildClient(
    overrides: Partial<{ auth: Record<string, unknown>; headers: Record<string, unknown> }> = {},
  ): Client {
    return {
      id: 'socket-1',
      handshake: {
        auth: overrides.auth ?? { token: 'good-token' },
        headers: overrides.headers ?? {},
      },
      data: {},
      emit: vi.fn(),
      disconnect: vi.fn(),
    };
  }

  async function handshake(client: Client): Promise<ReturnType<typeof vi.fn>> {
    const use = vi.fn();
    gateway.afterInit({ use });
    expect(use).toHaveBeenCalledTimes(1);
    const next = vi.fn();
    await use.mock.calls[0][0](client, next);
    return next;
  }

  async function openSession(): Promise<Client> {
    const client = buildClient();
    const next = await handshake(client);
    expect(next).toHaveBeenCalledWith();
    return client;
  }

  const pcm = (bytes: number) => new Uint8Array(bytes);
  const phrase = (overrides: Record<string, unknown> = {}) => ({
    audio: pcm(320),
    lang: 'es',
    conversationId: CONVERSATION_ID,
    route: '/billing/invoice',
    form: FORM,
    screen: SCREEN,
    ...overrides,
  });
  const emitted = (client: Client) => client.emit.mock.calls.map(([event]) => event);
  const errorCodes = (client: Client) =>
    client.emit.mock.calls
      .filter(([event]) => event === 'voice:error')
      .map(([, payload]) => payload.code);

  describe('gateway options', () => {
    it('limits a socket message to the phrase bound, the context bound and framing headroom', () => {
      expect(MAX_VOICE_PHRASE_SECONDS).toBe(30);
      expect(MAX_VOICE_PHRASE_BYTES).toBe(960_000);
      const options = Reflect.getMetadata('websockets:gateway_options', ToolsAssistantVoiceGateway);
      expect(options.namespace).toBe('/tools-assistant-voice');
      expect(options.maxHttpBufferSize).toBeGreaterThan(
        MAX_VOICE_PHRASE_BYTES + MAX_VOICE_CONTEXT_BYTES,
      );
      expect(options.maxHttpBufferSize).toBeLessThanOrEqual(
        MAX_VOICE_PHRASE_BYTES + MAX_VOICE_CONTEXT_BYTES + 64 * 1024,
      );
    });
  });

  describe('handshake', () => {
    it('refuses with unauthorized when no token is present', async () => {
      const client = buildClient({ auth: {} });
      const next = await handshake(client);

      expect(hubSessionManager.verifyAccessToken).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledWith(expect.objectContaining({ message: 'unauthorized' }));
      expect(client.data.accountId).toBeUndefined();
    });

    it('refuses with unauthorized when the token fails verification', async () => {
      hubSessionManager.verifyAccessToken.mockReturnValue(null);
      const client = buildClient();
      const next = await handshake(client);

      expect(hubSessionManager.verifyAccessToken).toHaveBeenCalledWith('good-token');
      expect(accessTokenStateReader.findById).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledWith(expect.objectContaining({ message: 'unauthorized' }));
    });

    it('accepts a live token from handshake.auth.token and stores account and token ids', async () => {
      const client = buildClient();
      const next = await handshake(client);

      expect(accessTokenStateReader.findById).toHaveBeenCalledWith(TOKEN_ID);
      expect(client.data).toMatchObject({ accountId: ACCOUNT_ID, tokenId: TOKEN_ID });
      expect(next).toHaveBeenCalledWith();
    });

    it('refuses a token issued to the MCP resource: it is not valid for a WebSocket handshake', async () => {
      hubSessionManager.verifyAccessToken.mockReturnValue({
        jti: TOKEN_ID,
        accountId: ACCOUNT_ID,
        audience: MCP_URL,
        actorId: null,
      });
      const client = buildClient();
      const next = await handshake(client);

      expect(next).toHaveBeenCalledWith(expect.objectContaining({ message: 'unauthorized' }));
      expect(client.data.accountId).toBeUndefined();
    });

    it('accepts a live token from the Authorization Bearer header', async () => {
      const client = buildClient({ auth: {}, headers: { authorization: 'Bearer header-token' } });
      const next = await handshake(client);

      expect(hubSessionManager.verifyAccessToken).toHaveBeenCalledWith('header-token');
      expect(next).toHaveBeenCalledWith();
    });

    it.each([
      [
        'revoked',
        () => accessTokenStateReader.findById.mockResolvedValue(liveRow({ isRevoked: true })),
      ],
      ['unknown', () => accessTokenStateReader.findById.mockResolvedValue(null)],
      [
        'of an inactive account',
        () =>
          accountLoader.loadById.mockResolvedValue({
            id: ACCOUNT_ID,
            isActive: false,
            dPermissions: { all: [ASK] },
          }),
      ],
      [
        'unverifiable (state reader down)',
        () => accessTokenStateReader.findById.mockRejectedValue(new Error('db down')),
      ],
    ])('refuses with unauthorized a token that is %s', async (_label, arrange) => {
      arrange();
      const client = buildClient();
      const next = await handshake(client);

      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith(expect.objectContaining({ message: 'unauthorized' }));
      expect(client.data.accountId).toBeUndefined();
    });

    it('refuses an account without tools.assistant.ask', async () => {
      permissions = ['tools.assistant.something-else'];
      const client = buildClient();
      const next = await handshake(client);

      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith(expect.any(Error));
      expect(client.data.accountId).toBeUndefined();
    });

    it.each([[false], [null], ['yes'], [1]])(
      'refuses when tools.assistant.isEnabled is %j',
      async (value) => {
        keyValues['tools.assistant.isEnabled'] = value;
        const client = buildClient();
        const next = await handshake(client);

        expect(next).toHaveBeenCalledWith(expect.any(Error));
        expect(client.data.accountId).toBeUndefined();
      },
    );

    it.each([
      [false, false],
      [null, 'yes'],
      [1, undefined],
    ])('refuses when both mode keys are not true (%j, %j)', async (push, handsFree) => {
      keyValues['tools.assistant.isPushToTalkEnabled'] = push;
      keyValues['tools.assistant.isHandsFreeEnabled'] = handsFree;
      const client = buildClient();
      const next = await handshake(client);

      expect(next).toHaveBeenCalledWith(expect.any(Error));
      expect(client.data.accountId).toBeUndefined();
    });

    it('accepts with only the hands-free mode enabled', async () => {
      keyValues['tools.assistant.isPushToTalkEnabled'] = false;
      keyValues['tools.assistant.isHandsFreeEnabled'] = true;
      const next = await handshake(buildClient());

      expect(next).toHaveBeenCalledWith();
    });

    it('refuses (fail closed) when the key-value read fails', async () => {
      keyValueConfig.getKeyValue.mockRejectedValue(new Error('db down'));
      const client = buildClient();
      const next = await handshake(client);

      expect(next).toHaveBeenCalledWith(expect.any(Error));
      expect(client.data.accountId).toBeUndefined();
    });
  });

  describe('browser session cookie', () => {
    let cookie: string;
    let identityKey: string;
    let session: { accessToken: string; identityKey: string };

    const resolved = () => ({
      kind: 'resolved' as const,
      session: { ...session, accountId: ACCOUNT_ID },
    });

    /** The fake issuer: each token names one access-token row. */
    let rows: Map<string, Record<string, unknown>>;
    let jtiByToken: Map<string, string>;
    const issueToken = (jti: string): string => {
      const token = randomUUID();
      jtiByToken.set(token, jti);
      rows.set(jti, liveRow());
      return token;
    };
    /** A renewal revokes the previous access token at once. */
    const rotate = (): void => {
      rows.set(jtiByToken.get(session.accessToken)!, liveRow({ isRevoked: true }));
      session = { ...session, accessToken: issueToken(randomUUID()) };
    };

    beforeEach(() => {
      cookie = `aurora-session=${randomUUID()}`;
      identityKey = randomUUID();
      rows = new Map();
      jtiByToken = new Map();
      hubSessionManager.verifyAccessToken.mockImplementation((token: string) => {
        const jti = jtiByToken.get(token);
        return jti ? { jti, accountId: ACCOUNT_ID, actorId: null } : null;
      });
      accessTokenStateReader.findById.mockImplementation(async (jti: string) => rows.get(jti));
      session = { accessToken: issueToken(randomUUID()), identityKey };
      sessionResolver.hasSessionCookie.mockImplementation((req) => Boolean(req.headers.cookie));
      sessionResolver.resolve.mockImplementation(async () => resolved());
    });

    const cookieClient = (
      overrides: { auth?: Record<string, unknown>; headers?: Record<string, unknown> } = {},
    ): Client =>
      buildClient({
        auth: overrides.auth ?? { identityKey },
        headers: overrides.headers ?? { cookie, origin: APP_ORIGIN },
      });

    const openCookieSession = async (): Promise<Client> => {
      const client = cookieClient();
      expect(await handshake(client)).toHaveBeenCalledWith();
      return client;
    };

    const expectRefused = (client: Client, next: ReturnType<typeof vi.fn>): void => {
      expect(next).toHaveBeenCalledTimes(1);
      expect(next.mock.calls[0][0].message).toBe('unauthorized');
      expect(next.mock.calls[0][0].data).toBeUndefined();
      expect(client.data.accountId).toBeUndefined();
    };

    const expectEnded = (client: Client, reason = 'unauthorized'): void => {
      expect(client.emit.mock.calls).toEqual([['voice:session-ended', { reason }]]);
      expect(client.disconnect).toHaveBeenCalled();
      expect(voiceService.runTurn).not.toHaveBeenCalled();
    };

    it('accepts the cookie of a live session with an allowed origin and the identity key', async () => {
      const client = cookieClient();

      const next = await handshake(client);

      expect(next).toHaveBeenCalledWith();
      expect(client.data).toEqual({ accountId: ACCOUNT_ID, identityKey });
    });

    it.each([
      ['no Origin', () => ({ headers: { cookie } })],
      ['another origin', () => ({ headers: { cookie, origin: 'https://evil.example' } })],
      ['no identity key', () => ({ auth: {} })],
    ])('refuses %s without reading the session', async (_label, overrides) => {
      const client = cookieClient(overrides());

      const next = await handshake(client);

      expectRefused(client, next);
      expect(sessionResolver.resolve).not.toHaveBeenCalled();
    });

    it('refuses the key of another identity', async () => {
      const client = cookieClient({ auth: { identityKey: randomUUID() } });

      expectRefused(client, await handshake(client));
    });

    it.each(['ended', 'unavailable', 'none'])(
      'refuses a session that resolves as %s',
      async (kind) => {
        sessionResolver.resolve.mockResolvedValue({ kind, expiredCookie: null });
        const client = cookieClient();

        expectRefused(client, await handshake(client));
      },
    );

    it('logs the cause of a refusal without the cookie, the key or the token', async () => {
      const warn = vi.spyOn(Logger.prototype, 'warn');
      const wrongKey = randomUUID();

      await handshake(cookieClient({ auth: { identityKey: wrongKey } }));

      const logged = JSON.stringify(warn.mock.calls);
      expect(logged).toContain('identity key');
      for (const secret of [cookie.split('=')[1], wrongKey, identityKey, session.accessToken]) {
        expect(logged).not.toContain(secret);
      }
    });

    it('ignores the cookie when OAUTH_STRATEGY is none', async () => {
      env.OAUTH_STRATEGY = 'none';
      const client = cookieClient();

      expectRefused(client, await handshake(client));
      expect(sessionResolver.resolve).not.toHaveBeenCalled();
    });

    it('reads no session when the request carries no session cookie', async () => {
      sessionResolver.hasSessionCookie.mockReturnValue(false);
      const client = cookieClient();

      expectRefused(client, await handshake(client));
      expect(sessionResolver.resolve).not.toHaveBeenCalled();
    });

    it('resolves the session inside an open request context, which a renewal audits into', async () => {
      const ids: string[] = [];
      sessionResolver.resolve.mockImplementation(async () => {
        await Promise.resolve();
        ids.push(RequestContext.correlationId);
        return resolved();
      });

      const client = await openCookieSession();
      await gateway.onPhrase(client, phrase());

      expect(ids).toHaveLength(2);
    });

    it('lets an invalid token win over a live cookie', async () => {
      const client = cookieClient({ auth: { token: 'not-a-token', identityKey } });

      expectRefused(client, await handshake(client));
      expect(sessionResolver.resolve).not.toHaveBeenCalled();
    });

    it.each([['Bearer not-a-token'], ['Basic abc']])(
      'lets the header "%s" win over a live cookie',
      async (authorization) => {
        const client = cookieClient({
          headers: { cookie, origin: APP_ORIGIN, authorization },
        });

        expectRefused(client, await handshake(client));
        expect(sessionResolver.resolve).not.toHaveBeenCalled();
      },
    );

    it('needs no origin for a valid token sent beside the cookie', async () => {
      const client = cookieClient({
        auth: { token: session.accessToken },
        headers: { cookie },
      });

      expect(await handshake(client)).toHaveBeenCalledWith();
      expect(sessionResolver.resolve).not.toHaveBeenCalled();
    });

    it('processes a message after the tokens of the session were renewed', async () => {
      const client = await openCookieSession();
      rotate();

      await gateway.onPhrase(client, phrase());

      expect(voiceService.runTurn).toHaveBeenCalledTimes(1);
      expect(client.disconnect).not.toHaveBeenCalled();
    });

    it('resolves once more when a parallel rotation revoked the token it had read', async () => {
      const client = await openCookieSession();
      const stale = resolved();
      rotate();
      sessionResolver.resolve.mockClear();
      sessionResolver.resolve.mockResolvedValueOnce(stale);

      await gateway.onPhrase(client, phrase());

      expect(voiceService.runTurn).toHaveBeenCalledTimes(1);
      expect(sessionResolver.resolve).toHaveBeenCalledTimes(2);
      expect(sessionResolver.resolve.mock.calls[1][1]).toBe(stale.session.accessToken);
    });

    const messages: [string, (client: Client) => Promise<void>][] = [
      ['voice:phrase', (client) => gateway.onPhrase(client, phrase())],
      ['voice:cancel-speech', (client) => gateway.onCancelSpeech(client)],
    ];

    it.each(messages)('%s: a new identity key ends the voice session', async (_event, send) => {
      const client = await openCookieSession();
      session = { ...session, identityKey: randomUUID() };

      await send(client);

      expectEnded(client);
    });

    it.each(messages)('%s: an ended session ends the voice session', async (_event, send) => {
      const client = await openCookieSession();
      sessionResolver.resolve.mockResolvedValue({ kind: 'ended', expiredCookie: null });

      await send(client);

      expectEnded(client);
    });

    it('ends the voice session when the refused token is the only one the session has', async () => {
      const client = await openCookieSession();
      rows.set(jtiByToken.get(session.accessToken)!, liveRow({ isRevoked: true }));

      await gateway.onPhrase(client, phrase());

      expectEnded(client);
    });

    it('ends the voice session as unavailable when a due renewal cannot run', async () => {
      const client = await openCookieSession();
      sessionResolver.resolve.mockResolvedValue({ kind: 'unavailable' });

      await gateway.onPhrase(client, phrase());

      expectEnded(client, 'unavailable');
    });

    it('checks the permission of the account on each message', async () => {
      const client = await openCookieSession();
      permissions = [];

      await gateway.onPhrase(client, phrase());

      expectEnded(client);
    });
  });

  describe('per-message re-assertion', () => {
    const messages: [string, (client: Client) => Promise<void>][] = [
      ['voice:phrase', (client) => gateway.onPhrase(client, phrase())],
      ['voice:cancel-speech', (client) => gateway.onCancelSpeech(client)],
    ];

    it.each(messages)(
      '%s: a token revoked mid-session ends the session and calls no provider',
      async (_event, send) => {
        const client = await openSession();
        accessTokenStateReader.findById.mockResolvedValue(liveRow({ isRevoked: true }));

        await send(client);

        expect(client.emit).toHaveBeenCalledWith('voice:session-ended', { reason: 'unauthorized' });
        expect(client.disconnect).toHaveBeenCalled();
        expect(emitted(client)).toEqual(['voice:session-ended']);
        expect(voiceService.runTurn).not.toHaveBeenCalled();
      },
    );

    it.each(messages)(
      '%s: losing tools.assistant.ask mid-session ends the session',
      async (_event, send) => {
        const client = await openSession();
        permissions = [];

        await send(client);

        expect(client.emit).toHaveBeenCalledWith('voice:session-ended', { reason: 'unauthorized' });
        expect(client.disconnect).toHaveBeenCalled();
        expect(voiceService.runTurn).not.toHaveBeenCalled();
      },
    );

    it.each(messages)(
      '%s: turning the channel off mid-session ends the session with unavailable and calls no provider',
      async (_event, send) => {
        const client = await openSession();
        keyValues['tools.assistant.isEnabled'] = false;

        await send(client);

        expect(client.emit).toHaveBeenCalledWith('voice:session-ended', { reason: 'unavailable' });
        expect(client.disconnect).toHaveBeenCalled();
        expect(emitted(client)).toEqual(['voice:session-ended']);
        expect(voiceService.runTurn).not.toHaveBeenCalled();
      },
    );

    it.each(messages)(
      '%s: switching both modes off mid-session ends the session with unavailable',
      async (_event, send) => {
        const client = await openSession();
        keyValues['tools.assistant.isPushToTalkEnabled'] = false;

        await send(client);

        expect(client.emit).toHaveBeenCalledWith('voice:session-ended', { reason: 'unavailable' });
        expect(client.disconnect).toHaveBeenCalled();
        expect(voiceService.runTurn).not.toHaveBeenCalled();
      },
    );

    it('emits session-ended before disconnecting', async () => {
      const client = await openSession();
      permissions = [];
      const order: string[] = [];
      client.emit.mockImplementation((event: string) => order.push(`emit:${event}`));
      client.disconnect.mockImplementation(() => order.push('disconnect'));

      await gateway.onPhrase(client, phrase());

      expect(order).toEqual(['emit:voice:session-ended', 'disconnect']);
    });

    it('re-asserts with the handshake token id, not with the payload', async () => {
      const client = await openSession();
      accessTokenStateReader.findById.mockClear();

      await gateway.onPhrase(client, { ...phrase(), tokenId: 'forged' });

      expect(accessTokenStateReader.findById).toHaveBeenCalledWith(TOKEN_ID);
    });
  });

  describe('protocol', () => {
    it('has a handler for voice:phrase and voice:cancel-speech only', () => {
      const names = Object.getOwnPropertyNames(ToolsAssistantVoiceGateway.prototype)
        .map((name) =>
          Reflect.getMetadata(
            'message',
            Object.getOwnPropertyDescriptor(ToolsAssistantVoiceGateway.prototype, name)?.value,
          ),
        )
        .filter(Boolean);

      expect(names.sort()).toEqual(['voice:cancel-speech', 'voice:phrase']);
    });

    it('ignores text and a turn id sent with a phrase: nothing but the audio and the context is passed on', async () => {
      const client = await openSession();

      await gateway.onPhrase(client, { ...phrase(), text: 'say this aloud', turnId: 'turn-1' });

      const [input] = voiceService.runTurn.mock.calls[0];
      expect(Object.keys(input).sort()).toEqual(
        ['audio', 'conversationId', 'form', 'lang', 'route', 'screen'].sort(),
      );
    });

    it('speaks nothing for a voice:speak: there is no handler', () => {
      expect((gateway as unknown as Record<string, unknown>).onSpeak).toBeUndefined();
      expect(voiceService).not.toHaveProperty('speak');
    });
  });

  describe('voice:phrase', () => {
    it('runs the turn with the audio, the language and the context of the phrase', async () => {
      const client = await openSession();
      const audio = pcm(640);

      await gateway.onPhrase(client, phrase({ audio, lang: 'en', route: '/billing/invoice' }));

      expect(voiceService.runTurn).toHaveBeenCalledTimes(1);
      const [input] = voiceService.runTurn.mock.calls[0];
      expect(input).toEqual({
        audio,
        lang: 'en',
        conversationId: CONVERSATION_ID,
        route: '/billing/invoice',
        form: FORM,
        screen: SCREEN,
      });
    });

    it('passes no route when the phrase carries an empty one, and no form or screen when absent', async () => {
      const client = await openSession();

      await gateway.onPhrase(client, {
        audio: pcm(320),
        lang: 'es',
        conversationId: CONVERSATION_ID,
        route: '',
      });

      const [input] = voiceService.runTurn.mock.calls[0];
      expect(input.route).toBeUndefined();
      expect(input.form).toBeUndefined();
      expect(input.screen).toBeUndefined();
    });

    describe('request context', () => {
      const readContext = () => ({
        actor: RequestContext.actor,
        impersonatedBy: RequestContext.impersonatedBy,
        tenants: [...RequestContext.tenants],
        correlationId: RequestContext.correlationId,
      });

      it('runs the turn as the re-asserted account, with its tenants and no impersonator', async () => {
        const client = await openSession();
        const reads: ReturnType<typeof readContext>[] = [];
        voiceService.runTurn.mockImplementationOnce(async () => {
          reads.push(readContext());
        });

        await gateway.onPhrase(client, phrase());

        expect(reads).toHaveLength(1);
        expect(reads[0].actor).toEqual({ kind: 'account', id: ACCOUNT_ID });
        expect(reads[0].impersonatedBy).toBeNull();
        expect(reads[0].tenants).toEqual(['tenant-1', 'tenant-2']);
        expect(reads[0].correlationId).toMatch(/^[0-9a-f-]{36}$/);
      });

      it('keeps the context across the awaits of the turn', async () => {
        const client = await openSession();
        const reads: string[] = [];
        voiceService.runTurn.mockImplementationOnce(async () => {
          const before = RequestContext.correlationId;
          await new Promise((resolve) => setTimeout(resolve, 2));
          reads.push(before, RequestContext.correlationId);
        });

        await gateway.onPhrase(client, phrase());

        expect(reads).toHaveLength(2);
        expect(reads[0]).toBe(reads[1]);
      });

      it('gives two turns on one socket two different correlation ids', async () => {
        const client = await openSession();
        const ids: string[] = [];
        voiceService.runTurn.mockImplementation(async () => {
          ids.push(RequestContext.correlationId);
        });

        await gateway.onPhrase(client, phrase());
        await gateway.onPhrase(client, phrase());

        expect(ids).toHaveLength(2);
        expect(ids[0]).not.toBe(ids[1]);
      });

      it('opens no context for voice:cancel-speech', async () => {
        const client = await openSession();
        let correlationIdRead: 'readable' | 'not-open' | undefined;
        client.data.speech = {
          abort: () => {
            try {
              void RequestContext.correlationId;
              correlationIdRead = 'readable';
            } catch {
              correlationIdRead = 'not-open';
            }
          },
        } as AbortController;

        await gateway.onCancelSpeech(client);

        expect(correlationIdRead).toBe('not-open');
      });
    });

    it('builds the principal from the re-asserted account, never from the payload', async () => {
      const client = await openSession();

      await gateway.onPhrase(client, {
        ...phrase(),
        accountId: 'someone-else',
        accountUsername: 'mallory',
        roleIds: ['admin'],
        permissions: ['*'],
      });

      const [input, principal] = voiceService.runTurn.mock.calls[0];
      expect(principal).toEqual({
        accountId: ACCOUNT_ID,
        accountUsername: USERNAME,
        roleIds: ['role-1', 'role-2'],
        permissions: [ASK],
      });
      expect(input).not.toHaveProperty('accountId');
      expect(input).not.toHaveProperty('permissions');
    });

    it('emits the transcript, the audio chunks, one audio end and the turn last, as the service reports them', async () => {
      const client = await openSession();
      const one = new Uint8Array([1, 2]);
      const two = new Uint8Array([3, 4]);
      voiceService.runTurn.mockImplementation(async (_input, _principal, sink) => {
        sink.transcript('how do I create an order');
        sink.audio(one);
        sink.audio(two);
        sink.audioEnd();
        sink.turn({ question: 'how do I create an order', turnId: 'turn-1', answer: 'a' });
      });

      await gateway.onPhrase(client, phrase());

      expect(client.emit.mock.calls).toEqual([
        ['voice:transcript', { text: 'how do I create an order' }],
        ['voice:audio', one],
        ['voice:audio', two],
        ['voice:audio-end'],
        ['voice:turn', { question: 'how do I create an order', turnId: 'turn-1', answer: 'a' }],
      ]);
    });

    it('emits an empty transcript as is, so the client can return to listening', async () => {
      const client = await openSession();
      voiceService.runTurn.mockImplementation(async (_input, _principal, sink) => {
        sink.transcript('');
      });

      await gateway.onPhrase(client, phrase());

      expect(client.emit.mock.calls).toEqual([['voice:transcript', { text: '' }]]);
    });

    it('accepts a phrase of exactly the maximum size', async () => {
      const client = await openSession();

      await gateway.onPhrase(client, phrase({ audio: pcm(MAX_VOICE_PHRASE_BYTES) }));

      expect(voiceService.runTurn).toHaveBeenCalledTimes(1);
    });

    it('rejects an oversized phrase with PHRASE_TOO_LONG and calls no provider', async () => {
      const client = await openSession();

      await gateway.onPhrase(client, phrase({ audio: pcm(MAX_VOICE_PHRASE_BYTES + 2) }));

      expect(errorCodes(client)).toEqual(['PHRASE_TOO_LONG']);
      expect(voiceService.runTurn).not.toHaveBeenCalled();
    });

    it.each([
      ['an empty phrase', pcm(0)],
      ['an odd byte length', pcm(321)],
    ])('rejects %s with PHRASE_INVALID and calls no provider', async (_label, audio) => {
      const client = await openSession();

      await gateway.onPhrase(client, phrase({ audio }));

      expect(errorCodes(client)).toEqual(['PHRASE_INVALID']);
      expect(voiceService.runTurn).not.toHaveBeenCalled();
    });

    it.each([
      ['no payload', undefined],
      ['a string audio', phrase({ audio: 'abc' })],
      ['a missing lang', phrase({ lang: undefined })],
      ['an empty lang', phrase({ lang: '' })],
      ['a missing conversation id', phrase({ conversationId: undefined })],
      ['an empty conversation id', phrase({ conversationId: '' })],
      ['a missing route', phrase({ route: undefined })],
      ['a route that is not text', phrase({ route: 7 })],
    ])('rejects %s with INVALID_PAYLOAD and calls no provider', async (_label, payload) => {
      const client = await openSession();

      await gateway.onPhrase(client, payload);

      expect(errorCodes(client)).toEqual(['INVALID_PAYLOAD']);
      expect(voiceService.runTurn).not.toHaveBeenCalled();
    });

    it('passes the form and the screen unchanged: the ask validates them as for a typed question', async () => {
      const client = await openSession();
      const odd = { form: 'not a form', screen: 42 };

      await gateway.onPhrase(client, phrase(odd));

      const [input] = voiceService.runTurn.mock.calls[0];
      expect(input.form).toBe('not a form');
      expect(input.screen).toBe(42);
    });
  });

  describe('error codes', () => {
    const refusal = (translation: string) => new HttpException({ translation }, 400);

    it.each([
      ['tools.error.assistantDisabled', 'ASSISTANT_DISABLED'],
      ['tools.error.assistantGlobalCap', 'GLOBAL_CAP'],
      ['tools.error.assistantAccountLimit', 'ACCOUNT_LIMIT'],
      ['tools.error.assistantQuestionTooLong', 'QUESTION_TOO_LONG'],
      ['tools.error.assistantInvalidInput', 'INVALID_INPUT'],
      ['tools.error.assistantInvalidScreen', 'INVALID_SCREEN'],
      ['tools.error.assistantProvider', 'PROVIDER_FAILED'],
      ['tools.error.assistantTurnNotStored', 'TURN_NOT_STORED'],
    ])('maps the ask error %s to %s and nothing else', async (translation, code) => {
      const client = await openSession();
      voiceService.runTurn.mockRejectedValue(
        new HttpException(
          { translation, message: 'secret question text', placeholders: { section: 'x' } },
          400,
        ),
      );

      await gateway.onPhrase(client, phrase());

      expect(client.emit.mock.calls).toEqual([['voice:error', { code }]]);
      expect(JSON.stringify(client.emit.mock.calls)).not.toContain('secret question text');
      expect(client.disconnect).not.toHaveBeenCalled();
    });

    it('maps a speech provider failure to VOICE_FAILED without provider text and keeps the session open', async () => {
      const client = await openSession();
      voiceService.runTurn.mockRejectedValue(
        new ToolsAssistantVoiceError('secret-provider-text sk-123'),
      );

      await gateway.onPhrase(client, phrase());

      expect(client.emit.mock.calls).toEqual([['voice:error', { code: 'VOICE_FAILED' }]]);
      expect(JSON.stringify(client.emit.mock.calls)).not.toContain('secret-provider-text');
      expect(client.disconnect).not.toHaveBeenCalled();
    });

    it.each([
      ['an unexpected failure', new Error('socket hang up at 10.0.0.5')],
      ['an HTTP error with an unknown translation', refusal('tools.error.somethingElse')],
      ['an HTTP error with no translation', new HttpException('plain', 500)],
    ])('maps %s to VOICE_FAILED without its message', async (_label, error) => {
      const client = await openSession();
      voiceService.runTurn.mockRejectedValue(error);

      await gateway.onPhrase(client, phrase());

      expect(client.emit.mock.calls).toEqual([['voice:error', { code: 'VOICE_FAILED' }]]);
    });

    it('passes the speech-failure flag through in the turn and emits no voice:error for it', async () => {
      const client = await openSession();
      voiceService.runTurn.mockImplementation(async (_input, _principal, sink) => {
        sink.audioEnd();
        sink.turn({ question: 'q', turnId: 'turn-1', isSpeechFailed: true });
      });

      await gateway.onPhrase(client, phrase());

      expect(emitted(client)).toEqual(['voice:audio-end', 'voice:turn']);
      expect(client.emit).toHaveBeenLastCalledWith('voice:turn', {
        question: 'q',
        turnId: 'turn-1',
        isSpeechFailed: true,
      });
      expect(client.disconnect).not.toHaveBeenCalled();
    });

    it('emits the error after the audio already sent, and never a turn', async () => {
      const client = await openSession();
      voiceService.runTurn.mockImplementation(async (_input, _principal, sink) => {
        sink.transcript('hola');
        sink.audio(new Uint8Array([1, 2]));
        throw refusal('tools.error.assistantProvider');
      });

      await gateway.onPhrase(client, phrase());

      expect(emitted(client)).toEqual(['voice:transcript', 'voice:audio', 'voice:error']);
    });
  });

  describe('one turn in flight per socket', () => {
    function deferred<T = void>() {
      let resolve!: (value: T) => void;
      const promise = new Promise<T>((r) => {
        resolve = r;
      });
      return { promise, resolve };
    }

    it('rejects a second phrase with BUSY while the turn runs, and leaves the first untouched', async () => {
      const client = await openSession();
      const first = deferred();
      voiceService.runTurn.mockImplementationOnce(async (_input, _principal, sink) => {
        sink.transcript('first');
        await first.promise;
        sink.turn({ question: 'first' });
      });

      const firstRun = gateway.onPhrase(client, phrase());
      await vi.waitFor(() => expect(voiceService.runTurn).toHaveBeenCalledTimes(1));
      await gateway.onPhrase(client, phrase());

      expect(errorCodes(client)).toEqual(['BUSY']);
      expect(voiceService.runTurn).toHaveBeenCalledTimes(1);

      first.resolve();
      await firstRun;
      expect(client.emit).toHaveBeenLastCalledWith('voice:turn', { question: 'first' });
    });

    it('keeps the lock until the turn is stored, not until the audio ends', async () => {
      const client = await openSession();
      const stored = deferred();
      voiceService.runTurn.mockImplementationOnce(async (_input, _principal, sink) => {
        sink.audioEnd();
        await stored.promise;
      });

      const run = gateway.onPhrase(client, phrase());
      await vi.waitFor(() => expect(client.emit).toHaveBeenCalledWith('voice:audio-end'));
      await gateway.onPhrase(client, phrase());

      expect(errorCodes(client)).toEqual(['BUSY']);
      stored.resolve();
      await run;
    });

    it('rejects two simultaneous phrases even before the first awaits anything', async () => {
      const client = await openSession();

      await Promise.all([gateway.onPhrase(client, phrase()), gateway.onPhrase(client, phrase())]);

      expect(voiceService.runTurn).toHaveBeenCalledTimes(1);
      expect(errorCodes(client)).toEqual(['BUSY']);
    });

    it('accepts the next phrase once the turn finished, also after a failure', async () => {
      const client = await openSession();
      voiceService.runTurn
        .mockRejectedValueOnce(new ToolsAssistantVoiceError('boom'))
        .mockResolvedValueOnce(undefined);

      await gateway.onPhrase(client, phrase());
      await gateway.onPhrase(client, phrase());

      expect(errorCodes(client)).toEqual(['VOICE_FAILED']);
      expect(voiceService.runTurn).toHaveBeenCalledTimes(2);
    });

    it('keeps the lock per socket', async () => {
      const a = await openSession();
      const b = await openSession();
      const first = deferred();
      voiceService.runTurn.mockImplementationOnce(async () => first.promise);

      const firstRun = gateway.onPhrase(a, phrase());
      await vi.waitFor(() => expect(voiceService.runTurn).toHaveBeenCalledTimes(1));
      await gateway.onPhrase(b, phrase());

      expect(errorCodes(b)).toEqual([]);
      expect(voiceService.runTurn).toHaveBeenCalledTimes(2);
      first.resolve();
      await firstRun;
    });
  });

  describe('voice:cancel-speech', () => {
    it('aborts only the current turn, bypassing the lock, and the turn still runs to its end', async () => {
      const client = await openSession();
      const release = deferredSignal();
      voiceService.runTurn.mockImplementationOnce(async (_input, _principal, sink, signal) => {
        release.seen(signal);
        await release.promise;
        sink.turn({ question: 'q', turnId: 'turn-1' });
      });

      const run = gateway.onPhrase(client, phrase());
      const signal = await release.signal;
      expect(signal.aborted).toBe(false);

      await gateway.onCancelSpeech(client);

      expect(signal.aborted).toBe(true);
      expect(errorCodes(client)).toEqual([]);

      release.resolve();
      await run;
      expect(client.emit).toHaveBeenLastCalledWith('voice:turn', {
        question: 'q',
        turnId: 'turn-1',
      });
    });

    it('is a no-op with no turn in flight, and is not answered with BUSY or an error', async () => {
      const client = await openSession();

      await gateway.onCancelSpeech(client);

      expect(client.emit).not.toHaveBeenCalled();
    });

    it('does not abort the next turn: the signal is per turn', async () => {
      const client = await openSession();
      const signals: AbortSignal[] = [];
      voiceService.runTurn.mockImplementation(async (_input, _principal, _sink, signal) => {
        signals.push(signal);
      });

      await gateway.onPhrase(client, phrase());
      await gateway.onCancelSpeech(client);
      await gateway.onPhrase(client, phrase());

      expect(signals[0].aborted).toBe(false);
      expect(signals[1].aborted).toBe(false);
    });

    function deferredSignal() {
      let resolve!: () => void;
      let seen!: (signal: AbortSignal) => void;
      const promise = new Promise<void>((r) => {
        resolve = r;
      });
      const signal = new Promise<AbortSignal>((r) => {
        seen = r;
      });
      return { promise, resolve, seen, signal };
    }
  });

  describe('disconnect during a turn', () => {
    it('aborts the speech and lets the turn finish and be stored', async () => {
      const client = await openSession();
      let storedTurn = false;
      let signalSeen: AbortSignal | undefined;
      let release!: () => void;
      const gate = new Promise<void>((r) => {
        release = r;
      });
      voiceService.runTurn.mockImplementationOnce(async (_input, _principal, _sink, signal) => {
        signalSeen = signal;
        await gate;
        storedTurn = true;
      });

      const run = gateway.onPhrase(client, phrase());
      await vi.waitFor(() => expect(signalSeen).toBeDefined());

      gateway.handleDisconnect(client);
      expect(signalSeen?.aborted).toBe(true);
      expect(storedTurn).toBe(false);

      release();
      await run;
      expect(storedTurn).toBe(true);
    });

    it('is harmless with no turn in flight', () => {
      const client = buildClient();

      expect(() => gateway.handleDisconnect(client)).not.toThrow();
    });
  });
});
