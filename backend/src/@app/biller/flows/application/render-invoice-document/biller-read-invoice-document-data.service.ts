import { BillerDevice, BillerInvoice, BillerService, BillerTransit } from '@api/graphql';
import { BillerGetDevicesHandler } from '@app/biller/device';
import { BillerFindInvoiceByIdHandler } from '@app/biller/invoice';
import { BillerGetServicesHandler } from '@app/biller/service';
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
   */
  async readDetail(
    customerId: string,
    periodStart: string,
    periodEnd: string,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerInvoiceDocumentDetailData> {
    const occurredAtWindow = { between: this.toPeriodWindow(periodStart, periodEnd) };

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

  // `periodStart`/`periodEnd` are calendar DATES (the invoice's `type: 'date'` fields), while
  // `occurredAt` is a full timestamp. Comparing a bare date string against a timestamp column would
  // silently exclude every transit after midnight on the last day of the period — widening to the
  // day's full bounds is what makes the window actually cover the billed period.
  private toPeriodWindow(periodStart: string, periodEnd: string): [string, string] {
    return [`${periodStart}T00:00:00.000`, `${periodEnd}T23:59:59.999`];
  }
}
