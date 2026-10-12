import { ProductionPlanningGetProductionOrderPositionsService } from '@app/production-planning/production-order-position/index.js';
import {
  ACCESS_TOKEN_STATE_READER,
  ACCOUNT_LOADER,
  HUB_SESSION_MANAGER,
} from '@aurora/modules/authentication/domain/ports/index.js';
import { AccessTokenLivenessService } from '@aurora/modules/authentication/infrastructure/strategies/index.js';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Test } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { ProductionPlanningProductionDashboardGateway } from './production-planning-production-dashboard.gateway.js';

describe('ProductionPlanningProductionDashboardGateway', () => {
  let gateway: ProductionPlanningProductionDashboardGateway;
  const hubSessionManager = {
    verifyAccessToken: vi.fn(),
    verifyHubSession: vi.fn(),
    signHubSession: vi.fn(),
  };
  const getPositionsService = { main: vi.fn() };
  // The REAL liveness service runs over these three fakes, so the revoked/missing/inactive cases
  // below exercise the same check the HTTP guard applies, not a mock of it.
  const accessTokenStateReader = { findById: vi.fn() };
  const accountLoader = { loadById: vi.fn() };
  const cache = { get: vi.fn(), set: vi.fn() };

  function buildHandshakeSocket(
    overrides: Partial<{ auth: Record<string, unknown>; headers: Record<string, unknown> }> = {},
  ) {
    return {
      id: 'socket-1',
      handshake: {
        auth: overrides.auth ?? {},
        headers: overrides.headers ?? {},
      },
      data: {} as { accountId?: string },
    };
  }

  function buildClient(accountId: string) {
    return {
      id: 'socket-1',
      handshake: { auth: {}, headers: {} },
      data: { accountId },
      join: vi.fn(),
      emit: vi.fn(),
      disconnect: vi.fn(),
    };
  }

  beforeEach(async () => {
    vi.clearAllMocks();
    cache.get.mockResolvedValue(undefined);
    const moduleRef = await Test.createTestingModule({
      providers: [
        ProductionPlanningProductionDashboardGateway,
        AccessTokenLivenessService,
        { provide: HUB_SESSION_MANAGER, useValue: hubSessionManager },
        { provide: ACCESS_TOKEN_STATE_READER, useValue: accessTokenStateReader },
        { provide: ACCOUNT_LOADER, useValue: accountLoader },
        { provide: CACHE_MANAGER, useValue: cache },
        {
          provide: ProductionPlanningGetProductionOrderPositionsService,
          useValue: getPositionsService,
        },
      ],
    }).compile();

    gateway = moduleRef.get(ProductionPlanningProductionDashboardGateway);
  });

  describe('afterInit — handshake middleware (D5)', () => {
    function captureMiddleware() {
      const use = vi.fn();
      gateway.afterInit({ use } as unknown as Parameters<typeof gateway.afterInit>[0]);
      expect(use).toHaveBeenCalledTimes(1);
      return use.mock.calls[0][0] as (
        socket: ReturnType<typeof buildHandshakeSocket>,
        next: (err?: Error) => void,
      ) => Promise<void>;
    }

    const verifiedToken = (jti: string, accountId: string) =>
      hubSessionManager.verifyAccessToken.mockReturnValue({ jti, accountId, actorId: null });
    const liveRow = (accountId: string, overrides: Record<string, unknown> = {}) =>
      accessTokenStateReader.findById.mockResolvedValue({
        accountId,
        isRevoked: false,
        expiresAt: new Date(Date.now() + 60_000).toISOString(),
        ...overrides,
      });
    const activeAccount = (id: string, isActive = true) =>
      accountLoader.loadById.mockResolvedValue({ id, isActive });

    it('rejects with unauthorized when no token is present in the handshake', async () => {
      const middleware = captureMiddleware();
      const socket = buildHandshakeSocket();
      const next = vi.fn();

      await middleware(socket, next);

      expect(hubSessionManager.verifyAccessToken).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledWith(expect.objectContaining({ message: 'unauthorized' }));
      expect(socket.data.accountId).toBeUndefined();
    });

    it('rejects with unauthorized when the token fails verification', async () => {
      const middleware = captureMiddleware();
      const socket = buildHandshakeSocket({ auth: { token: 'bad-token' } });
      hubSessionManager.verifyAccessToken.mockReturnValue(null);
      const next = vi.fn();

      await middleware(socket, next);

      expect(hubSessionManager.verifyAccessToken).toHaveBeenCalledWith('bad-token');
      expect(accessTokenStateReader.findById).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledWith(expect.objectContaining({ message: 'unauthorized' }));
      expect(socket.data.accountId).toBeUndefined();
    });

    it('accepts a live token from handshake.auth.token: stores accountId and calls next with no argument', async () => {
      const middleware = captureMiddleware();
      const socket = buildHandshakeSocket({ auth: { token: 'good-token' } });
      verifiedToken('jti-1', 'account-1');
      liveRow('account-1');
      activeAccount('account-1');
      const next = vi.fn();

      await middleware(socket, next);

      expect(accessTokenStateReader.findById).toHaveBeenCalledWith('jti-1');
      expect(socket.data.accountId).toBe('account-1');
      expect(next).toHaveBeenCalledWith();
    });

    it('accepts a live token from the Authorization Bearer header fallback', async () => {
      const middleware = captureMiddleware();
      const socket = buildHandshakeSocket({ headers: { authorization: 'Bearer header-token' } });
      verifiedToken('jti-2', 'account-2');
      liveRow('account-2');
      activeAccount('account-2');
      const next = vi.fn();

      await middleware(socket, next);

      expect(hubSessionManager.verifyAccessToken).toHaveBeenCalledWith('header-token');
      expect(socket.data.accountId).toBe('account-2');
      expect(next).toHaveBeenCalledWith();
    });

    describe('liveness of a signature-valid token (same check as the HTTP guard)', () => {
      it.each([
        ['revoked', () => liveRow('account-1', { isRevoked: true })],
        ['missing', () => accessTokenStateReader.findById.mockResolvedValue(null)],
        [
          'expired',
          () => liveRow('account-1', { expiresAt: new Date(Date.now() - 60_000).toISOString() }),
        ],
        ['bound to another account', () => liveRow('someone-else')],
      ])('refuses a token whose row is %s', async (_label, arrange) => {
        const middleware = captureMiddleware();
        const socket = buildHandshakeSocket({ auth: { token: 'signed-token' } });
        verifiedToken('jti-1', 'account-1');
        arrange();
        activeAccount('account-1');
        const next = vi.fn();

        await middleware(socket, next);

        expect(next).toHaveBeenCalledTimes(1);
        expect(next).toHaveBeenCalledWith(expect.objectContaining({ message: 'unauthorized' }));
        expect(socket.data.accountId).toBeUndefined();
      });

      it('refuses a token of an inactive account even with a live row', async () => {
        const middleware = captureMiddleware();
        const socket = buildHandshakeSocket({ auth: { token: 'signed-token' } });
        verifiedToken('jti-1', 'account-1');
        liveRow('account-1');
        activeAccount('account-1', false);
        const next = vi.fn();

        await middleware(socket, next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ message: 'unauthorized' }));
        expect(socket.data.accountId).toBeUndefined();
      });

      it('refuses (fail closed) when the state reader itself fails', async () => {
        const middleware = captureMiddleware();
        const socket = buildHandshakeSocket({ auth: { token: 'signed-token' } });
        verifiedToken('jti-1', 'account-1');
        accessTokenStateReader.findById.mockRejectedValue(new Error('db down'));
        const next = vi.fn();

        await middleware(socket, next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ message: 'unauthorized' }));
        expect(socket.data.accountId).toBeUndefined();
      });
    });
  });

  describe('handleConnection', () => {
    it('joins the account room and emits positions:initial for an authenticated socket', async () => {
      const client = buildClient('account-1');
      getPositionsService.main.mockResolvedValue([{ id: 'pos-1' }]);

      await gateway.handleConnection(client);

      expect(client.join).toHaveBeenCalledWith('account:account-1');
      expect(getPositionsService.main).toHaveBeenCalledWith({
        where: {
          accounts: { id: { eq: 'account-1' } },
          productionOrderHeader: { status: { in: ['PROVISIONED', 'IN_PROGRESS', 'ON_HOLD'] } },
        },
        relations: {
          productionOrderHeader: { relations: { product: true, productionCenter: true } },
        },
      });
      expect(client.emit).toHaveBeenCalledWith('positions:initial', [{ id: 'pos-1' }]);
      expect(client.disconnect).not.toHaveBeenCalled();
    });

    it('resolves (does not reject), logs with the account id, and disconnects the socket when the snapshot query rejects', async () => {
      const client = buildClient('account-1');
      const errorSpy = vi
        .spyOn(
          (gateway as unknown as { logger: { error: (...args: unknown[]) => void } }).logger,
          'error',
        )
        .mockImplementation(() => undefined);
      getPositionsService.main.mockRejectedValue(new Error('db unreachable'));

      await expect(gateway.handleConnection(client)).resolves.toBeUndefined();

      expect(errorSpy).toHaveBeenCalledWith(
        expect.stringContaining('account-1'),
        expect.anything(),
      );
      expect(client.disconnect).toHaveBeenCalledWith(true);
      expect(client.emit).not.toHaveBeenCalledWith('positions:initial', expect.anything());
    });
  });

  describe('refreshConnectedAccounts', () => {
    let emit: Mock;
    let to: Mock;

    function setServerRooms(roomNames: string[]) {
      emit = vi.fn();
      to = vi.fn().mockReturnValue({ emit });
      const rooms = new Map<string, Set<string>>();
      for (const room of roomNames) {
        rooms.set(room, new Set(['socket-x']));
      }
      (gateway as unknown as { server: unknown }).server = { to, adapter: { rooms } };
    }

    it('queries live positions for every account: room in server.adapter.rooms and emits positions:refresh to each — a bare socket-id room is ignored', async () => {
      setServerRooms(['account:a', 'account:b', 'socket-id-bare']);
      const positionsByAccount: Record<string, unknown[]> = {
        a: [{ id: 'pos-1' }],
        b: [{ id: 'pos-2' }],
      };
      getPositionsService.main.mockImplementation(
        ({ where }: { where: { accounts: { id: { eq: string } } } }) =>
          Promise.resolve(positionsByAccount[where.accounts.id.eq]),
      );

      await gateway.refreshConnectedAccounts();

      // Same filter/relations the positions:initial snapshot uses.
      expect(getPositionsService.main).toHaveBeenCalledWith({
        where: {
          accounts: { id: { eq: 'a' } },
          productionOrderHeader: { status: { in: ['PROVISIONED', 'IN_PROGRESS', 'ON_HOLD'] } },
        },
        relations: {
          productionOrderHeader: { relations: { product: true, productionCenter: true } },
        },
      });
      expect(to).toHaveBeenCalledWith('account:a');
      expect(to).toHaveBeenCalledWith('account:b');
      expect(to).not.toHaveBeenCalledWith('socket-id-bare');
      expect(emit).toHaveBeenCalledTimes(2);
      expect(emit).toHaveBeenCalledWith('positions:refresh', [{ id: 'pos-1' }]);
      expect(emit).toHaveBeenCalledWith('positions:refresh', [{ id: 'pos-2' }]);
    });

    it('does not query when there are no account rooms open', async () => {
      setServerRooms([]);

      await gateway.refreshConnectedAccounts();

      expect(getPositionsService.main).not.toHaveBeenCalled();
      expect(to).not.toHaveBeenCalled();
    });

    it('per-account resilience: one account rejecting does not stop the remaining accounts from being refreshed, and the failure is logged with its account id', async () => {
      setServerRooms(['account:a', 'account:b']);
      const errorSpy = vi
        .spyOn(
          (gateway as unknown as { logger: { error: (...args: unknown[]) => void } }).logger,
          'error',
        )
        .mockImplementation(() => undefined);
      getPositionsService.main.mockImplementation(
        ({ where }: { where: { accounts: { id: { eq: string } } } }) => {
          if (where.accounts.id.eq === 'a') {
            return Promise.reject(new Error('db unreachable'));
          }
          return Promise.resolve([{ id: 'pos-2' }]);
        },
      );

      await gateway.refreshConnectedAccounts();

      expect(errorSpy).toHaveBeenCalledWith(
        expect.stringContaining('for account a'),
        expect.anything(),
      );
      expect(to).toHaveBeenCalledWith('account:b');
      expect(emit).toHaveBeenCalledWith('positions:refresh', [{ id: 'pos-2' }]);
      expect(to).not.toHaveBeenCalledWith('account:a');
    });
  });
});
