import {
  ProductionPlanningProductionOrderHeaderStatusEnum,
  ProductionPlanningProductionOrderPosition,
} from '@api/graphql.js';
import { ProductionPlanningGetProductionOrderPositionsService } from '@app/production-planning/production-order-position/index.js';
// Sub-barrel import (not the module root `@aurora/modules`): the root barrel drags the full
// `AuthenticationModule` implementation graph, which pulls `jwks-rsa` (ESM, untransformed by
// ts-jest — project memory "Jest + @Auth ESM limitation"). `domain/ports` is contracts-only
// (interfaces + Symbol tokens, zero side-effects) — see HR-BARRELS-001 case 2.
import {
  HUB_SESSION_MANAGER,
  type IHubSessionManager,
} from '@aurora/modules/authentication/domain/ports/index.js';
import { QueryStatement } from '@aurorajs.dev/core-back';
import { Inject, Logger } from '@nestjs/common';
import { OnGatewayConnection, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';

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
  join(room: string): void;
  emit(event: string, payload: unknown): void;
  disconnect(close?: boolean): void;
}

export interface ProductionDashboardServer {
  to(room: string): { emit(event: string, payload: unknown): void };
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

/**
 * First WebSocket gateway in the repo. Namespace `/production-dashboard`. Auth is manual (no
 * `@Auth` guard chain — sockets don't go through the REST/GraphQL execution context): the JWT
 * carried in the handshake (`auth.token`, falling back to an `Authorization: Bearer` header) is
 * verified via `IHubSessionManager.verifyAccessToken` — the SAME RS256 verifier
 * `OAuthSessionController`/`OAuthHubSessionService` already use for the hub session-establishment
 * flow (`@aurora/modules/authentication`), reused here instead of re-implementing JWT
 * verification (D6 — evaluated before repeating the legacy manual `readFileSync` pattern).
 *
 * On connect: joins the room `account:<accountId>` and emits `positions:initial` with the
 * operator's live positions (header in PROVISIONED/IN_PROGRESS/ON_HOLD, filtered by the m2m
 * `accounts` relation). `notifyPositionChange` re-emits `positions:refresh` to the affected
 * account rooms — wired to the domain events of `production-order-position` (D7), not called
 * from here directly.
 */
@WebSocketGateway({ namespace: '/production-dashboard', cors: productionDashboardCors })
export class ProductionPlanningProductionDashboardGateway
  implements OnGatewayConnection<ProductionDashboardSocket>
{
  @WebSocketServer()
  server!: ProductionDashboardServer;

  private readonly logger = new Logger(ProductionPlanningProductionDashboardGateway.name);

  constructor(
    @Inject(HUB_SESSION_MANAGER)
    private readonly hubSessionManager: IHubSessionManager,
    private readonly getPositionsService: ProductionPlanningGetProductionOrderPositionsService,
  ) {}

  async handleConnection(client: ProductionDashboardSocket): Promise<void> {
    const token = this.extractToken(client);
    const accountId = token ? this.hubSessionManager.verifyAccessToken(token) : null;

    if (!accountId) {
      this.logger.warn(`[${client.id}] rejected: missing or invalid access token`);
      client.disconnect(true);
      return;
    }

    client.join(this.accountRoom(accountId));

    const positions = await this.getLivePositions(accountId);

    client.emit('positions:initial', positions);
  }

  /**
   * Re-emits `positions:refresh` to every affected operator's room. Called by the domain-event
   * subscriber wired in `production-planning.module.ts` (created/updated events of
   * `production-order-position`) — kept decoupled from the domain here (D7).
   *
   * The payload is the account's CURRENT live-positions array — the exact same query the
   * `positions:initial` snapshot uses — so the client can replace its state wholesale and stay
   * dumb (no client-side re-fetch on refresh).
   */
  async notifyPositionChange(accountIds: string[]): Promise<void> {
    for (const accountId of accountIds) {
      try {
        const positions = await this.getLivePositions(accountId);
        this.server.to(this.accountRoom(accountId)).emit('positions:refresh', positions);
      } catch (error) {
        // Per-account resilience: one account's refresh failing (e.g. a transient DB error)
        // must not abort the fan-out for the remaining accounts in this batch.
        this.logger.error(
          `[notifyPositionChange] failed to refresh live positions for account ${accountId}`,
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

  private accountRoom(accountId: string): string {
    return `account:${accountId}`;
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
