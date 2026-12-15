import {
  AuditingDataChangeHandlers,
  AuditingDataChangeServices,
  AuditingDrizzleDataChangeRepository,
} from './data-change/index.js';

/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing
 */
export const AuditingHandlers = [...AuditingDataChangeHandlers];
export const AuditingServices = [...AuditingDataChangeServices];
export const AuditingRepositories = [AuditingDrizzleDataChangeRepository];
