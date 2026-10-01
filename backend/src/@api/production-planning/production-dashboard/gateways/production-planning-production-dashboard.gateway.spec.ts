import { ProductionPlanningGetProductionOrderPositionsService } from '@app/production-planning/production-order-position/index.js';
import { HUB_SESSION_MANAGER } from '@aurora/modules/authentication/domain/ports/index.js';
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
    const moduleRef = await Test.createTestingModule({
      providers: [
        ProductionPlanningProductionDashboardGateway,
        { provide: HUB_SESSION_MANAGER, useValue: hubSessionManager },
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
      ) => void;
    }

    it('rejects with unauthorized when no token is present in the handshake', () => {
      const middleware = captureMiddleware();
      const socket = buildHandshakeSocket();
      const next = vi.fn();

      middleware(socket, next);

      expect(hubSessionManager.verifyAccessToken).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledWith(expect.objectContaining({ message: 'unauthorized' }));
      expect(socket.data.accountId).toBeUndefined();
    });

    it('rejects with unauthorized when the token fails verification', () => {
      const middleware = captureMiddleware();
      const socket = buildHandshakeSocket({ auth: { token: 'bad-token' } });
      hubSessionManager.verifyAccessToken.mockReturnValue(null);
      const next = vi.fn();

      middleware(socket, next);

      expect(hubSessionManager.verifyAccessToken).toHaveBeenCalledWith('bad-token');
      expect(next).toHaveBeenCalledWith(expect.objectContaining({ message: 'unauthorized' }));
      expect(socket.data.accountId).toBeUndefined();
    });

    it('accepts a valid token from handshake.auth.token: stores accountId and calls next with no argument', () => {
      const middleware = captureMiddleware();
      const socket = buildHandshakeSocket({ auth: { token: 'good-token' } });
      hubSessionManager.verifyAccessToken.mockReturnValue({
        jti: 'jti-1',
        accountId: 'account-1',
        actorId: null,
      });
      const next = vi.fn();

      middleware(socket, next);

      expect(socket.data.accountId).toBe('account-1');
      expect(next).toHaveBeenCalledWith();
    });

    it('accepts a valid token from the Authorization Bearer header fallback', () => {
      const middleware = captureMiddleware();
      const socket = buildHandshakeSocket({ headers: { authorization: 'Bearer header-token' } });
      hubSessionManager.verifyAccessToken.mockReturnValue({
        jti: 'jti-2',
        accountId: 'account-2',
        actorId: null,
      });
      const next = vi.fn();

      middleware(socket, next);

      expect(hubSessionManager.verifyAccessToken).toHaveBeenCalledWith('header-token');
      expect(socket.data.accountId).toBe('account-2');
      expect(next).toHaveBeenCalledWith();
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
