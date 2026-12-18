import {
  AuditingDataChangeHandlers,
  AuditingDataChangeServices,
  AuditingDrizzleDataChangeRepository,
} from './data-change/index.js';
import {
  AuditingDrizzleHttpCommunicationRepository,
  AuditingHttpCommunicationHandlers,
  AuditingHttpCommunicationServices,
} from './http-communication/index.js';

/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing
 */
export const AuditingHandlers = [
  ...AuditingDataChangeHandlers,
  ...AuditingHttpCommunicationHandlers,
];
export const AuditingServices = [
  ...AuditingDataChangeServices,
  ...AuditingHttpCommunicationServices,
];
export const AuditingRepositories = [
  AuditingDrizzleDataChangeRepository,
  AuditingDrizzleHttpCommunicationRepository,
];
