import { BadRequestException, ConflictException } from '@nestjs/common';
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

  it('rejects a queryStatement carrying limit/offset instead of running a partially guarded delete', async () => {
    // The repository's delete() ignores limit/offset and removes every row matching
    // `where` (see the handler's comment). Simulate that here: `getService` (the read
    // side) honors the `limit` and returns only TARIFF_ID_1, but the device-reference
    // probe filters like the real repository would — by the `tariffId.in` list it
    // actually receives — so a device on TARIFF_ID_2 (matched by `where`, but outside
    // the "limited" window) is invisible to a probe scoped to TARIFF_ID_1 alone. Without
    // the guard under test, this reaches `deleteService.main` unguarded.
    getService.main.mockResolvedValue([{ id: TARIFF_ID_1, code: 'O387' }]);
    getDevicesService.main.mockImplementation(({ where }) => {
      const devices = [{ id: 'device-1', tariffId: TARIFF_ID_2 }];
      return Promise.resolve(devices.filter((device) => where.tariffId.in.includes(device.tariffId)));
    });

    const queryStatement = { where: { code: { iLike: 'O%' } }, limit: 1 };

    await expect(handler.main(queryStatement)).rejects.toThrow(BadRequestException);
    expect(getDevicesService.main).not.toHaveBeenCalled();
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
