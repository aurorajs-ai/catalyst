import { BillerDevice, BillerInvoice, BillerService, BillerTransit } from '@api/graphql';
import { BillerGetDevicesHandler } from '@app/biller/device';
import { BillerFindInvoiceByIdHandler } from '@app/biller/invoice';
import { BillerGetServicesHandler } from '@app/biller/service';
import { billerDerivePeriodBounds } from '@app/biller/shared';
import { BillerGetTransitsHandler } from '@app/biller/transit';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

export interface BillerInvoiceDocumentDetailData {
  devices: BillerDevice[];
  transits: BillerTransit[];
  services: BillerService[];
}

@Injectable()
export class BillerReadInvoiceDocumentDataService {
  constructor(
    private readonly findInvoiceByIdHandler: BillerFindInvoiceByIdHandler,
    private readonly getDevicesHandler: BillerGetDevicesHandler,
    private readonly getTransitsHandler: BillerGetTransitsHandler,
    private readonly getServicesHandler: BillerGetServicesHandler,
  ) {}

  /**
   * Page one (PRD 4b.2) is a single read through the generated find-by-id handler, navigable today
   * because `biller.relations.ts` declares `billerInvoice.lines`, `billerInvoiceLine.device` and
   * `billerInvoice.customer` (design D5). An unknown id propagates as the handler's own
   * `NotFoundException` — this method adds no not-found handling of its own.
   */
  async readInvoice(id: string, handlerMeta?: HandlerMeta): Promise<BillerInvoice> {
    return this.findInvoiceByIdHandler.main(
      id,
      { relations: { lines: { relations: { device: true } }, customer: true } },
      handlerMeta,
    );
  }

  /**
   * Pages two and after (PRD 4b.3) are re-queried rather than derived, because
   * `BillerInvoiceLine.sourceRef` is free text and cannot lead back to the transits/services that
   * produced a line (design D5). Devices are read for the WHOLE customer, with no period filter —
   * the device list (PRD 4b.3) names every device, not only the ones with activity. Transits and
   * services carry NO device-status filter, so a deregistered device's in-period transits still
   * print (implements BR-BILLER-022), and every amount is returned exactly as the handler formats
   * it — never repriced (implements BR-BILLER-003).
   *
   * Windowing is derived from the invoice's `period` (`AAAAMM`) via `billerDerivePeriodBounds`,
   * never from `invoice.periodStart`/`periodEnd` directly: those columns are `timestamptz` read
   * back as `YYYY-MM-DD HH:mm:ss+00`, not a calendar date, so building a window by string
   * concatenation on them produces a literal Postgres rejects.
   */
  async readDetail(
    customerId: string,
    period: string,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerInvoiceDocumentDetailData> {
    const { periodStartInstant, periodEndInstant } = billerDerivePeriodBounds(period);
    const occurredAtWindow = { between: [periodStartInstant, periodEndInstant] as [string, string] };

    const [devices, transits, services] = await Promise.all([
      this.getDevicesHandler.main(
        { where: { customerId: { eq: customerId } } },
        undefined,
        handlerMeta,
      ),
      this.getTransitsHandler.main(
        { where: { customerId: { eq: customerId }, occurredAt: occurredAtWindow } },
        undefined,
        handlerMeta,
      ),
      this.getServicesHandler.main(
        { where: { customerId: { eq: customerId }, occurredAt: occurredAtWindow } },
        undefined,
        handlerMeta,
      ),
    ]);

    return { devices, transits, services };
  }
}
