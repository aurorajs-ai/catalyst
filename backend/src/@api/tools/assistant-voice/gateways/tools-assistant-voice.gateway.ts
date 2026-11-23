import { ToolsAssistantVoiceService } from '@app/tools/assistant-voice/application/index.js';
import { ToolsAssistantVoiceTurnNotFoundError } from '@app/tools/assistant-voice/domain/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
// Sub-barrel imports, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects) — see HR-BARRELS-004 case 2.
import { InvalidTokenError } from '@aurora/modules/authentication/domain/errors/index.js';
import {
  HUB_SESSION_MANAGER,
  type IHubSessionManager,
} from '@aurora/modules/authentication/domain/ports/index.js';
import { AccessTokenLivenessService } from '@aurora/modules/authentication/infrastructure/strategies/index.js';
import { Arr } from '@aurorajs.dev/core-back';
import { Inject, Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets';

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
  };
  /** Stamped by the handshake middleware: the identity every later message is re-asserted against. */
  data: { accountId?: string; tokenId?: string; inFlight?: boolean };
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
// Socket.IO framing and the event envelope ride on top of the audio bytes.
const MAX_BUFFER_SIZE = MAX_VOICE_PHRASE_BYTES + 16 * 1024;

const ASK_PERMISSION = 'tools.assistant.ask';

// Decorator options are evaluated at module load, before DI boots, so the env is read here.
// engine.io's `cors` only sets the CORS headers of its HTTP polling responses; it never rejects a
// WebSocket upgrade, which is the only transport the frontend uses. The socket is still safe
// cross-origin because its only credential is the bearer token (handshake `auth` or
// `Authorization` header): there is no cookie or other ambient credential a foreign page could ride.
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
  | 'TURN_NOT_FOUND'
  | 'VOICE_FAILED';

type ReassertVerdict = { accountId: string } | { endedReason: 'unauthorized' | 'unavailable' };

interface PhrasePayload {
  audio: Uint8Array;
  lang: string;
}

interface SpeakPayload {
  turnId: string;
  lang: string;
}

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

function isPhrasePayload(value: unknown): value is PhrasePayload {
  return isRecord(value) && value.audio instanceof Uint8Array && isNonEmptyString(value.lang);
}

function isSpeakPayload(value: unknown): value is SpeakPayload {
  return isRecord(value) && isNonEmptyString(value.turnId) && isNonEmptyString(value.lang);
}

/**
 * Voice edge of the help-center assistant: audio in, transcript out; a stored turn id in, audio of
 * its answer out. The handshake copies the production dashboard gateway's and adds the ask
 * permission and the channel switches. Every message re-asserts the handshake token, the permission
 * and the switches, so a revoked token, a withdrawn permission or a turned-off channel ends the
 * session on the next message.
 */
@WebSocketGateway({
  namespace: '/tools-assistant-voice',
  cors: assistantVoiceCors,
  maxHttpBufferSize: MAX_BUFFER_SIZE,
})
export class ToolsAssistantVoiceGateway implements OnGatewayInit<ToolsAssistantVoiceServer> {
  private readonly logger = new Logger(ToolsAssistantVoiceGateway.name);

  constructor(
    @Inject(HUB_SESSION_MANAGER)
    private readonly hubSessionManager: IHubSessionManager,
    private readonly accessTokenLiveness: AccessTokenLivenessService,
    private readonly keyValueConfig: ToolsKeyValueConfigService,
    private readonly voiceService: ToolsAssistantVoiceService,
  ) {}

  /**
   * @rule BR-TOOLS-ASSISTANT-USAGE-007
   */
  afterInit(server: ToolsAssistantVoiceServer): void {
    server.use(async (socket, next) => {
      const token = this.extractToken(socket);
      const verified = token ? this.hubSessionManager.verifyAccessToken(token) : null;

      if (!verified) {
        this.logger.warn(`[${socket.id}] rejected: missing or invalid access token`);
        next(new Error('unauthorized'));
        return;
      }

      try {
        const account = await this.accessTokenLiveness.assertLive(verified.jti, verified.accountId);
        if (!Arr.intersects([ASK_PERMISSION], account.dPermissions.all)) {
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
          this.logger.warn(`[${socket.id}] rejected: ${error.message}`);
        } else {
          this.logger.error(
            `[${socket.id}] rejected: handshake check failed`,
            error instanceof Error ? error.stack : String(error),
          );
        }
        next(new Error('unauthorized'));
        return;
      }

      socket.data.accountId = verified.accountId;
      socket.data.tokenId = verified.jti;
      next();
    });
  }

