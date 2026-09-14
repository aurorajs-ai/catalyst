/**
 * @aurora-catalyst-generated
 * @source cliter/biller
 */
import { billerBillingCycleTable } from '@app/biller/billing-cycle';
import { billerBillingPeriodTable } from '@app/biller/billing-period';
import { billerBillingRunTable } from '@app/biller/billing-run';
import { billerBillingRunErrorTable } from '@app/biller/billing-run-error';
import { billerBillingRunStageTable } from '@app/biller/billing-run-stage';
import { billerChargeTable } from '@app/biller/charge';
import { billerCustomerTable } from '@app/biller/customer';
import { billerDeviceTable } from '@app/biller/device';
import { billerInvoiceTable } from '@app/biller/invoice';
import { billerInvoiceLineTable } from '@app/biller/invoice-line';
import { billerRemittanceTable } from '@app/biller/remittance';
import { billerServiceTable } from '@app/biller/service';
import { billerTariffTable } from '@app/biller/tariff';
import { billerTransitTable } from '@app/biller/transit';
import { defineRelations } from 'drizzle-orm';

export const billerSchema = {
  billerCustomer: billerCustomerTable,
  billerTariff: billerTariffTable,
  billerDevice: billerDeviceTable,
  billerTransit: billerTransitTable,
  billerService: billerServiceTable,
  billerCharge: billerChargeTable,
  billerBillingRun: billerBillingRunTable,
  billerBillingRunStage: billerBillingRunStageTable,
  billerBillingRunError: billerBillingRunErrorTable,
  billerBillingPeriod: billerBillingPeriodTable,
  billerInvoice: billerInvoiceTable,
  billerInvoiceLine: billerInvoiceLineTable,
  billerRemittance: billerRemittanceTable,
  billerBillingCycle: billerBillingCycleTable,
};

export const billerRelations = defineRelations(billerSchema, (r) => ({
  billerCustomer: {
    billingCycle: r.one.billerBillingCycle({
      from: r.billerCustomer.billingCycleId,
      to: r.billerBillingCycle.id,
    }),
    devices: r.many.billerDevice(),
    transits: r.many.billerTransit(),
    services: r.many.billerService(),
    charges: r.many.billerCharge(),
  },
  billerTariff: {
    devices: r.many.billerDevice(),
  },
  billerDevice: {
    customer: r.one.billerCustomer({
      from: r.billerDevice.customerId,
      to: r.billerCustomer.id,
    }),
    tariff: r.one.billerTariff({
      from: r.billerDevice.tariffId,
      to: r.billerTariff.id,
    }),
    transits: r.many.billerTransit(),
  },
  billerTransit: {
    device: r.one.billerDevice({
      from: r.billerTransit.deviceId,
      to: r.billerDevice.id,
    }),
    customer: r.one.billerCustomer({
      from: r.billerTransit.customerId,
      to: r.billerCustomer.id,
    }),
  },
  billerService: {
    customer: r.one.billerCustomer({
      from: r.billerService.customerId,
      to: r.billerCustomer.id,
    }),
  },
  billerCharge: {
    customer: r.one.billerCustomer({
      from: r.billerCharge.customerId,
      to: r.billerCustomer.id,
    }),
    device: r.one.billerDevice({
      from: r.billerCharge.deviceId,
      to: r.billerDevice.id,
    }),
  },
  billerBillingRun: {
    billingCycle: r.one.billerBillingCycle({
      from: r.billerBillingRun.billingCycleId,
      to: r.billerBillingCycle.id,
    }),
    stages: r.many.billerBillingRunStage(),
  },
  billerBillingRunStage: {
    billingRun: r.one.billerBillingRun({
      from: r.billerBillingRunStage.billingRunId,
      to: r.billerBillingRun.id,
    }),
  },
  billerBillingRunError: {
    billingRun: r.one.billerBillingRun({
      from: r.billerBillingRunError.billingRunId,
      to: r.billerBillingRun.id,
    }),
    customer: r.one.billerCustomer({
      from: r.billerBillingRunError.customerId,
      to: r.billerCustomer.id,
    }),
  },
  billerBillingPeriod: {
    currentBillingRun: r.one.billerBillingRun({
      from: r.billerBillingPeriod.currentBillingRunId,
      to: r.billerBillingRun.id,
    }),
  },
  billerInvoice: {
    billingRun: r.one.billerBillingRun({
      from: r.billerInvoice.billingRunId,
      to: r.billerBillingRun.id,
    }),
    customer: r.one.billerCustomer({
      from: r.billerInvoice.customerId,
      to: r.billerCustomer.id,
    }),
    remittance: r.one.billerRemittance({
      from: r.billerInvoice.remittanceId,
      to: r.billerRemittance.id,
    }),
    lines: r.many.billerInvoiceLine(),
  },
  billerInvoiceLine: {
    invoice: r.one.billerInvoice({
      from: r.billerInvoiceLine.invoiceId,
      to: r.billerInvoice.id,
    }),
    device: r.one.billerDevice({
      from: r.billerInvoiceLine.deviceId,
      to: r.billerDevice.id,
    }),
  },
  billerRemittance: {
    billingRun: r.one.billerBillingRun({
      from: r.billerRemittance.billingRunId,
      to: r.billerBillingRun.id,
    }),
    invoices: r.many.billerInvoice(),
  },
  billerBillingCycle: {},
}));
