import {
  LacremDrizzleShipmentRepository,
  LacremShipmentHandlers,
  LacremShipmentServices,
} from './shipment/index.js';

/**
 * @aurora-catalyst-generated
 * @source blueprint/lacrem
 */
export const LacremHandlers = [...LacremShipmentHandlers];
export const LacremServices = [...LacremShipmentServices];
export const LacremRepositories = [LacremDrizzleShipmentRepository];
