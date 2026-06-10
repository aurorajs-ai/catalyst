import { HubAppHandlers, HubAppModel, HubAppServices, HubSequelizeAppRepository } from './app';

/**
 * @aurora-catalyst-generated
 * @source cliter/hub
 */
export const HubHandlers = [...HubAppHandlers];
export const HubServices = [...HubAppServices];
export const HubModels = [HubAppModel];
export const HubRepositories = [HubSequelizeAppRepository];
