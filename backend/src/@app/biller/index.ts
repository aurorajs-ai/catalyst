import {
  BillerChargeHandlers,
  BillerChargeServices,
  BillerDrizzleChargeRepository,
} from './charge';
import {
  BillerCustomerHandlers,
  BillerCustomerServices,
  BillerDrizzleCustomerRepository,
} from './customer';
import {
  BillerDeviceHandlers,
  BillerDeviceServices,
  BillerDrizzleDeviceRepository,
} from './device';
import {
  BillerDrizzlePromotionRepository,
  BillerPromotionHandlers,
  BillerPromotionServices,
} from './promotion';
import {
  BillerDrizzleServiceRepository,
  BillerServiceHandlers,
  BillerServiceServices,
} from './service';
import {
  BillerDrizzleTariffRepository,
  BillerTariffHandlers,
  BillerTariffServices,
} from './tariff';
import {
  BillerDrizzleTransitRepository,
  BillerTransitHandlers,
  BillerTransitServices,
} from './transit';

/**
 * @aurora-catalyst-generated
 * @source cliter/biller
 */
export const BillerHandlers = [
  ...BillerCustomerHandlers,
  ...BillerTariffHandlers,
  ...BillerDeviceHandlers,
  ...BillerTransitHandlers,
  ...BillerServiceHandlers,
  ...BillerPromotionHandlers,
  ...BillerChargeHandlers,
];
export const BillerServices = [
  ...BillerCustomerServices,
  ...BillerTariffServices,
  ...BillerDeviceServices,
  ...BillerTransitServices,
  ...BillerServiceServices,
  ...BillerPromotionServices,
  ...BillerChargeServices,
];
export const BillerRepositories = [
  BillerDrizzleCustomerRepository,
  BillerDrizzleTariffRepository,
  BillerDrizzleDeviceRepository,
  BillerDrizzleTransitRepository,
  BillerDrizzleServiceRepository,
  BillerDrizzlePromotionRepository,
  BillerDrizzleChargeRepository,
];
