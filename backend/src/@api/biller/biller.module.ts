/**
 * @aurora-catalyst-generated
 * @source cliter/biller
 */
import { BillerHandlers, BillerRepositories, BillerServices } from '@app/biller';
import { BillerBillingParameterReaderService } from '@app/biller/billing-run/shared';
import { BillerTariffSeeder } from '@app/biller/shared';
import { SharedModule } from '@aurora/shared.module';
import { BillingQueueModule } from '@config/bullmq';
import { Module } from '@nestjs/common';
import { BillerSeeder } from './biller.seeder';
import {
  BillerBillingPeriodApiControllers,
  BillerBillingPeriodApiResolvers,
} from './billing-period';
import { BillerBillingRunApiControllers, BillerBillingRunApiResolvers } from './billing-run';
import {
  BillerBillingRunErrorApiControllers,
  BillerBillingRunErrorApiResolvers,
} from './billing-run-error';
import {
  BillerBillingRunStageApiControllers,
  BillerBillingRunStageApiResolvers,
} from './billing-run-stage';
import { BillerChargeApiControllers, BillerChargeApiResolvers } from './charge';
import { BillerCustomerApiControllers, BillerCustomerApiResolvers } from './customer';
import { BillerDeviceApiControllers, BillerDeviceApiResolvers } from './device';
import { BillerInvoiceApiControllers, BillerInvoiceApiResolvers } from './invoice';
import { BillerInvoiceLineApiControllers, BillerInvoiceLineApiResolvers } from './invoice-line';
import { BillerRemittanceApiControllers, BillerRemittanceApiResolvers } from './remittance';
import { BillerServiceApiControllers, BillerServiceApiResolvers } from './service';
import { BillerTariffApiControllers, BillerTariffApiResolvers } from './tariff';
import { BillerTransitApiControllers, BillerTransitApiResolvers } from './transit';

@Module({
  imports: [SharedModule, BillingQueueModule],
  controllers: [
    ...BillerCustomerApiControllers,
    ...BillerTariffApiControllers,
    ...BillerDeviceApiControllers,
    ...BillerTransitApiControllers,
    ...BillerServiceApiControllers,
    ...BillerChargeApiControllers,
    ...BillerBillingRunApiControllers,
    ...BillerBillingRunStageApiControllers,
    ...BillerBillingRunErrorApiControllers,
    ...BillerBillingPeriodApiControllers,
    ...BillerInvoiceApiControllers,
    ...BillerInvoiceLineApiControllers,
    ...BillerRemittanceApiControllers,
  ],
  providers: [
    BillerSeeder,
    BillerTariffSeeder, // manually maintained, re-apply after regen (design D11)
    BillerBillingParameterReaderService, // manually maintained, re-apply after regen (design D12)
    ...BillerHandlers,
    ...BillerServices,
    ...BillerRepositories,
    ...BillerCustomerApiResolvers,
    ...BillerTariffApiResolvers,
    ...BillerDeviceApiResolvers,
    ...BillerTransitApiResolvers,
    ...BillerServiceApiResolvers,
    ...BillerChargeApiResolvers,
    ...BillerBillingRunApiResolvers,
    ...BillerBillingRunStageApiResolvers,
    ...BillerBillingRunErrorApiResolvers,
    ...BillerBillingPeriodApiResolvers,
    ...BillerInvoiceApiResolvers,
    ...BillerInvoiceLineApiResolvers,
    ...BillerRemittanceApiResolvers,
  ],
})
export class BillerModule {}