  /**
   * @rule BR-TOOLS-ASSISTANT-USAGE-008
   */
  @SubscribeMessage('voice:phrase')
  async onPhrase(
    @ConnectedSocket() client: ToolsAssistantVoiceSocket,
    @MessageBody() payload: unknown,
  ): Promise<void> {
    await this.run(client, async () => {
      if (!isPhrasePayload(payload)) {
        return this.fail(client, 'INVALID_PAYLOAD');
      }
      const { audio, lang } = payload;
      if (audio.byteLength === 0 || audio.byteLength % 2 !== 0) {
        return this.fail(client, 'PHRASE_INVALID');
      }
      if (audio.byteLength > MAX_VOICE_PHRASE_BYTES) {
        return this.fail(client, 'PHRASE_TOO_LONG');
      }

      const { text } = await this.voiceService.transcribe(audio, lang);
      client.emit('voice:transcript', { text });
    });
  }

  /**
   * @rule BR-TOOLS-ASSISTANT-USAGE-009
   */
  @SubscribeMessage('voice:speak')
  async onSpeak(
    @ConnectedSocket() client: ToolsAssistantVoiceSocket,
    @MessageBody() payload: unknown,
  ): Promise<void> {
    await this.run(client, async (accountId) => {
      if (!isSpeakPayload(payload)) {
        return this.fail(client, 'INVALID_PAYLOAD');
      }

      // The account is the handshake one: the payload cannot name another.
      const audio = await this.voiceService.speak(accountId, payload.turnId, payload.lang);
      for await (const chunk of audio) {
        client.emit('voice:audio', chunk);
      }
      client.emit('voice:audio-end');
    });
  }

  /**
   * Common frame of every message: takes the per-socket lock synchronously (two messages arriving
   * together cannot both pass), re-asserts the token and the permission, runs the step and maps
   * any failure to a code. A failed step ends that turn, never the session.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-007
   * @rule BR-TOOLS-ASSISTANT-USAGE-009
   */
  private async run(
    client: ToolsAssistantVoiceSocket,
    step: (accountId: string) => Promise<void>,
  ): Promise<void> {
    if (client.data.inFlight) {
      this.fail(client, 'BUSY');
      return;
    }
    client.data.inFlight = true;

    try {
      const verdict = await this.reassert(client);
      if ('endedReason' in verdict) {
        client.emit('voice:session-ended', { reason: verdict.endedReason });
        client.disconnect(true);
        return;
      }
      await step(verdict.accountId);
    } catch (error) {
      if (error instanceof ToolsAssistantVoiceTurnNotFoundError) {
        this.fail(client, 'TURN_NOT_FOUND');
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

  /**
   * The account id while the handshake token is live, the account holds the permission and the
   * channel switches are on; otherwise why the session must end. The switches are re-read per
   * message because the handshake alone would let a turned-off channel keep spending provider calls
   * until the token expires.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-007
   */
  private async reassert(client: ToolsAssistantVoiceSocket): Promise<ReassertVerdict> {
    const { accountId, tokenId } = client.data;
    if (!accountId || !tokenId) {
      return { endedReason: 'unauthorized' };
    }
    try {
      const account = await this.accessTokenLiveness.assertLive(tokenId, accountId);
      if (!Arr.intersects([ASK_PERMISSION], account.dPermissions.all)) {
        return { endedReason: 'unauthorized' };
      }
      return (await this.isChannelEnabled()) ? { accountId } : { endedReason: 'unavailable' };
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

  /**
   * @rule BR-TOOLS-ASSISTANT-USAGE-007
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
