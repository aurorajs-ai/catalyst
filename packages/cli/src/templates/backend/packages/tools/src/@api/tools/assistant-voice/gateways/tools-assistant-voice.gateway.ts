import {
  toolsAssistantErrorCode,
  type ToolsAskAssistantPrincipal,
  type ToolsAssistantErrorCode,
} from '@app/tools/assistant-usage/index.js';
import {
  ToolsAssistantVoiceService,
  type ToolsAssistantVoiceTurnSink,
} from '@app/tools/assistant-voice/application/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
// Sub-barrel imports, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects) — see HR-BARRELS-004 case 2.
import { InvalidTokenError } from '@aurora/modules/authentication/domain/errors/index.js';
import {
  HUB_SESSION_MANAGER,
  type AuthenticatedAccount,
  type BrowserSessionRequest,
  type IHubSessionManager,
} from '@aurora/modules/authentication/domain/ports/index.js';
import { authenticatedAccountToRequestIdentity } from '@aurora/modules/authentication/infrastructure/guards/index.js';
import {
  AccessTokenLivenessService,
  AudienceConfinementService,
  BrowserSessionCredentialService,
} from '@aurora/modules/authentication/infrastructure/strategies/index.js';
import { parseAllowedOrigins } from '@aurora/services/index.js';
import { Arr, RequestContext } from '@aurorajs.dev/core-back';
import { Inject, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets';
import { randomUUID } from 'node:crypto';

/**
 * `socket.io` types are not resolvable from `backend/src` (transitive dependency of
 * `@nestjs/platform-socket.io`), so these structural interfaces cover exactly the surface this
 * gateway touches; the real `socket.io` objects satisfy them.
 */
export interface ToolsAssistantVoiceSocket {
  id: string;
  handshake: {
    auth?: Record<string, unknown>;
    headers?: Record<string, unknown>;
    /** Client IP address; a session renewal records it. */
    address?: string;
  };
  /** Stamped by the handshake middleware: the identity every later message is re-asserted against. */
  data: {
    accountId?: string;
    /** Set for a handshake with a token. */
    tokenId?: string;
    /** Set for a handshake with the session cookie, which stays in `handshake.headers`. */
    identityKey?: string;
    inFlight?: boolean;
    /** Aborts the speech of the turn in flight; absent between turns. */
    speech?: AbortController;
  };
  emit(event: string, payload?: unknown): void;
  disconnect(close?: boolean): void;
}

export interface ToolsAssistantVoiceServer {
  use(
    fn: (socket: ToolsAssistantVoiceSocket, next: (err?: Error) => void) => void | Promise<void>,
  ): void;
}

export const MAX_VOICE_PHRASE_SECONDS = 30;
const PCM16_16KHZ_BYTES_PER_SECOND = 16_000 * 2;
export const MAX_VOICE_PHRASE_BYTES = MAX_VOICE_PHRASE_SECONDS * PCM16_16KHZ_BYTES_PER_SECOND;
// The context a phrase carries (form snapshot and screen context, as JSON). The screen context is
// bounded by `TOOLS_ASSISTANT_SCREEN_LIMITS` (its largest case, the review rows, is under 800 KB);
// the form snapshot has no limit of its own, so a form past this bound makes the socket refuse the
// whole message.
export const MAX_VOICE_CONTEXT_BYTES = 1024 * 1024;
// Socket.IO framing and the event envelope ride on top of the audio and the context bytes.
const MAX_BUFFER_SIZE = MAX_VOICE_PHRASE_BYTES + MAX_VOICE_CONTEXT_BYTES + 16 * 1024;

const ASK_PERMISSION = 'tools.assistant.ask';

// Decorator options are evaluated at module load, before DI boots, so the env is read here.
// engine.io's `cors` only sets the CORS headers of its HTTP polling responses; it never rejects a
// WebSocket upgrade, which is the only transport the frontend uses. So CORS protects nothing here:
// the session cookie is an ambient credential that a foreign page could ride, and the handshake that
// uses it checks `Origin` itself and demands the identity key, which that page cannot read. A token
// (handshake `auth` or `Authorization` header) is not ambient and needs neither check.
const corsOriginEnv = process.env.APP_CORS_ORIGIN;
const assistantVoiceCors = corsOriginEnv
  ? { origin: corsOriginEnv.split(',').map((origin) => origin.trim()), credentials: true }
  : false;

if (!corsOriginEnv) {
  new Logger('ToolsAssistantVoiceGateway').warn(
    'APP_CORS_ORIGIN is not set: the /tools-assistant-voice socket namespace sends no CORS ' +
      'headers on polling responses. Set APP_CORS_ORIGIN to the frontend origin(s), comma-separated.',
  );
}

type VoiceErrorCode =
  | 'INVALID_PAYLOAD'
  | 'PHRASE_INVALID'
  | 'PHRASE_TOO_LONG'
  | 'BUSY'
  | 'VOICE_FAILED'
  | ToolsAssistantErrorCode;

type ReassertVerdict =
  { account: AuthenticatedAccount } | { endedReason: 'unauthorized' | 'unavailable' };

interface VerifiedAccount {
  account: AuthenticatedAccount;
  tokenId: string;
}

interface PhrasePayload {
  audio: Uint8Array;
  lang: string;
  conversationId: string;
  route: string;
  /** Unvalidated here: the ask validates them exactly as for a typed question. */
  form?: unknown;
  screen?: unknown;
}

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

function isPhrasePayload(value: unknown): value is PhrasePayload {
  return (
    isRecord(value) &&
    value.audio instanceof Uint8Array &&
    isNonEmptyString(value.lang) &&
    isNonEmptyString(value.conversationId) &&
    typeof value.route === 'string'
  );
}

/**
 * Voice edge of the help-center assistant: a phrase in, the whole turn out (transcript, audio of
 * the answer as the model streams it, the stored turn). The socket never speaks text or a turn id
 * the client sent. The handshake takes a token or the cookie of a browser session, and adds the ask
 * permission and the channel switches. Every message re-asserts that credential, the permission and
 * the switches, so a revoked token, an ended session, another identity, a withdrawn permission or a
 * turned-off channel ends the voice session on the next message.
 */
@WebSocketGateway({
  namespace: '/tools-assistant-voice',
  cors: assistantVoiceCors,
  maxHttpBufferSize: MAX_BUFFER_SIZE,
})
export class ToolsAssistantVoiceGateway
  implements
    OnGatewayInit<ToolsAssistantVoiceServer>,
    OnGatewayDisconnect<ToolsAssistantVoiceSocket>
{
  private readonly logger = new Logger(ToolsAssistantVoiceGateway.name);

  constructor(
    @Inject(HUB_SESSION_MANAGER)
    private readonly hubSessionManager: IHubSessionManager,
    private readonly accessTokenLiveness: AccessTokenLivenessService,
    private readonly audienceConfinement: AudienceConfinementService,
    private readonly browserSession: BrowserSessionCredentialService,
    private readonly configService: ConfigService,
    private readonly keyValueConfig: ToolsKeyValueConfigService,
    private readonly voiceService: ToolsAssistantVoiceService,
  ) {}

  /**
   * @rule BR-TOOLS-ASSISTANT-USAGE-010
   */
  afterInit(server: ToolsAssistantVoiceServer): void {
    server.use(async (socket, next) => {
      const refuse = (cause: string): void => {
        this.logger.warn(`[${socket.id}] rejected: ${cause}`);
        next(new Error('unauthorized'));
      };
      const { auth, headers } = socket.handshake;
      // A token sent on purpose, valid or not, is the only credential of its handshake.
      const usesCookie =
        auth?.token === undefined &&
        headers?.authorization === undefined &&
        this.browserSession.hasSessionCookie(this.sessionRequestOf(socket));

      let identityKey: string | undefined;
      if (usesCookie) {
        const origin = headers?.origin;
        const allowed = parseAllowedOrigins(this.configService.get<string>('APP_CORS_ORIGIN'));
        if (typeof origin !== 'string' || !allowed.includes(origin)) {
          return refuse('the Origin of a cookie handshake is not listed in APP_CORS_ORIGIN');
        }
        if (!isNonEmptyString(auth?.identityKey)) {
          return refuse('the cookie handshake carries no identity key');
        }
        identityKey = auth.identityKey;
      }

      let verified: VerifiedAccount;
      try {
        if (identityKey) {
          const session = await this.browserSession.authenticate(
            this.sessionRequestOf(socket),
            identityKey,
            (token) => this.verifyToken(token),
          );
          if (!session) return refuse('the session cannot be renewed now');
          verified = session;
        } else {
          verified = await this.verifyToken(this.extractToken(socket));
        }
        if (!Arr.intersects([ASK_PERMISSION], verified.account.dPermissions.all)) {
          this.logger.warn(`[${socket.id}] rejected: account lacks ${ASK_PERMISSION}`);
          next(new Error('forbidden'));
          return;
        }
        if (!(await this.isChannelEnabled())) {
          this.logger.warn(`[${socket.id}] rejected: voice channel is off`);
          next(new Error('unavailable'));
          return;
        }
      } catch (error) {
        // Fail closed: an InvalidTokenError is the expected refusal; anything else is logged
        // because it is not a client fault.
        if (error instanceof InvalidTokenError) {
          return refuse(error.message);
        }
        this.logger.error(
          `[${socket.id}] rejected: handshake check failed`,
          error instanceof Error ? error.stack : String(error),
        );
        next(new Error('unauthorized'));
        return;
      }

      socket.data.accountId = verified.account.id;
      if (identityKey) {
        socket.data.identityKey = identityKey;
      } else {
        socket.data.tokenId = verified.tokenId;
      }
      next();
    });
  }

  /**
   * One whole voice turn. The principal is built from the account `reassert` just loaded for the
   * handshake credential, never from the payload; the lock spans the turn, from the phrase until its
   * turn is stored or fails.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-010
   * @rule BR-TOOLS-ASSISTANT-USAGE-011
   */
  @SubscribeMessage('voice:phrase')
  async onPhrase(
    @ConnectedSocket() client: ToolsAssistantVoiceSocket,
    @MessageBody() payload: unknown,
  ): Promise<void> {
    await this.run(client, async (account) => {
      if (!isPhrasePayload(payload)) {
        return this.fail(client, 'INVALID_PAYLOAD');
      }
      const { audio, lang, conversationId, route, form, screen } = payload;
      if (audio.byteLength === 0 || audio.byteLength % 2 !== 0) {
        return this.fail(client, 'PHRASE_INVALID');
      }
      if (audio.byteLength > MAX_VOICE_PHRASE_BYTES) {
        return this.fail(client, 'PHRASE_TOO_LONG');
      }

      const principal: ToolsAskAssistantPrincipal = {
        accountId: account.id,
        accountUsername: account.username,
        roleIds: account.roles.map((role) => role.id),
        permissions: account.dPermissions.all,
      };
      const speech = new AbortController();
      client.data.speech = speech;

      try {
        await this.voiceService.runTurn(
          { audio, lang, conversationId, route: route || undefined, form, screen },
          principal,
          this.sinkOf(client),
          speech.signal,
        );
      } finally {
        client.data.speech = undefined;
      }
    });
  }

  /**
   * Barge-in: stops the speech of the current turn only. It takes no lock (the turn is in flight by
   * definition) but re-asserts the session like every message; with no turn it does nothing.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-010
   */
  @SubscribeMessage('voice:cancel-speech')
  async onCancelSpeech(@ConnectedSocket() client: ToolsAssistantVoiceSocket): Promise<void> {
    const verdict = await this.reassert(client);
    if ('endedReason' in verdict) {
      this.endSession(client, verdict.endedReason);
      return;
    }

    client.data.speech?.abort();
  }

  /** The socket closed: the speech stops, the model call and the stored turn complete (D8). */
  handleDisconnect(client: ToolsAssistantVoiceSocket): void {
    client.data.speech?.abort();
  }

  /**
   * Common frame of every phrase: takes the per-socket lock synchronously (two messages arriving
   * together cannot both pass), re-asserts the credential and the permission, runs the step and maps
   * any failure to a code. A failed step ends that turn, never the session. The step runs inside a
   * new request context (actor = the reasserted account, one correlation id per turn).
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-010
   */
  private async run(
    client: ToolsAssistantVoiceSocket,
    step: (account: AuthenticatedAccount) => Promise<void>,
  ): Promise<void> {
    if (client.data.inFlight) {
      this.fail(client, 'BUSY');
      return;
    }
    client.data.inFlight = true;

    try {
      const verdict = await this.reassert(client);
      if ('endedReason' in verdict) {
        this.endSession(client, verdict.endedReason);
        return;
      }
      // One context per turn, with a correlation id generated for it. The impersonator is always
      // `null` on this channel: the gateway keeps no `act` claim and the cached account carries
      // none (known limitation, nothing reads it yet).
      await RequestContext.run(
        {
          correlationId: randomUUID(),
          ...authenticatedAccountToRequestIdentity(verdict.account),
        },
        () => step(verdict.account),
      );
    } catch (error) {
      const code = toolsAssistantErrorCode(error);
      if (code) {
        this.fail(client, code);
        return;
      }
      // Only the code leaves; the cause may carry provider text.
      this.logger.error(
        `[${client.id}] voice step failed`,
        error instanceof Error ? error.stack : String(error),
      );
      this.fail(client, 'VOICE_FAILED');
    } finally {
      client.data.inFlight = false;
    }
  }

  private sinkOf(client: ToolsAssistantVoiceSocket): ToolsAssistantVoiceTurnSink {
    return {
      transcript: (text) => client.emit('voice:transcript', { text }),
      audio: (chunk) => client.emit('voice:audio', chunk),
      audioEnd: () => client.emit('voice:audio-end'),
      turn: (turn) => client.emit('voice:turn', turn),
    };
  }

  private endSession(
    client: ToolsAssistantVoiceSocket,
    reason: 'unauthorized' | 'unavailable',
  ): void {
    client.emit('voice:session-ended', { reason });
    client.disconnect(true);
  }

  /**
   * The live account while the handshake credential is live, the account holds the permission and
   * the channel switches are on; otherwise why the voice session must end. A browser session is live
   * while it has not ended and keeps the identity key of the handshake, whatever token it holds. The
   * switches are re-read per message because the handshake alone would let a turned-off channel keep
   * spending provider calls until the credential expires.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-010
   */
  private async reassert(client: ToolsAssistantVoiceSocket): Promise<ReassertVerdict> {
    const { accountId, tokenId, identityKey } = client.data;
    try {
      let account: AuthenticatedAccount;
      if (accountId && identityKey) {
        const session = await this.browserSession.authenticate(
          this.sessionRequestOf(client),
          identityKey,
          (token) => this.verifyToken(token),
        );
        // The session is not over, but nothing proves the permission of its account.
        if (!session) return { endedReason: 'unavailable' };
        account = session.account;
      } else if (accountId && tokenId) {
        account = await this.accessTokenLiveness.assertLive(tokenId, accountId);
      } else {
        return { endedReason: 'unauthorized' };
      }
      if (!Arr.intersects([ASK_PERMISSION], account.dPermissions.all)) {
        return { endedReason: 'unauthorized' };
      }
      return (await this.isChannelEnabled()) ? { account } : { endedReason: 'unavailable' };
    } catch (error) {
      if (!(error instanceof InvalidTokenError)) {
        this.logger.error(
          `[${client.id}] liveness check failed`,
          error instanceof Error ? error.stack : String(error),
        );
      }
      return { endedReason: 'unauthorized' };
    }
  }

  /** The checks of an access token, whether the client sent it or its session holds it. */
  private async verifyToken(token: string | null): Promise<VerifiedAccount> {
    const verified = token ? this.hubSessionManager.verifyAccessToken(token) : null;
    if (!verified) {
      throw new InvalidTokenError('Missing or invalid access token.');
    }
    // No request path and no internal secret: a handshake never qualifies for the exceptions.
    this.audienceConfinement.assertAllowed({ audience: verified.audience });
    const account = await this.accessTokenLiveness.assertLive(verified.jti, verified.accountId);
    return { account, tokenId: verified.jti };
  }

  private sessionRequestOf(client: ToolsAssistantVoiceSocket): BrowserSessionRequest {
    const { headers, address } = client.handshake;
    return { headers: (headers ?? {}) as BrowserSessionRequest['headers'], ip: address };
  }

  /**
   * @rule BR-TOOLS-ASSISTANT-USAGE-010
   */
  private async isChannelEnabled(): Promise<boolean> {
    const [isEnabled, isPushToTalkEnabled, isHandsFreeEnabled] = await Promise.all([
      this.keyValueConfig.getKeyValue('tools.assistant.isEnabled'),
      this.keyValueConfig.getKeyValue('tools.assistant.isPushToTalkEnabled'),
      this.keyValueConfig.getKeyValue('tools.assistant.isHandsFreeEnabled'),
    ]);
    return isEnabled === true && (isPushToTalkEnabled === true || isHandsFreeEnabled === true);
  }

  private fail(client: ToolsAssistantVoiceSocket, code: VoiceErrorCode): void {
    client.emit('voice:error', { code });
  }

  private extractToken(client: ToolsAssistantVoiceSocket): string | null {
    const authToken = client.handshake.auth?.token;
    if (typeof authToken === 'string' && authToken.length > 0) {
      return authToken;
    }

    const authHeader = client.handshake.headers?.authorization;
    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      return authHeader.slice('Bearer '.length);
    }

    return null;
  }
}
