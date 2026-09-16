import { NotFoundException } from '@nestjs/common';

import { BillerReadInvoiceDocumentDataService } from './biller-read-invoice-document-data.service';

describe('BillerReadInvoiceDocumentDataService', () => {
  let findInvoiceByIdHandler: { main: jest.Mock };
  let getDevicesHandler: { main: jest.Mock };
  let getTransitsHandler: { main: jest.Mock };
  let getServicesHandler: { main: jest.Mock };
  let service: BillerReadInvoiceDocumentDataService;

  beforeEach(() => {
    findInvoiceByIdHandler = { main: jest.fn() };
    getDevicesHandler = { main: jest.fn().mockResolvedValue([]) };
    getTransitsHandler = { main: jest.fn().mockResolvedValue([]) };
    getServicesHandler = { main: jest.fn().mockResolvedValue([]) };

    service = new BillerReadInvoiceDocumentDataService(
      findInvoiceByIdHandler as never,
      getDevicesHandler as never,
      getTransitsHandler as never,
      getServicesHandler as never,
    );
  });

  describe('readInvoice — page one (design D5)', () => {
    it('asks for the invoice with lines.device and customer eager-loaded', async () => {
      const invoice = { id: 'invoice-1' };
      findInvoiceByIdHandler.main.mockResolvedValue(invoice);

      const result = await service.readInvoice('invoice-1');

      expect(findInvoiceByIdHandler.main).toHaveBeenCalledWith(
        'invoice-1',
        { relations: { lines: { relations: { device: true } }, customer: true } },
        undefined,
      );
      expect(result).toBe(invoice);
    });

    it("propagates the handler's own not-found for an unknown id", async () => {
      findInvoiceByIdHandler.main.mockRejectedValue(
        new NotFoundException('BillerInvoice with id: missing, not found'),
      );

      await expect(service.readInvoice('missing')).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('readDetail — pages two and after (design D5/D6)', () => {
    it('selects transits by customer and by the period window, with NO device-status filter', async () => {
      await service.readDetail('customer-1', '2025-07-01', '2025-07-31');

      expect(getTransitsHandler.main).toHaveBeenCalledWith(
        {
          where: {
            customerId: { eq: 'customer-1' },
            occurredAt: { between: ['2025-07-01T00:00:00.000', '2025-07-31T23:59:59.999'] },
          },
        },
        undefined,
        undefined,
      );
    });

    it('selects services by customer over the same period window', async () => {
      await service.readDetail('customer-1', '2025-07-01', '2025-07-31');

      expect(getServicesHandler.main).toHaveBeenCalledWith(
        {
          where: {
            customerId: { eq: 'customer-1' },
            occurredAt: { between: ['2025-07-01T00:00:00.000', '2025-07-31T23:59:59.999'] },
          },
        },
        undefined,
        undefined,
      );
    });

    it('lists every device of the customer with NO period filter', async () => {
      await service.readDetail('customer-1', '2025-07-01', '2025-07-31');

      expect(getDevicesHandler.main).toHaveBeenCalledWith(
        { where: { customerId: { eq: 'customer-1' } } },
        undefined,
        undefined,
      );
    });

    it("returns a deregistered device's in-period transits — the query carries no device-status filter at all", async () => {
      const deregisteredDeviceTransit = { id: 'transit-1', deviceId: 'device-1' };
      getTransitsHandler.main.mockResolvedValue([deregisteredDeviceTransit]);

      const { transits } = await service.readDetail('customer-1', '2025-07-01', '2025-07-31');

      expect(transits).toEqual([deregisteredDeviceTransit]);
      const [queryStatement] = getTransitsHandler.main.mock.calls[0];
      expect(JSON.stringify(queryStatement)).not.toMatch(/status/i);
    });

    it('passes amounts through unrepriced — the raw handler result is returned as-is', async () => {
      const transit = { id: 'transit-1', netAmount: '0.70', discountAmount: '0.00' };
      getTransitsHandler.main.mockResolvedValue([transit]);

      const { transits } = await service.readDetail('customer-1', '2025-07-01', '2025-07-31');

      expect(transits[0]).toBe(transit);
    });
  });
});
