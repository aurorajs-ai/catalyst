import { Test } from '@nestjs/testing';
import { HUB_SESSION_MANAGER } from '@aurora/modules/authentication/domain/ports';
import { ProductionPlanningGetProductionOrderPositionsService } from '@app/production-planning/production-order-position';
import { ProductionPlanningProductionDashboardGateway } from './production-planning-production-dashboard.gateway';

describe('ProductionPlanningProductionDashboardGateway', () => {
  let gateway: ProductionPlanningProductionDashboardGateway;
  const hubSessionManager = { verifyAccessToken: jest.fn(), verifyHubSession: jest.fn(), signHubSession: jest.fn() };
  const getPositionsService = { main: jest.fn() };

  function buildClient(overrides: Partial<{ auth: Record<string, unknown>; headers: Record<string, unknown> }> = {}) {
    return {
      id: 'socket-1',
      handshake: {
        auth: overrides.auth ?? {},
        headers: overrides.headers ?? {},
      },
      join: jest.fn(),
      emit: jest.fn(),
      disconnect: jest.fn(),
    };
  }

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ProductionPlanningProductionDashboardGateway,
        { provide: HUB_SESSION_MANAGER, useValue: hubSessionManager },
        { provide: ProductionPlanningGetProductionOrderPositionsService, useValue: getPositionsService },
      ],
    }).compile();

    gateway = moduleRef.get(ProductionPlanningProductionDashboardGateway);
  });

  describe('handleConnection', () => {
    it('disconnects the client when no token is present in the handshake', async () => {
      const client = buildClient();

      await gateway.handleConnection(client);

      expect(hubSessionManager.verifyAccessToken).not.toHaveBeenCalled();
      expect(client.disconnect).toHaveBeenCalledWith(true);
      expect(client.join).not.toHaveBeenCalled();
    });

    it('disconnects the client when the token fails verification', async () => {
      const client = buildClient({ auth: { token: 'bad-token' } });
      hubSessionManager.verifyAccessToken.mockReturnValue(null);

      await gateway.handleConnection(client);

      expect(hubSessionManager.verifyAccessToken).toHaveBeenCalledWith('bad-token');
      expect(client.disconnect).toHaveBeenCalledWith(true);
      expect(client.join).not.toHaveBeenCalled();
    });

    it('reads the token from handshake.auth.token, joins the account room, and emits positions:initial', async () => {
      const client = buildClient({ auth: { token: 'good-token' } });
      hubSessionManager.verifyAccessToken.mockReturnValue('account-1');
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

    it('falls back to the Authorization Bearer header when handshake.auth.token is absent', async () => {
      const client = buildClient({ headers: { authorization: 'Bearer header-token' } });
      hubSessionManager.verifyAccessToken.mockReturnValue('account-2');
      getPositionsService.main.mockResolvedValue([]);

      await gateway.handleConnection(client);

      expect(hubSessionManager.verifyAccessToken).toHaveBeenCalledWith('header-token');
      expect(client.join).toHaveBeenCalledWith('account:account-2');
    });
  });

  describe('notifyPositionChange', () => {
    it('re-queries each account live positions (same filter as positions:initial) and emits the ARRAY to its room', async () => {
      const emit = jest.fn();
      const to = jest.fn().mockReturnValue({ emit });
      (gateway as unknown as { server: { to: typeof to } }).server = { to };
      const positionsByAccount: Record<string, unknown[]> = {
        'account-1': [{ id: 'pos-1' }, { id: 'pos-2' }],
        'account-2': [{ id: 'pos-3' }],
      };
      getPositionsService.main.mockImplementation(
        ({ where }: { where: { accounts: { id: { eq: string } } } }) =>
          Promise.resolve(positionsByAccount[where.accounts.id.eq]),
      );

      await gateway.notifyPositionChange(['account-1', 'account-2']);

      // The refresh MUST reuse the SAME live-positions query the positions:initial snapshot uses.
      expect(getPositionsService.main).toHaveBeenCalledWith({
        where: {
          accounts: { id: { eq: 'account-1' } },
          productionOrderHeader: { status: { in: ['PROVISIONED', 'IN_PROGRESS', 'ON_HOLD'] } },
        },
        relations: {
          productionOrderHeader: { relations: { product: true, productionCenter: true } },
        },
      });
      expect(to).toHaveBeenCalledWith('account:account-1');
      expect(to).toHaveBeenCalledWith('account:account-2');
      expect(emit).toHaveBeenCalledTimes(2);
      // Payload contract: the emitted value is the positions ARRAY — a `{}` regression must fail here.
      expect(emit).toHaveBeenCalledWith('positions:refresh', [{ id: 'pos-1' }, { id: 'pos-2' }]);
      expect(emit).toHaveBeenCalledWith('positions:refresh', [{ id: 'pos-3' }]);
    });

    it('is a no-op for an empty accountIds array', async () => {
      const emit = jest.fn();
      const to = jest.fn().mockReturnValue({ emit });
      (gateway as unknown as { server: { to: typeof to } }).server = { to };

      await gateway.notifyPositionChange([]);

      expect(to).not.toHaveBeenCalled();
      expect(getPositionsService.main).not.toHaveBeenCalled();
    });

    it('per-account resilience: one account rejecting does not stop the remaining accounts from being refreshed, and the failure is logged (round 2 INFO fix)', async () => {
      const emit = jest.fn();
      const to = jest.fn().mockReturnValue({ emit });
      (gateway as unknown as { server: { to: typeof to } }).server = { to };
      const errorSpy = jest
        .spyOn((gateway as unknown as { logger: { error: (...args: unknown[]) => void } }).logger, 'error')
        .mockImplementation(() => undefined);

      getPositionsService.main.mockImplementation(
        ({ where }: { where: { accounts: { id: { eq: string } } } }) => {
          if (where.accounts.id.eq === 'account-1') {
            return Promise.reject(new Error('db unreachable'));
          }
          return Promise.resolve([{ id: 'pos-2' }]);
        },
      );

      await gateway.notifyPositionChange(['account-1', 'account-2']);

      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('account-1'), expect.anything());
      expect(to).toHaveBeenCalledWith('account:account-2');
      expect(emit).toHaveBeenCalledWith('positions:refresh', [{ id: 'pos-2' }]);
      expect(to).not.toHaveBeenCalledWith('account:account-1');
    });
  });
});
