/**
 * @aurora-catalyst-generated
 * @source cliter/biller
 */
import { BillerHandlers, BillerRepositories, BillerServices } from '@app/biller';
import { BillerTariffSeeder } from '@app/biller/shared';
import { SharedModule } from '@aurora/shared.module';
import { Module } from '@nestjs/common';
import { BillerSeeder } from './biller.seeder';
import { BillerChargeApiControllers, BillerChargeApiResolvers } from './charge';
import { BillerCustomerApiControllers, BillerCustomerApiResolvers } from './customer';
import { BillerDeviceApiControllers, BillerDeviceApiResolvers } from './device';
import { BillerPromotionApiControllers, BillerPromotionApiResolvers } from './promotion';
import { BillerServiceApiControllers, BillerServiceApiResolvers } from './service';
import { BillerTariffApiControllers, BillerTariffApiResolvers } from './tariff';
import { BillerTransitApiControllers, BillerTransitApiResolvers } from './transit';

@Module({
  imports: [SharedModule],
  controllers: [
    ...BillerCustomerApiControllers,
    ...BillerTariffApiControllers,
    ...BillerDeviceApiControllers,
    ...BillerTransitApiControllers,
    ...BillerServiceApiControllers,
    ...BillerPromotionApiControllers,
    ...BillerChargeApiControllers,
  ],
  providers: [
    BillerSeeder,
    BillerTariffSeeder, // manually maintained, re-apply after regen (design D11)
    ...BillerHandlers,
    ...BillerServices,
    ...BillerRepositories,
    ...BillerCustomerApiResolvers,
    ...BillerTariffApiResolvers,
    ...BillerDeviceApiResolvers,
    ...BillerTransitApiResolvers,
    ...BillerServiceApiResolvers,
    ...BillerPromotionApiResolvers,
    ...BillerChargeApiResolvers,
  ],
})
export class BillerModule {}
