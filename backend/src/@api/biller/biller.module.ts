/**
 * @aurora-catalyst-generated
 * @source cliter/biller
 */
import { BillerHandlers, BillerRepositories, BillerServices } from '@app/biller';
import { BillerCalculateInvoiceService } from '@app/biller/billing-run/application/calculate';
import { BillerBillingInvoiceComposerService } from '@app/biller/billing-run/application/compose';
import { BillerBillingRunWorkers } from '@app/biller/billing-run/application/workers';
import {
  BillerBillingParameterReaderService,
  BillerBillingRunRemittanceSettlementService,
  BillerBillingRunRollupService,
  BillerBillingRunStageProgressService,
} from '@app/biller/billing-run/shared';
import { BillerFlowsHandlers, BillerFlowsServices } from '@app/biller/flows';
import { BillerBillingCycleSeeder, BillerTariffSeeder } from '@app/biller/shared';
import { SharedModule } from '@aurora/shared.module';
import { BillingQueueModule } from '@config/bullmq';
import { PdfRendererModule } from '@config/pdf';
import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { BillerSeeder } from './biller.seeder';
import { BillerBillingCycleApiControllers, BillerBillingCycleApiResolvers } from './billing-cycle';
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
import { BillerFlowsApiControllers } from './flows';
import { BillerInvoiceApiControllers, BillerInvoiceApiResolvers } from './invoice';
import { BillerInvoiceLineApiControllers, BillerInvoiceLineApiResolvers } from './invoice-line';
import { BillerRemittanceApiControllers, BillerRemittanceApiResolvers } from './remittance';
import { BillerServiceApiControllers, BillerServiceApiResolvers } from './service';
import { BillerTariffApiControllers, BillerTariffApiResolvers } from './tariff';
import { BillerTransitApiControllers, BillerTransitApiResolvers } from './transit';

@Module({
  imports: [
    SharedModule,
    BillingQueueModule,
    PdfRendererModule, // manually maintained, re-apply after regen (design D2 — PDF rendering)
    ThrottlerModule.forRoot([{ name: 'default', limit: 100, ttl: 60_000 }]), // manually maintained, re-apply after regen (invoice-document download rate limit)
  ],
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
    ...BillerInvoiceApiControllers,
    ...BillerInvoiceLineApiControllers,
    ...BillerRemittanceApiControllers,
    ...BillerBillingCycleApiControllers,
    ...BillerFlowsApiControllers, // manually maintained, re-apply after regen (design D3 — invoice document flow)
  ],
  providers: [
    BillerSeeder,
    BillerTariffSeeder, // manually maintained, re-apply after regen (design D11)
    BillerBillingCycleSeeder, // manually maintained, re-apply after regen (design D6)
    BillerBillingParameterReaderService, // manually maintained, re-apply after regen (design D12)
    BillerBillingRunStageProgressService, // manually maintained, re-apply after regen (design D3)
    BillerBillingRunRollupService, // manually maintained, re-apply after regen (state machine)
    BillerBillingRunRemittanceSettlementService, // manually maintained, re-apply after regen (design F5/F7)
    BillerCalculateInvoiceService, // manually maintained, re-apply after regen (design D4)
    BillerBillingInvoiceComposerService, // manually maintained, re-apply after regen (design D5/D6)
    ...BillerBillingRunWorkers, // manually maintained, re-apply after regen (design D1/D15)
    ...BillerFlowsHandlers, // manually maintained, re-apply after regen (design D3 — invoice document flow)
    ...BillerFlowsServices, // manually maintained, re-apply after regen (design D3 — invoice document flow)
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
    ...BillerInvoiceApiResolvers,
    ...BillerInvoiceLineApiResolvers,
    ...BillerRemittanceApiResolvers,
    ...BillerBillingCycleApiResolvers,
  ],
})
export class BillerModule {}
