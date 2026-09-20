import { HandlerMeta } from '@aurorajs.dev/core-back';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  ProductionPlanningFindProductionOrderHeaderByIdService,
  ProductionPlanningUpdateProductionOrderHeaderByIdService,
} from '@app/production-planning/production-order-header/index.js';
import { ProductionPlanningGetProductionOrderPositionsService } from '@app/production-planning/production-order-position/index.js';
import { ProductionPlanningProvisionProductionOrderHeaderHandler } from './production-planning-provision-production-order-header.handler.js';

describe('ProductionPlanningProvisionProductionOrderHeaderHandler', () => {
  let handler: ProductionPlanningProvisionProductionOrderHeaderHandler;
  const findByIdService = { main: vi.fn() };
  const updateByIdService = { main: vi.fn() };
  const getPositionsService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ProductionPlanningProvisionProductionOrderHeaderHandler,
        { provide: ProductionPlanningFindProductionOrderHeaderByIdService, useValue: findByIdService },
        {
          provide: ProductionPlanningUpdateProductionOrderHeaderByIdService,
          useValue: updateByIdService,
        },
        { provide: ProductionPlanningGetProductionOrderPositionsService, useValue: getPositionsService },
      ],
    }).compile();

    handler = moduleRef.get(ProductionPlanningProvisionProductionOrderHeaderHandler);
  });

  it('throws NotFoundException when the header does not exist', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(handler.main('missing-id')).rejects.toThrow(NotFoundException);
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  // BR-PROD-HEADER-008 exhaustive guard table: only PENDING may be provisioned. Every other
  // status is rejected BEFORE the DONE-positions query runs (the query service must not be hit).
  it.each(['PROVISIONED', 'CANCELLED', 'IN_PROGRESS', 'ON_HOLD', 'DONE'])(
    'BR-PROD-HEADER-008: rejects provisioning a header in %s with BadRequestException, without querying DONE positions',
    async (status) => {
      findByIdService.main.mockResolvedValue({ id: 'header-1', status });

      await expect(handler.main('header-1')).rejects.toThrow(BadRequestException);
      await expect(handler.main('header-1')).rejects.toThrow(
        'Only PENDING production orders can be provisioned',
      );
      expect(getPositionsService.main).not.toHaveBeenCalled();
      expect(updateByIdService.main).not.toHaveBeenCalled();
    },
  );

  it('BR-PROD-HEADER-008: provisions a header with no DONE positions history to PROVISIONED', async () => {
    findByIdService.main.mockResolvedValue({ id: 'header-1', status: 'PENDING' });
    getPositionsService.main.mockResolvedValue([]);

    const result = await handler.main('header-1');

    expect(getPositionsService.main).toHaveBeenCalledWith({
      where: { productionOrderHeaderId: { eq: 'header-1' }, status: { eq: 'DONE' } },
      limit: 1,
    });
    expect(updateByIdService.main).toHaveBeenCalledWith(
      { id: 'header-1', status: 'PROVISIONED' },
      undefined,
      undefined,
    );
    expect(result).toBe(true);
  });

  it('BR-PROD-HEADER-008: provisions a reopened header (DONE positions history) to IN_PROGRESS instead of PROVISIONED', async () => {
    findByIdService.main.mockResolvedValue({ id: 'header-1', status: 'PENDING' });
    getPositionsService.main.mockResolvedValue([{ id: 'pos-1', status: 'DONE' }]);

    const result = await handler.main('header-1');

    expect(updateByIdService.main).toHaveBeenCalledWith(
      { id: 'header-1', status: 'IN_PROGRESS' },
      undefined,
      undefined,
    );
    expect(result).toBe(true);
  });

  it('threads a real handlerMeta (timezone + auditing) from the transports into updateByIdService.main so provision stamps the audit trail like the cascade handlers do (round 2 INFO fix)', async () => {
    findByIdService.main.mockResolvedValue({ id: 'header-1', status: 'PENDING' });
    getPositionsService.main.mockResolvedValue([]);
    const handlerMeta: HandlerMeta = {
      timezone: 'Europe/Madrid',
      repositoryOptions: {
        auditing: { account: { id: 'account-1', email: 'operator@test.io' } },
      },
    };

    await handler.main('header-1', handlerMeta);

    expect(updateByIdService.main).toHaveBeenCalledWith(
      { id: 'header-1', status: 'PROVISIONED' },
      undefined,
      handlerMeta,
    );
  });
});
