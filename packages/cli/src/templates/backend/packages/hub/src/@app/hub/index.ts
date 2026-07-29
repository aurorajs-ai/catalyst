import {
  HubAppHandlers,
  HubAppServices,
  HubDrizzleAppRepository,
} from './app';
import {
  HubAppAccountHandlers,
  HubAppAccountServices,
  HubDrizzleAppAccountRepository,
} from './app-account';

/**
 * @aurora-catalyst-generated
 * @source cliter/hub
 */
export const HubHandlers = [...HubAppHandlers, ...HubAppAccountHandlers];
export const HubServices = [...HubAppServices, ...HubAppAccountServices];
export const HubRepositories = [
  HubDrizzleAppRepository,
  HubDrizzleAppAccountRepository,
];
