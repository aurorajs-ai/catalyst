/**
 * @aurora-catalyst-generated
 * @source cliter/biller
 */
import { billerChargeTable } from '@app/biller/charge';
import { billerCustomerTable } from '@app/biller/customer';
import { billerDeviceTable } from '@app/biller/device';
import { billerPromotionTable } from '@app/biller/promotion';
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
  billerPromotion: billerPromotionTable,
  billerCharge: billerChargeTable,
};

export const billerRelations = defineRelations(billerSchema, (r) => ({
  billerCustomer: {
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
    promotions: r.many.billerPromotion(),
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
  billerPromotion: {
    device: r.one.billerDevice({
      from: r.billerPromotion.deviceId,
      to: r.billerDevice.id,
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
}));
