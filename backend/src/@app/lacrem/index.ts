import {
  LacremSequelizeShipmentRepository,
  LacremShipmentHandlers,
  LacremShipmentModel,
  LacremShipmentServices,
} from './shipment';

/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem
 */
export const LacremHandlers = [...LacremShipmentHandlers];
export const LacremServices = [...LacremShipmentServices];
export const LacremModels = [LacremShipmentModel];
export const LacremRepositories = [LacremSequelizeShipmentRepository];
