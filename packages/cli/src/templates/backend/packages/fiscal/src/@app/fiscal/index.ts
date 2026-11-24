import {
  FiscalDrizzlePositionRepository,
  FiscalPositionHandlers,
  FiscalPositionServices,
} from './position/index.js';
import {
  FiscalDrizzleTaxGroupRepository,
  FiscalTaxGroupHandlers,
  FiscalTaxGroupServices,
} from './tax-group/index.js';
import {
  FiscalDrizzleTaxPositionRepository,
  FiscalTaxPositionHandlers,
  FiscalTaxPositionServices,
} from './tax-position/index.js';
import { FiscalDrizzleTaxRepository, FiscalTaxHandlers, FiscalTaxServices } from './tax/index.js';

/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal
 */
export const FiscalHandlers = [
  ...FiscalTaxGroupHandlers,
  ...FiscalPositionHandlers,
  ...FiscalTaxHandlers,
  ...FiscalTaxPositionHandlers,
];
export const FiscalServices = [
  ...FiscalTaxGroupServices,
  ...FiscalPositionServices,
  ...FiscalTaxServices,
  ...FiscalTaxPositionServices,
];
export const FiscalRepositories = [
  FiscalDrizzleTaxGroupRepository,
  FiscalDrizzlePositionRepository,
  FiscalDrizzleTaxRepository,
  FiscalDrizzleTaxPositionRepository,
];
