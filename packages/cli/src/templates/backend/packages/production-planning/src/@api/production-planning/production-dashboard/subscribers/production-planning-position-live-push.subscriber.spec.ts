import { Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ProductionPlanningProductionDashboardGateway } from '../gateways/production-planning-production-dashboard.gateway.js';
import { ProductionPlanningPositionLivePushSubscriber } from './production-planning-position-live-push.subscriber.js';

// One topic per trigger event this change adds (D1): the payload shape never matters any more —
// every trigger, whatever its payload, just calls gateway.refreshConnectedAccounts().
const TRIGGER_TOPICS = [
  ['productionOrderPosition.created', 'onPositionCreated'],
  ['productionOrderPosition.updated', 'onPositionUpdated'],
  ['productionOrderPosition.deleted', 'onPositionDeleted'],
  ['accountProductionOrderPosition.created', 'onAccountProductionOrderPositionCreated'],
  ['accountProductionOrderPosition.deleted', 'onAccountProductionOrderPositionDeleted'],
  ['productionOrderHeader.updated', 'onProductionOrderHeaderUpdated'],
  ['productionOrderHeader.deleted', 'onProductionOrderHeaderDeleted'],
] as const;

// Payload shapes a caller could plausibly emit: a full entity, a bare id, a bulk array, or an
// empty array. The subscriber must not care — it never reads `event.payload` any more.
const PAYLOAD_SHAPES = [
  ['a full entity', { id: 'pos-1' }],
  ['a bare id', 'pos-1'],
  ['a bulk array', [{ id: 'pos-1' }, { id: 'pos-2' }]],
  ['an empty array', []],
] as const;

describe('ProductionPlanningPositionLivePushSubscriber', () => {
  let subscriber: ProductionPlanningPositionLivePushSubscriber;
  const gateway = { refreshConnectedAccounts: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    gateway.refreshConnectedAccounts.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        ProductionPlanningPositionLivePushSubscriber,
        { provide: ProductionPlanningProductionDashboardGateway, useValue: gateway },
      ],
    }).compile();

    subscriber = moduleRef.get(ProductionPlanningPositionLivePushSubscriber);
  });

  describe.each(TRIGGER_TOPICS)('%s', (topic, methodName) => {
    it(`is registered as an @OnEvent handler for productionPlanning.${topic}`, () => {
      const reflector = new Reflector();
      // @OnEvent's metadata shape (verified against @nestjs/event-emitter's own
      // `on-event.decorator.js`): an ARRAY of `{ event, options }` entries, not bare strings.
      const listeners = reflector.get<{ event: string | string[] }[]>(
        'EVENT_LISTENER_METADATA',
        (subscriber as unknown as Record<string, (...args: unknown[]) => unknown>)[methodName],
      );

      expect(listeners).toEqual([{ event: `productionPlanning.${topic}` }]);
    });

    it.each(PAYLOAD_SHAPES)(
      'calls gateway.refreshConnectedAccounts() exactly once regardless of payload shape (%s)',
      async (_label, payload) => {
        const handler = (
          subscriber as unknown as Record<string, (event: unknown) => Promise<void>>
        )[methodName];

        await handler.call(subscriber, { payload, meta: {} });

        expect(gateway.refreshConnectedAccounts).toHaveBeenCalledTimes(1);
        expect(gateway.refreshConnectedAccounts).toHaveBeenCalledWith();
      },
    );

    it('propagates a rejection of gateway.refreshConnectedAccounts() out of the handler', async () => {
      gateway.refreshConnectedAccounts.mockRejectedValueOnce(new Error('socket push failed'));
      const handler = (subscriber as unknown as Record<string, (event: unknown) => Promise<void>>)[
        methodName
      ];

      await expect(
        handler.call(subscriber, { payload: { id: 'pos-1' }, meta: {} }),
      ).rejects.toThrow('socket push failed');
    });
  });

  it('performs no position or account query itself (payload-agnostic per D1)', () => {
    expect(
      (subscriber as unknown as { getPositionsService?: unknown }).getPositionsService,
    ).toBeUndefined();
  });
});
