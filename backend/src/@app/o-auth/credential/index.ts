/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/credential.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { OAuthDrizzleCredentialRepository } from './infrastructure/drizzle/o-auth-drizzle-credential.repository.js';
export { oAuthCredentialTable } from './infrastructure/drizzle/o-auth-drizzle-credential.schema.js';

// 3 - import services
import { OAuthCreateCredentialService } from './application/create/o-auth-create-credential.service.js';

// 4 - import handlers

// 5 - export services
export { OAuthCreateCredentialService };

// 6 - export handlers
export {};

export const OAuthCredentialHandlers = [];

export const OAuthCredentialServices = [OAuthCreateCredentialService];
