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
    // `readDetail` takes the invoice's `period` (AAAAMM) and derives the window itself via
    // `billerDerivePeriodBounds` — never a bare `periodStart`/`periodEnd` string. Those columns are
    // `timestamp(mode:'string', withTimezone:true)`, so the database gives back `YYYY-MM-DD
    // HH:mm:ss+00` (a SPACE, a timezone offset, never a plain calendar date), and the ORIGINAL
    // `toPeriodWindow` built `${periodStart}T00:00:00.000` from that string — a literal Postgres
    // rejects. Asserting the bounds `billerDerivePeriodBounds` actually returns is what catches a
    // regression back to that string concatenation.
    const EXPECTED_WINDOW = ['2025-07-01T00:00:00.000Z', '2025-07-31T23:59:59.999Z'];

    it('selects transits by customer and by the period window, with NO device-status filter', async () => {
      await service.readDetail('customer-1', '202507');

      expect(getTransitsHandler.main).toHaveBeenCalledWith(
        {
          where: {
            customerId: { eq: 'customer-1' },
            occurredAt: { between: EXPECTED_WINDOW },
          },
        },
        undefined,
        undefined,
      );
    });

    it('selects services by customer over the same period window', async () => {
      await service.readDetail('customer-1', '202507');

      expect(getServicesHandler.main).toHaveBeenCalledWith(
        {
          where: {
            customerId: { eq: 'customer-1' },
            occurredAt: { between: EXPECTED_WINDOW },
          },
        },
        undefined,
        undefined,
      );
    });

    it('lists every device of the customer with NO period filter', async () => {
      await service.readDetail('customer-1', '202507');

      expect(getDevicesHandler.main).toHaveBeenCalledWith(
        { where: { customerId: { eq: 'customer-1' } } },
        undefined,
        undefined,
      );
    });

    it("returns a deregistered device's in-period transits — the query carries no device-status filter at all", async () => {
      const deregisteredDeviceTransit = { id: 'transit-1', deviceId: 'device-1' };
      getTransitsHandler.main.mockResolvedValue([deregisteredDeviceTransit]);

      const { transits } = await service.readDetail('customer-1', '202507');

      expect(transits).toEqual([deregisteredDeviceTransit]);
      const [queryStatement] = getTransitsHandler.main.mock.calls[0];
      expect(JSON.stringify(queryStatement)).not.toMatch(/status/i);
    });

    it('passes amounts through unrepriced — the raw handler result is returned as-is', async () => {
      const transit = { id: 'transit-1', netAmount: '0.70', discountAmount: '0.00' };
      getTransitsHandler.main.mockResolvedValue([transit]);

      const { transits } = await service.readDetail('customer-1', '202507');

      expect(transits[0]).toBe(transit);
    });

    it('rejects a malformed period instead of silently building an unusable window', async () => {
      await expect(service.readDetail('customer-1', 'not-a-period')).rejects.toThrow(
        /not a period in AAAAMM format/,
      );
    });
  });
});
