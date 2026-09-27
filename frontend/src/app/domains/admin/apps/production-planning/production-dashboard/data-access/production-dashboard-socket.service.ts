import { inject, OnDestroy, Service, signal } from '@angular/core';
import { SessionRecoveryCoordinatorService, TokenStore } from '@aurora';
import type { ProductionPlanningProductionOrderPosition } from '@src/src/app/aurora.types';
import { environment } from '@src/src/environments/environment';
import { io, type Socket } from 'socket.io-client';

const GATEWAY_NAMESPACE = '/production-dashboard';

/**
 * Derives the WebSocket base URL for the `production-dashboard` gateway from
 * the REST API base URL: strips a trailing `/api` segment (if present) and
 * appends the gateway namespace. socket.io-client resolves `http(s)://` to
 * `ws(s)://` automatically.
 */
export function productionDashboardSocketUrl(restApiUrl: string): string {
  return restApiUrl.replace(/\/api$/, '') + GATEWAY_NAMESPACE;
}

/**
 * Client for the `production-dashboard` WebSocket gateway (see the
 * `production-planning-realtime-dashboard` capability spec). Connects with
 * infinite reconnection (a planning-floor tablet may lose wifi for minutes),
 * authenticates via JWT in the handshake (`auth.token`, read fresh from
 * `TokenStore` on every attempt), and exposes the operator's positions as a
 * signal fed by `positions:initial` (snapshot on connect) and
 * `positions:refresh` (live push on `production-order-position` domain
 * events, server-side). On an `unauthorized` handshake rejection (design D7,
 * `complete-production-dashboard-live-push`), hands the failure to
 * `SessionRecoveryCoordinatorService` once per attempt instead of looping
 * forever against an expired token.
 */
@Service()
export class ProductionDashboardSocketService implements OnDestroy {
  private readonly tokenStore = inject(TokenStore);
  private readonly sessionRecovery = inject(SessionRecoveryCoordinatorService);

  /** Full array of positions — replaced wholesale on every `initial`/`refresh` event. */
  readonly positions = signal<ProductionPlanningProductionOrderPosition[]>([]);
  readonly connected = signal(false);

  private socket: Socket | null = null;
  /** Identity generation stamped by the `auth` callback for the connection attempt in flight. */
  private attemptGeneration = 0;
  /** Guards against asking the coordinator twice for the same expired credential: set once a
   * `retry` outcome reconnects, cleared on the next successful `connect` (design D7). */
  private retryPending = false;

  connect(): void {
    if (this.socket?.connected) return;

    this.socket = io(productionDashboardSocketUrl(environment.api.rest), {
      // A callback, not a static object: socket.io-client evaluates it on every connection
      // attempt (initial and reconnections), so a token refreshed after connect is picked up
      // without recreating the socket.
      auth: (cb: (data: object) => void) => {
        this.attemptGeneration = this.tokenStore.identityGeneration();
        cb({ token: this.tokenStore.accessToken() });
      },
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    this.socket.on('connect', () => {
      this.connected.set(true);
      this.retryPending = false;
    });
    this.socket.on('disconnect', () => this.connected.set(false));

    this.socket.on(
      'positions:initial',
      (positions: ProductionPlanningProductionOrderPosition[]) => {
        this.positions.set(positions);
      },
    );

    this.socket.on(
      'positions:refresh',
      (positions: ProductionPlanningProductionOrderPosition[]) => {
        this.positions.set(positions);
      },
    );

    this.socket.on('connect_error', (error: Error) => this.handleConnectError(error));
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.connected.set(false);
      // Service is an app-wide singleton (@Service()): without this reset, the next operator to
      // open production-dashboard would query events for the PREVIOUS operator's live batch ids.
      this.positions.set([]);
    }
  }

  ngOnDestroy(): void {
    this.disconnect();
  }

  /**
   * Reacts to a rejected handshake (design D7). A rejection other than `unauthorized` (transport
   * failure) is left to the manager's own automatic reconnection. An `unauthorized` rejection asks
   * `SessionRecoveryCoordinatorService` once per attempt, stamped with that attempt's identity
   * generation: `retry` reconnects with the refreshed token; `terminate`, or a second consecutive
   * `unauthorized` right after a `retry` (the coordinator cannot fix a token it just issued),
   * stops the socket instead of asking again.
   */
  private handleConnectError(error: Error): void {
    if (error.message !== 'unauthorized') {
      // eslint-disable-next-line no-console
      console.error('[ProductionDashboardSocket] Connection error:', error.message);
      return;
    }

    if (this.retryPending) {
      this.disconnect();
      return;
    }

    this.sessionRecovery.recoverForOperation(this.attemptGeneration).subscribe((outcome) => {
      if (outcome === 'retry') {
        this.retryPending = true;
        this.socket?.connect();
      } else {
        this.disconnect();
      }
    });
  }
}
