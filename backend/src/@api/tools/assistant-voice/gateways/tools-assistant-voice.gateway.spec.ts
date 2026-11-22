import { ToolsAssistantVoiceService } from '@app/tools/assistant-voice/application/index.js';
import {
  ToolsAssistantVoiceError,
  ToolsAssistantVoiceTurnNotFoundError,
} from '@app/tools/assistant-voice/domain/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import {
  ACCESS_TOKEN_STATE_READER,
  ACCOUNT_LOADER,
  HUB_SESSION_MANAGER,
} from '@aurora/modules/authentication/domain/ports/index.js';
import { AccessTokenLivenessService } from '@aurora/modules/authentication/infrastructure/strategies/index.js';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Test } from '@nestjs/testing';
import type { Mock } from 'vitest';
import {
  MAX_VOICE_PHRASE_BYTES,
  MAX_VOICE_PHRASE_SECONDS,
  ToolsAssistantVoiceGateway,
  type ToolsAssistantVoiceSocket,
} from './tools-assistant-voice.gateway.js';

const ACCOUNT_ID = 'account-1';
const TOKEN_ID = 'jti-1';
const TURN_ID = '0b9a5f4e-2f3c-4a3f-8d4e-9a1f1c2d3e4f';
const ASK = 'tools.assistant.ask';

