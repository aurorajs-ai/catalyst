import { ConflictException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { BillerDeleteTariffByIdService, BillerFindTariffByIdService } from '@app/biller/tariff';
import { BillerGetDevicesService } from '@app/biller/device';
import { BillerDeleteTariffByIdHandler } from './biller-delete-tariff-by-id.handler';

describe('BillerDeleteTariffByIdHandler', () => {
  let handler: BillerDeleteTariffByIdHandler;
  const deleteByIdService = { main: jest.fn() };
  const findByIdService = { main: jest.fn() };
  const getDevicesService = { main: jest.fn() };
  const eventEmitter = { emit: jest.fn() }; // MANDATORY — @EmitEvent reads this.eventEmitter

  const TARIFF_ID = 'd1e2c3d4-0000-4000-8000-000000000010';

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        BillerDeleteTariffByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: BillerDeleteTariffByIdService, useValue: deleteByIdService },
        { provide: BillerFindTariffByIdService, useValue: findByIdService },
        { provide: BillerGetDevicesService, useValue: getDevicesService },
      ],
    }).compile();

    handler = moduleRef.get(BillerDeleteTariffByIdHandler);
  });

  it('throws NotFoundException when the tariff does not exist', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(handler.main('missing-id')).rejects.toThrow(NotFoundException);
    expect(deleteByIdService.main).not.toHaveBeenCalled();
  });

  it('deletes a tariff referenced by no device', async () => {
    findByIdService.main.mockResolvedValue({ id: TARIFF_ID, code: 'O387' });
    getDevicesService.main.mockResolvedValue([]);

    const result = await handler.main(TARIFF_ID);

    expect(getDevicesService.main).toHaveBeenCalledWith({
      where: { tariffId: { eq: TARIFF_ID } },
    });
    expect(deleteByIdService.main).toHaveBeenCalledWith(TARIFF_ID, undefined, undefined);
    expect(result).toMatchObject({ id: TARIFF_ID });
  });

  it('refuses to delete a tariff referenced by one or more devices, and leaves it intact', async () => {
    findByIdService.main.mockResolvedValue({ id: TARIFF_ID, code: 'O387' });
    getDevicesService.main.mockResolvedValue([{ id: 'device-1', tariffId: TARIFF_ID }]);

    await expect(handler.main(TARIFF_ID)).rejects.toThrow(ConflictException);
    expect(deleteByIdService.main).not.toHaveBeenCalled();
  });
});
