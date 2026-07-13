import { Test } from '@nestjs/testing';
import { ProductionPlanningGetProductionOrderPositionsService } from '@app/production-planning/production-order-position';
import { ProductionPlanningProductionDashboardGateway } from '../gateways/production-planning-production-dashboard.gateway';
import { ProductionPlanningPositionLivePushSubscriber } from './production-planning-position-live-push.subscriber';

describe('ProductionPlanningPositionLivePushSubscriber', () => {
  let subscriber: ProductionPlanningPositionLivePushSubscriber;
  const getPositionsService = { main: jest.fn() };
  const gateway = { notifyPositionChange: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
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

  it('normalizes an ARRAY payload (bulk create-positions, returnInputPayload: true) into one push per id (round 2 INFO fix)', async () => {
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
    expect(gateway.notifyPositionChange).toHaveBeenCalledWith(['acc-1']);
    expect(gateway.notifyPositionChange).toHaveBeenCalledWith(['acc-2']);
    expect(gateway.notifyPositionChange).toHaveBeenCalledTimes(2);
  });

  it('awaits gateway.notifyPositionChange so a rejection propagates to the OnEvent wrapper instead of being floated (round 2 INFO fix)', async () => {
    getPositionsService.main.mockResolvedValue([{ id: 'pos-1', accounts: [{ id: 'acc-1' }] }]);
    gateway.notifyPositionChange.mockRejectedValue(new Error('socket push failed'));

    await expect(
      subscriber.onPositionUpdated({ payload: { id: 'pos-1' }, meta: {} }),
    ).rejects.toThrow('socket push failed');
  });
});