describe('ToolsAssistantVoiceGateway', () => {
  let gateway: ToolsAssistantVoiceGateway;
  const hubSessionManager = { verifyAccessToken: vi.fn() };
  const accessTokenStateReader = { findById: vi.fn() };
  const accountLoader = { loadById: vi.fn() };
  const cache = { get: vi.fn(), set: vi.fn() };
  const voiceService = { transcribe: vi.fn(), speak: vi.fn() };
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
      isActive: true,
      dPermissions: { all: permissions },
    }));

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsAssistantVoiceGateway,
        // The REAL liveness service runs over fakes, so revoked/inactive cases exercise the check
        // the HTTP guard applies, not a mock of it.
        AccessTokenLivenessService,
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
  const emitted = (client: Client) => client.emit.mock.calls.map(([event]) => event);
  const errorCodes = (client: Client) =>
    client.emit.mock.calls
      .filter(([event]) => event === 'voice:error')
      .map(([, payload]) => payload.code);

  describe('gateway options', () => {
    it('limits a socket message to the phrase bound plus framing headroom', () => {
      expect(MAX_VOICE_PHRASE_SECONDS).toBe(30);
      expect(MAX_VOICE_PHRASE_BYTES).toBe(960_000);
      const options = Reflect.getMetadata('websockets:gateway_options', ToolsAssistantVoiceGateway);
      expect(options.namespace).toBe('/tools-assistant-voice');
      expect(options.maxHttpBufferSize).toBeGreaterThan(MAX_VOICE_PHRASE_BYTES);
      expect(options.maxHttpBufferSize).toBeLessThanOrEqual(MAX_VOICE_PHRASE_BYTES + 64 * 1024);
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

  describe('per-message re-assertion', () => {
    const messages: [string, (client: Client) => Promise<void>][] = [
      ['voice:phrase', (client) => gateway.onPhrase(client, { audio: pcm(320), lang: 'es' })],
      ['voice:speak', (client) => gateway.onSpeak(client, { turnId: TURN_ID, lang: 'es' })],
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
        expect(voiceService.transcribe).not.toHaveBeenCalled();
        expect(voiceService.speak).not.toHaveBeenCalled();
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
        expect(voiceService.transcribe).not.toHaveBeenCalled();
        expect(voiceService.speak).not.toHaveBeenCalled();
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
        expect(voiceService.transcribe).not.toHaveBeenCalled();
        expect(voiceService.speak).not.toHaveBeenCalled();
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
        expect(voiceService.transcribe).not.toHaveBeenCalled();
        expect(voiceService.speak).not.toHaveBeenCalled();
      },
    );

    it('emits session-ended before disconnecting', async () => {
      const client = await openSession();
      permissions = [];
      const order: string[] = [];
      client.emit.mockImplementation((event: string) => order.push(`emit:${event}`));
      client.disconnect.mockImplementation(() => order.push('disconnect'));

      await gateway.onPhrase(client, { audio: pcm(320), lang: 'es' });

      expect(order).toEqual(['emit:voice:session-ended', 'disconnect']);
    });

    it('re-asserts with the handshake token id, not with the payload', async () => {
      const client = await openSession();
      accessTokenStateReader.findById.mockClear();
      voiceService.transcribe.mockResolvedValue({ text: 'hola' });

      await gateway.onPhrase(client, { audio: pcm(320), lang: 'es', tokenId: 'forged' });

      expect(accessTokenStateReader.findById).toHaveBeenCalledWith(TOKEN_ID);
    });
  });

  describe('voice:phrase', () => {
    it('transcribes the phrase and emits the transcript as the first and only event', async () => {
      const client = await openSession();
      voiceService.transcribe.mockResolvedValue({ text: 'how do I create an order' });
      const audio = pcm(640);

      await gateway.onPhrase(client, { audio, lang: 'en' });

      expect(voiceService.transcribe).toHaveBeenCalledWith(audio, 'en');
      expect(client.emit.mock.calls).toEqual([
        ['voice:transcript', { text: 'how do I create an order' }],
      ]);
    });

    it('emits an empty transcript as is, so the client can return to listening', async () => {
      const client = await openSession();
      voiceService.transcribe.mockResolvedValue({ text: '' });

      await gateway.onPhrase(client, { audio: pcm(320), lang: 'es' });

      expect(client.emit.mock.calls).toEqual([['voice:transcript', { text: '' }]]);
    });

    it('accepts a phrase of exactly the maximum size', async () => {
      const client = await openSession();
      voiceService.transcribe.mockResolvedValue({ text: 'ok' });

      await gateway.onPhrase(client, { audio: pcm(MAX_VOICE_PHRASE_BYTES), lang: 'es' });

      expect(voiceService.transcribe).toHaveBeenCalledTimes(1);
    });

    it('rejects an oversized phrase with PHRASE_TOO_LONG and calls no provider', async () => {
      const client = await openSession();

      await gateway.onPhrase(client, { audio: pcm(MAX_VOICE_PHRASE_BYTES + 2), lang: 'es' });

      expect(errorCodes(client)).toEqual(['PHRASE_TOO_LONG']);
      expect(voiceService.transcribe).not.toHaveBeenCalled();
    });

    it.each([
      ['an empty phrase', pcm(0)],
      ['an odd byte length', pcm(321)],
    ])('rejects %s with PHRASE_INVALID and calls no provider', async (_label, audio) => {
      const client = await openSession();

      await gateway.onPhrase(client, { audio, lang: 'es' });

      expect(errorCodes(client)).toEqual(['PHRASE_INVALID']);
      expect(voiceService.transcribe).not.toHaveBeenCalled();
    });

    it.each([
      ['no payload', undefined],
      ['a string audio', { audio: 'abc', lang: 'es' }],
      ['a missing lang', { audio: pcm(320) }],
      ['an empty lang', { audio: pcm(320), lang: '' }],
    ])('rejects %s with INVALID_PAYLOAD and calls no provider', async (_label, payload) => {
      const client = await openSession();

      await gateway.onPhrase(client, payload);

      expect(errorCodes(client)).toEqual(['INVALID_PAYLOAD']);
      expect(voiceService.transcribe).not.toHaveBeenCalled();
    });

    it('maps a provider failure to VOICE_FAILED without provider text and keeps the session open', async () => {
      const client = await openSession();
      voiceService.transcribe.mockRejectedValue(
        new ToolsAssistantVoiceError('secret-provider-text sk-123'),
      );

      await gateway.onPhrase(client, { audio: pcm(320), lang: 'es' });

      expect(client.emit.mock.calls).toEqual([['voice:error', { code: 'VOICE_FAILED' }]]);
      expect(JSON.stringify(client.emit.mock.calls)).not.toContain('secret-provider-text');
      expect(client.disconnect).not.toHaveBeenCalled();
    });

    it('maps an unexpected failure to VOICE_FAILED without its message', async () => {
      const client = await openSession();
      voiceService.transcribe.mockRejectedValue(new Error('socket hang up at 10.0.0.5'));

      await gateway.onPhrase(client, { audio: pcm(320), lang: 'es' });

      expect(client.emit.mock.calls).toEqual([['voice:error', { code: 'VOICE_FAILED' }]]);
    });
  });

  describe('one request in flight per socket', () => {
    function deferred<T>() {
      let resolve!: (value: T) => void;
      const promise = new Promise<T>((r) => {
        resolve = r;
      });
      return { promise, resolve };
    }

    it('rejects a second phrase with BUSY and leaves the first untouched', async () => {
      const client = await openSession();
      const first = deferred<{ text: string }>();
      voiceService.transcribe.mockReturnValueOnce(first.promise);

      const firstRun = gateway.onPhrase(client, { audio: pcm(320), lang: 'es' });
      await vi.waitFor(() => expect(voiceService.transcribe).toHaveBeenCalledTimes(1));
      await gateway.onPhrase(client, { audio: pcm(320), lang: 'es' });

      expect(errorCodes(client)).toEqual(['BUSY']);
      expect(voiceService.transcribe).toHaveBeenCalledTimes(1);

      first.resolve({ text: 'first' });
      await firstRun;
      expect(client.emit).toHaveBeenLastCalledWith('voice:transcript', { text: 'first' });
    });

    it('rejects a speak while a phrase is in flight', async () => {
      const client = await openSession();
      const first = deferred<{ text: string }>();
      voiceService.transcribe.mockReturnValueOnce(first.promise);

      const firstRun = gateway.onPhrase(client, { audio: pcm(320), lang: 'es' });
      await vi.waitFor(() => expect(voiceService.transcribe).toHaveBeenCalledTimes(1));
      await gateway.onSpeak(client, { turnId: TURN_ID, lang: 'es' });

      expect(errorCodes(client)).toEqual(['BUSY']);
      expect(voiceService.speak).not.toHaveBeenCalled();
      first.resolve({ text: 'x' });
      await firstRun;
    });

    it('rejects two simultaneous messages even before the first awaits anything', async () => {
      const client = await openSession();
      voiceService.transcribe.mockResolvedValue({ text: 'x' });

      await Promise.all([
        gateway.onPhrase(client, { audio: pcm(320), lang: 'es' }),
        gateway.onPhrase(client, { audio: pcm(320), lang: 'es' }),
      ]);

      expect(voiceService.transcribe).toHaveBeenCalledTimes(1);
      expect(errorCodes(client)).toEqual(['BUSY']);
    });

    it('accepts the next message once the previous one finished, also after a failure', async () => {
      const client = await openSession();
      voiceService.transcribe
        .mockRejectedValueOnce(new ToolsAssistantVoiceError('boom'))
        .mockResolvedValueOnce({ text: 'second' });

      await gateway.onPhrase(client, { audio: pcm(320), lang: 'es' });
      await gateway.onPhrase(client, { audio: pcm(320), lang: 'es' });

      expect(errorCodes(client)).toEqual(['VOICE_FAILED']);
      expect(client.emit).toHaveBeenLastCalledWith('voice:transcript', { text: 'second' });
    });

    it('keeps the lock per socket', async () => {
      const a = await openSession();
      const b = await openSession();
      const first = deferred<{ text: string }>();
      voiceService.transcribe
        .mockReturnValueOnce(first.promise)
        .mockResolvedValueOnce({ text: 'b' });

      const firstRun = gateway.onPhrase(a, { audio: pcm(320), lang: 'es' });
      await vi.waitFor(() => expect(voiceService.transcribe).toHaveBeenCalledTimes(1));
      await gateway.onPhrase(b, { audio: pcm(320), lang: 'es' });

      expect(errorCodes(b)).toEqual([]);
      expect(b.emit).toHaveBeenCalledWith('voice:transcript', { text: 'b' });
      first.resolve({ text: 'a' });
      await firstRun;
    });
  });

  describe('voice:speak', () => {
    async function* chunks(...parts: Uint8Array[]) {
      for (const part of parts) {
        yield part;
      }
    }

    it('speaks with the handshake account, never the payload one, streaming chunks then audio-end', async () => {
      const client = await openSession();
      const one = new Uint8Array([1, 2]);
      const two = new Uint8Array([3, 4]);
      voiceService.speak.mockResolvedValue(chunks(one, two));

      await gateway.onSpeak(client, { turnId: TURN_ID, lang: 'es', accountId: 'someone-else' });

      expect(voiceService.speak).toHaveBeenCalledWith(ACCOUNT_ID, TURN_ID, 'es');
      expect(client.emit.mock.calls).toEqual([
        ['voice:audio', one],
        ['voice:audio', two],
        ['voice:audio-end'],
      ]);
    });

    it('answers a foreign or unknown turn with TURN_NOT_FOUND and sends no audio', async () => {
      const client = await openSession();
      voiceService.speak.mockRejectedValue(new ToolsAssistantVoiceTurnNotFoundError());

      await gateway.onSpeak(client, { turnId: TURN_ID, lang: 'es' });

      expect(client.emit.mock.calls).toEqual([['voice:error', { code: 'TURN_NOT_FOUND' }]]);
    });

    it('maps a synthesis failure mid-stream to VOICE_FAILED and sends no audio-end', async () => {
      const client = await openSession();
      voiceService.speak.mockResolvedValue(
        (async function* () {
          yield new Uint8Array([1, 2]);
          throw new ToolsAssistantVoiceError('secret-provider-text');
        })(),
      );

      await gateway.onSpeak(client, { turnId: TURN_ID, lang: 'es' });

      expect(emitted(client)).toEqual(['voice:audio', 'voice:error']);
      expect(client.emit).toHaveBeenLastCalledWith('voice:error', { code: 'VOICE_FAILED' });
      expect(JSON.stringify(client.emit.mock.calls)).not.toContain('secret-provider-text');
      expect(client.disconnect).not.toHaveBeenCalled();
    });

    it.each([
      ['no payload', undefined],
      ['a non-string turnId', { turnId: 7, lang: 'es' }],
      ['an empty turnId', { turnId: '', lang: 'es' }],
      ['a missing lang', { turnId: TURN_ID }],
    ])('rejects %s with INVALID_PAYLOAD and reads no turn', async (_label, payload) => {
      const client = await openSession();

      await gateway.onSpeak(client, payload);

      expect(errorCodes(client)).toEqual(['INVALID_PAYLOAD']);
      expect(voiceService.speak).not.toHaveBeenCalled();
    });

    it('releases the lock after a speak finishes', async () => {
      const client = await openSession();
      voiceService.speak.mockResolvedValue(chunks(new Uint8Array([1, 2])));
      voiceService.transcribe.mockResolvedValue({ text: 'next' });

      await gateway.onSpeak(client, { turnId: TURN_ID, lang: 'es' });
      await gateway.onPhrase(client, { audio: pcm(320), lang: 'es' });

      expect(errorCodes(client)).toEqual([]);
      expect(client.emit).toHaveBeenLastCalledWith('voice:transcript', { text: 'next' });
    });
  });
});
