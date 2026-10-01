import {
  ProductionPlanningProductionOrderHeaderStatusEnum,
  ProductionPlanningProductionOrderPosition,
} from '@api/graphql.js';
import { ProductionPlanningGetProductionOrderPositionsService } from '@app/production-planning/production-order-position/index.js';
// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects) — see HR-BARRELS-004 case 2.
import { InvalidTokenError } from '@aurora/modules/authentication/domain/errors/index.js';
import {
  HUB_SESSION_MANAGER,
  type IHubSessionManager,
} from '@aurora/modules/authentication/domain/ports/index.js';
import { AccessTokenLivenessService } from '@aurora/modules/authentication/infrastructure/strategies/index.js';
import { QueryStatement } from '@aurorajs.dev/core-back';
import { Inject, Logger } from '@nestjs/common';
import {
  OnGatewayConnection,
  OnGatewayInit,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';

/**
 * `socket.io` is a transitive dependency of `@nestjs/platform-socket.io` — not hoisted/directly
 * declared for `backend`'s own `package.json`, so its TYPE declarations are not resolvable from
 * `backend/src` (verified: `tsc` reports `Cannot find module 'socket.io'`). These two minimal
 * structural interfaces cover exactly the Socket.IO surface this gateway touches; the REAL
 * runtime objects (`socket.io`'s `Socket`/`Server`) satisfy them by structural typing. Avoids
 * adding a new dependency for type-only purposes.
 */
export interface ProductionDashboardSocket {
  id: string;
  handshake: {
    auth?: Record<string, unknown>;
    headers?: Record<string, unknown>;
  };
  /** Populated by the namespace middleware registered in `afterInit` (D5), before Nest ever
   *  calls `handleConnection` for this socket. */
  data: { accountId?: string };
  join(room: string): void;
  emit(event: string, payload: unknown): void;
  disconnect(close?: boolean): void;
}

export interface ProductionDashboardServer {
  to(room: string): { emit(event: string, payload: unknown): void };
  /** Registers a namespace-level handshake middleware (D5). Socket.IO 4 calls `next(new Error(...))`
   *  to reject a connection BEFORE it is acknowledged, turning into `connect_error` on the client. */
  use(
    fn: (socket: ProductionDashboardSocket, next: (err?: Error) => void) => void | Promise<void>,
  ): void;
  /** Socket.IO's namespace adapter: room name -> set of socket ids currently joined (D2). Always
   *  current — Socket.IO removes a disconnecting socket from its rooms automatically. */
  adapter: { rooms: Map<string, Set<string>> };
}

// Decorator options are evaluated at module-load time (before Nest's DI container boots), so
// `APP_CORS_ORIGIN` is read directly from `process.env` here — the same "env-at-module-scope"
// convention already used by `storage-account`'s upload controllers (see
// `test/acceptance/storage-account/storage-account-file-manager-rest.e2e-spec.ts` header note).
// Unlike `main.ts`'s HTTP CORS (which falls back to an OPEN, credential-less origin when unset),
// this socket carries a bearer token in its handshake: an unset `APP_CORS_ORIGIN` here defaults
// to DENYING all cross-origin connections (`cors: false`), never a wildcard (design decision D6).
const corsOriginEnv = process.env.APP_CORS_ORIGIN;
const productionDashboardCors = corsOriginEnv
  ? { origin: corsOriginEnv.split(',').map((origin) => origin.trim()), credentials: true }
  : false;

if (!corsOriginEnv) {
  new Logger('ProductionPlanningProductionDashboardGateway').warn(
    'APP_CORS_ORIGIN is not set: the /production-dashboard socket namespace will reject every ' +
      'cross-origin connection. Set APP_CORS_ORIGIN to the frontend origin(s), comma-separated.',
  );
}

const LIVE_HEADER_STATUSES = [
  ProductionPlanningProductionOrderHeaderStatusEnum.PROVISIONED,
  ProductionPlanningProductionOrderHeaderStatusEnum.IN_PROGRESS,
  ProductionPlanningProductionOrderHeaderStatusEnum.ON_HOLD,
];

const ACCOUNT_ROOM_PREFIX = 'account:';

/**
 * First WebSocket gateway in the repo. Namespace `/production-dashboard`. Auth runs in a
 * namespace middleware registered in `afterInit` (D5), not inside `handleConnection`: the JWT
 * carried in the handshake (`auth.token`, falling back to an `Authorization: Bearer` header) is
 * verified via `IHubSessionManager.verifyAccessToken` — the SAME RS256 verifier
 * `OAuthSessionController`/`OAuthHubSessionService` already use for the hub session-establishment
 * flow (`@aurora/modules/authentication`) — and then through `AccessTokenLivenessService`, the
 * same row/account check the HTTP guard applies, so a token revoked by logout, deactivation or
 * password change no longer opens a socket. A missing, invalid or not-live token calls `next(new
 * Error('unauthorized'))`: Socket.IO 4 turns that into a `connect_error` on the client BEFORE the
 * connection is acknowledged, so `handleConnection` only ever runs for an authenticated socket
 * and reads the account id straight from `socket.data.accountId`.
 *
 * On connect: joins the room `account:<accountId>` and emits `positions:initial` with the
 * operator's live positions (header in PROVISIONED/IN_PROGRESS/ON_HOLD, filtered by the m2m
 * `accounts` relation); the join + query + emit sequence is guarded (D6) so a failing query logs,
 * disconnects that one socket, and never escapes as an unhandled rejection.
 *
 * `refreshConnectedAccounts()` walks every `account:<id>` room currently open in the namespace
 * (D1/D2, read from `server.adapter.rooms`) and re-emits `positions:refresh` to each one with
 * that account's CURRENT live positions — called by the live-push subscriber on any trigger
 * domain event, with no knowledge of which accounts the event itself concerns.
 */
@WebSocketGateway({ namespace: '/production-dashboard', cors: productionDashboardCors })
export class ProductionPlanningProductionDashboardGateway
  implements
    OnGatewayInit<ProductionDashboardServer>,
    OnGatewayConnection<ProductionDashboardSocket>
{
  @WebSocketServer()
  server!: ProductionDashboardServer;

  private readonly logger = new Logger(ProductionPlanningProductionDashboardGateway.name);

  constructor(
    @Inject(HUB_SESSION_MANAGER)
    private readonly hubSessionManager: IHubSessionManager,
    private readonly accessTokenLiveness: AccessTokenLivenessService,
    private readonly getPositionsService: ProductionPlanningGetProductionOrderPositionsService,
  ) {}

  /**
   * Registers the handshake authentication middleware on the namespace (D5). Runs once per
   * connection attempt, BEFORE Socket.IO acknowledges it: a missing/invalid/not-live token rejects
   * with `next(new Error('unauthorized'))` and no snapshot query ever runs for that socket; a live
   * token stores the account id on `socket.data.accountId` for `handleConnection` to read.
   */
  afterInit(server: ProductionDashboardServer): void {
    server.use(async (socket, next) => {
      const token = this.extractToken(socket);
      const verified = token ? this.hubSessionManager.verifyAccessToken(token) : null;

      if (!verified) {
        this.logger.warn(`[${socket.id}] rejected: missing or invalid access token`);
        next(new Error('unauthorized'));
        return;
      }

      try {
        await this.accessTokenLiveness.assertLive(verified.jti, verified.accountId);
      } catch (error) {
        // Fail closed: an InvalidTokenError is the expected refusal; anything else (the state
        // reader failing) also refuses the socket, and is logged because it is not a client fault.
        if (error instanceof InvalidTokenError) {
          this.logger.warn(`[${socket.id}] rejected: ${error.message}`);
        } else {
          this.logger.error(
            `[${socket.id}] rejected: liveness check failed`,
            error instanceof Error ? error.stack : String(error),
          );
        }
        next(new Error('unauthorized'));
        return;
      }

      socket.data.accountId = verified.accountId;
      next();
    });
  }

  async handleConnection(client: ProductionDashboardSocket): Promise<void> {
    // Guaranteed by the handshake middleware (D5): this handler only ever runs for a socket the
    // middleware already authenticated and stamped with an account id.
    const accountId = client.data.accountId as string;

    try {
      client.join(this.accountRoom(accountId));
      const positions = await this.getLivePositions(accountId);
      client.emit('positions:initial', positions);
    } catch (error) {
      // Guarded snapshot (D6): a failing query must not escape as an unhandled rejection, and
      // must not affect any other connected socket — log and drop this one connection only.
      this.logger.error(
        `[handleConnection] failed to build initial snapshot for account ${accountId}`,
        error instanceof Error ? error.stack : String(error),
      );
      client.disconnect(true);
    }
  }

  /**
   * Refreshes every account with at least one open socket in this namespace (D1): for each
   * `account:<id>` room found in `server.adapter.rooms` (D2), re-queries that account's live
   * positions (the SAME query `positions:initial` uses) and emits `positions:refresh` to its
   * room. Per-account try/catch: one account's query rejecting logs and skips only that account,
   * the rest of the round still runs. Awaited end-to-end so the caller (the live-push
   * subscriber's `@OnEvent` handler) sees a rejection instead of a floated promise.
   */
  async refreshConnectedAccounts(): Promise<void> {
    for (const accountId of this.connectedAccountIds()) {
      try {
        const positions = await this.getLivePositions(accountId);
        this.server.to(this.accountRoom(accountId)).emit('positions:refresh', positions);
      } catch (error) {
        this.logger.error(
          `[refreshConnectedAccounts] failed to refresh live positions for account ${accountId}`,
          error instanceof Error ? error.stack : String(error),
        );
      }
    }
  }

  /**
   * Single source of truth for the operator's live positions: header in
   * PROVISIONED/IN_PROGRESS/ON_HOLD, filtered by the m2m `accounts` relation. Shared by the
   * `positions:initial` snapshot and every `positions:refresh` push so both events carry the
   * same shape.
   */
  private async getLivePositions(
    accountId: string,
  ): Promise<ProductionPlanningProductionOrderPosition[]> {
    return await this.getPositionsService.main({
      where: {
        accounts: { id: { eq: accountId } },
        productionOrderHeader: { status: { in: LIVE_HEADER_STATUSES } },
      },
      relations: {
        productionOrderHeader: { relations: { product: true, productionCenter: true } },
      },
    } satisfies QueryStatement);
  }

  /** Account ids with at least one open socket, derived from the namespace adapter's rooms (D2). */
  private connectedAccountIds(): string[] {
    return [...this.server.adapter.rooms.keys()]
      .filter((room) => room.startsWith(ACCOUNT_ROOM_PREFIX))
      .map((room) => room.slice(ACCOUNT_ROOM_PREFIX.length));
  }

  private accountRoom(accountId: string): string {
    return `${ACCOUNT_ROOM_PREFIX}${accountId}`;
  }

  private extractToken(client: ProductionDashboardSocket): string | null {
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
