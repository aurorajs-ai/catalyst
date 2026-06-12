import { HubAppHandlers, HubAppModel, HubAppServices, HubSequelizeAppRepository } from './app';
import {
  HubAppAccountHandlers,
  HubAppAccountModel,
  HubAppAccountServices,
  HubSequelizeAppAccountRepository,
} from './app-account';

/**
 * @aurora-catalyst-generated
 * @source cliter/hub
 */
export const HubHandlers = [...HubAppHandlers, ...HubAppAccountHandlers];
export const HubServices = [...HubAppServices, ...HubAppAccountServices];
export const HubModels = [HubAppModel, HubAppAccountModel];
export const HubRepositories = [HubSequelizeAppRepository, HubSequelizeAppAccountRepository];
