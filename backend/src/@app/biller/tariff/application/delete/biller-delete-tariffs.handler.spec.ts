import { ConflictException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { BillerDeleteTariffsService, BillerGetTariffsService } from '@app/biller/tariff';
import { BillerGetDevicesService } from '@app/biller/device';
import { BillerDeleteTariffsHandler } from './biller-delete-tariffs.handler';

describe('BillerDeleteTariffsHandler', () => {
  let handler: BillerDeleteTariffsHandler;
  const deleteService = { main: jest.fn() };
  const getService = { main: jest.fn() };
  const getDevicesService = { main: jest.fn() };
  const eventEmitter = { emit: jest.fn() }; // MANDATORY — @EmitEvent reads this.eventEmitter

  const TARIFF_ID_1 = 'd1e2c3d4-0000-4000-8000-000000000010';
  const TARIFF_ID_2 = 'd1e2c3d4-0000-4000-8000-000000000011';

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        BillerDeleteTariffsHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: BillerDeleteTariffsService, useValue: deleteService },
        { provide: BillerGetTariffsService, useValue: getService },
        { provide: BillerGetDevicesService, useValue: getDevicesService },
      ],
    }).compile();

    handler = moduleRef.get(BillerDeleteTariffsHandler);
  });

  it('deletes tariffs referenced by no device', async () => {
    getService.main.mockResolvedValue([
      { id: TARIFF_ID_1, code: 'O387' },
      { id: TARIFF_ID_2, code: 'O4' },
    ]);
    getDevicesService.main.mockResolvedValue([]);

    const result = await handler.main();

    expect(getDevicesService.main).toHaveBeenCalledWith({
      where: { tariffId: { in: [TARIFF_ID_1, TARIFF_ID_2] } },
    });
    expect(deleteService.main).toHaveBeenCalledWith(undefined, undefined, undefined);
    expect(result).toHaveLength(2);
  });

  it('refuses to delete a batch when at least one matched tariff is still referenced by a device', async () => {
    getService.main.mockResolvedValue([{ id: TARIFF_ID_1, code: 'O387' }]);
    getDevicesService.main.mockResolvedValue([{ id: 'device-1', tariffId: TARIFF_ID_1 }]);

    await expect(handler.main()).rejects.toThrow(ConflictException);
    expect(deleteService.main).not.toHaveBeenCalled();
  });

  it('skips the device check when no tariff matches the query', async () => {
    getService.main.mockResolvedValue([]);

    const result = await handler.main();

    expect(getDevicesService.main).not.toHaveBeenCalled();
    expect(deleteService.main).toHaveBeenCalledWith(undefined, undefined, undefined);
    expect(result).toEqual([]);
  });
});
