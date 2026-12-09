/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant-account.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { IamDrizzleTenantAccountRepository } from './infrastructure/drizzle/iam-drizzle-tenant-account.repository.js';
export { iamTenantAccountTable } from './infrastructure/drizzle/iam-drizzle-tenant-account.schema.js';

// 3 - import services

// 4 - import handlers

// 5 - export services
export {};

// 6 - export handlers
export {};

export const IamTenantAccountHandlers = [];

export const IamTenantAccountServices = [];
