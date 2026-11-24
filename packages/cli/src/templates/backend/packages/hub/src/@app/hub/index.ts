import {
  HubAppAccountHandlers,
  HubAppAccountServices,
  HubDrizzleAppAccountRepository,
} from './app-account/index.js';
import { HubAppHandlers, HubAppServices, HubDrizzleAppRepository } from './app/index.js';

/**
 * @aurora-catalyst-generated
 * @source blueprint/hub
 */
export const HubHandlers = [...HubAppHandlers, ...HubAppAccountHandlers];
export const HubServices = [...HubAppServices, ...HubAppAccountServices];
export const HubRepositories = [HubDrizzleAppRepository, HubDrizzleAppAccountRepository];
