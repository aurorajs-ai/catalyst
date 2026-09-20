import { Test } from '@nestjs/testing';
import { ProductionPlanningGetProductionOrderPositionsService } from '@app/production-planning/production-order-position/index.js';
import { ProductionPlanningProductionDashboardGateway } from '../gateways/production-planning-production-dashboard.gateway.js';
import { ProductionPlanningPositionLivePushSubscriber } from './production-planning-position-live-push.subscriber.js';

describe('ProductionPlanningPositionLivePushSubscriber', () => {
  let subscriber: ProductionPlanningPositionLivePushSubscriber;
  const getPositionsService = { main: vi.fn() };
  const gateway = { notifyPositionChange: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ProductionPlanningPositionLivePushSubscriber,
        { provide: ProductionPlanningGetProductionOrderPositionsService, useValue: getPositionsService },
        { provide: ProductionPlanningProductionDashboardGateway, useValue: gateway },
      ],
    }).compile();

    subscriber = moduleRef.get(ProductionPlanningPositionLivePushSubscriber);
  });

  it('re-resolves the affected accounts from the position id and notifies the gateway (created event, full-entity payload)', async () => {
    getPositionsService.main.mockResolvedValue([
      { id: 'pos-1', accounts: [{ id: 'acc-1' }, { id: 'acc-2' }] },
    ]);

    await subscriber.onPositionCreated({ payload: { id: 'pos-1' }, meta: {} });

    expect(getPositionsService.main).toHaveBeenCalledWith({
      where: { id: { eq: 'pos-1' } },
      relations: { accounts: true },
    });
    expect(gateway.notifyPositionChange).toHaveBeenCalledWith(['acc-1', 'acc-2']);
  });

  it('accepts a bare position id payload (close/finish-production emission shape)', async () => {
    getPositionsService.main.mockResolvedValue([{ id: 'pos-2', accounts: [{ id: 'acc-3' }] }]);

    await subscriber.onPositionUpdated({ payload: 'pos-2', meta: {} });

    expect(getPositionsService.main).toHaveBeenCalledWith({
      where: { id: { eq: 'pos-2' } },
      relations: { accounts: true },
    });
    expect(gateway.notifyPositionChange).toHaveBeenCalledWith(['acc-3']);
  });

  it('does not notify when the position has no assigned operators', async () => {
    getPositionsService.main.mockResolvedValue([{ id: 'pos-3', accounts: [] }]);

    await subscriber.onPositionUpdated({ payload: 'pos-3', meta: {} });

    expect(gateway.notifyPositionChange).not.toHaveBeenCalled();
  });

  it('does not notify when the position is not found (deleted race)', async () => {
    getPositionsService.main.mockResolvedValue([]);

    await subscriber.onPositionUpdated({ payload: 'missing-id', meta: {} });

    expect(gateway.notifyPositionChange).not.toHaveBeenCalled();
  });

  it('normalizes an ARRAY payload (bulk create-positions, returnInputPayload: true) into a SINGLE deduplicated notify covering every affected account (round 2 INFO fix + code-review batching)', async () => {
    getPositionsService.main.mockImplementation(({ where }: { where: { id: { eq: string } } }) => {
      const byId: Record<string, unknown[]> = {
        'pos-bulk-1': [{ id: 'pos-bulk-1', accounts: [{ id: 'acc-1' }] }],
        'pos-bulk-2': [{ id: 'pos-bulk-2', accounts: [{ id: 'acc-2' }] }],
      };
      return Promise.resolve(byId[where.id.eq] ?? []);
    });

    await subscriber.onPositionCreated({
      payload: [{ id: 'pos-bulk-1' }, { id: 'pos-bulk-2' }],
      meta: {},
    });

    expect(getPositionsService.main).toHaveBeenCalledWith({
      where: { id: { eq: 'pos-bulk-1' } },
      relations: { accounts: true },
    });
    expect(getPositionsService.main).toHaveBeenCalledWith({
      where: { id: { eq: 'pos-bulk-2' } },
      relations: { accounts: true },
    });
    // ONE notify with the UNION of affected accounts — not one notify per position.
    expect(gateway.notifyPositionChange).toHaveBeenCalledTimes(1);
    expect(gateway.notifyPositionChange).toHaveBeenCalledWith(['acc-1', 'acc-2']);
  });

  it('deduplicates accounts across a bulk payload: N positions of the same operator produce ONE refresh for that account (code-review finding 2)', async () => {
    getPositionsService.main.mockImplementation(({ where }: { where: { id: { eq: string } } }) =>
      Promise.resolve([{ id: where.id.eq, accounts: [{ id: 'acc-shared' }] }]),
    );

    await subscriber.onPositionCreated({
      payload: [{ id: 'pos-1' }, { id: 'pos-2' }, { id: 'pos-3' }],
      meta: {},
    });

    expect(gateway.notifyPositionChange).toHaveBeenCalledTimes(1);
    expect(gateway.notifyPositionChange).toHaveBeenCalledWith(['acc-shared']);
  });

  it('per-id resilience: one position id whose account resolution rejects does not prevent the push for the remaining ids, and the failure is logged (code-review finding 1)', async () => {
    const errorSpy = vi
      .spyOn(
        (subscriber as unknown as { logger: { error: (...args: unknown[]) => void } }).logger,
        'error',
      )
      .mockImplementation(() => undefined);
    getPositionsService.main.mockImplementation(({ where }: { where: { id: { eq: string } } }) => {
      if (where.id.eq === 'pos-broken') {
        return Promise.reject(new Error('db unreachable'));
      }
      return Promise.resolve([{ id: where.id.eq, accounts: [{ id: 'acc-ok' }] }]);
    });

    await subscriber.onPositionCreated({
      payload: [{ id: 'pos-broken' }, { id: 'pos-ok' }],
      meta: {},
    });

    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('pos-broken'), expect.anything());
    expect(gateway.notifyPositionChange).toHaveBeenCalledTimes(1);
    expect(gateway.notifyPositionChange).toHaveBeenCalledWith(['acc-ok']);
  });

  it('awaits gateway.notifyPositionChange so a rejection propagates to the OnEvent wrapper instead of being floated (round 2 INFO fix)', async () => {
    getPositionsService.main.mockResolvedValue([{ id: 'pos-1', accounts: [{ id: 'acc-1' }] }]);
    gateway.notifyPositionChange.mockRejectedValue(new Error('socket push failed'));

    await expect(
      subscriber.onPositionUpdated({ payload: { id: 'pos-1' }, meta: {} }),
    ).rejects.toThrow('socket push failed');
  });
});
