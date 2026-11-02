import type { EnvironmentProviders, Provider } from '@angular/core';
import { CurrentAccountService } from '@aurora/modules/authentication';
import { CurrentAccountIamAdapter } from './domains/admin/apps/iam/account/adapters';
import { projectProviders } from './project.composition';

/**
 * One provider per framework port that the application binds. The project's own providers come
 * from `project.composition.ts` last, so they win (Angular resolves a token to its last provider).
 */
export const auroraPortProviders: Array<EnvironmentProviders | Provider> = [
  { provide: CurrentAccountService, useClass: CurrentAccountIamAdapter },
  ...projectProviders,
];
