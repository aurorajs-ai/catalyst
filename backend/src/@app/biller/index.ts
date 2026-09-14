import {
  BillerBillingCycleHandlers,
  BillerBillingCycleServices,
  BillerDrizzleBillingCycleRepository,
} from './billing-cycle';
import {
  BillerBillingPeriodHandlers,
  BillerBillingPeriodServices,
  BillerDrizzleBillingPeriodRepository,
} from './billing-period';
import {
  BillerBillingRunHandlers,
  BillerBillingRunServices,
  BillerDrizzleBillingRunRepository,
} from './billing-run';
import {
  BillerBillingRunErrorHandlers,
  BillerBillingRunErrorServices,
  BillerDrizzleBillingRunErrorRepository,
} from './billing-run-error';
import {
  BillerBillingRunStageHandlers,
  BillerBillingRunStageServices,
  BillerDrizzleBillingRunStageRepository,
} from './billing-run-stage';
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
  BillerDrizzleInvoiceRepository,
  BillerInvoiceHandlers,
  BillerInvoiceServices,
} from './invoice';
import {
  BillerDrizzleInvoiceLineRepository,
  BillerInvoiceLineHandlers,
  BillerInvoiceLineServices,
} from './invoice-line';
import {
  BillerDrizzleRemittanceRepository,
  BillerRemittanceHandlers,
  BillerRemittanceServices,
} from './remittance';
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
  ...BillerChargeHandlers,
  ...BillerBillingRunHandlers,
  ...BillerBillingRunStageHandlers,
  ...BillerBillingRunErrorHandlers,
  ...BillerBillingPeriodHandlers,
  ...BillerInvoiceHandlers,
  ...BillerInvoiceLineHandlers,
  ...BillerRemittanceHandlers,
  ...BillerBillingCycleHandlers,
];
export const BillerServices = [
  ...BillerCustomerServices,
  ...BillerTariffServices,
  ...BillerDeviceServices,
  ...BillerTransitServices,
  ...BillerServiceServices,
  ...BillerChargeServices,
  ...BillerBillingRunServices,
  ...BillerBillingRunStageServices,
  ...BillerBillingRunErrorServices,
  ...BillerBillingPeriodServices,
  ...BillerInvoiceServices,
  ...BillerInvoiceLineServices,
  ...BillerRemittanceServices,
  ...BillerBillingCycleServices,
];
export const BillerRepositories = [
  BillerDrizzleCustomerRepository,
  BillerDrizzleTariffRepository,
  BillerDrizzleDeviceRepository,
  BillerDrizzleTransitRepository,
  BillerDrizzleServiceRepository,
  BillerDrizzleChargeRepository,
  BillerDrizzleBillingRunRepository,
  BillerDrizzleBillingRunStageRepository,
  BillerDrizzleBillingRunErrorRepository,
  BillerDrizzleBillingPeriodRepository,
  BillerDrizzleInvoiceRepository,
  BillerDrizzleInvoiceLineRepository,
  BillerDrizzleRemittanceRepository,
  BillerDrizzleBillingCycleRepository,
];
