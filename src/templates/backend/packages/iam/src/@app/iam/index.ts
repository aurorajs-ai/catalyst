import {
  IamSequelizeTagRepository,
  IamTagHandlers,
  IamTagModel,
  IamTagServices,
} from './tag';

/**
 * @aurora-catalyst-generated
 * @source cliter/iam
 */
export const IamHandlers = [...IamTagHandlers];
export const IamServices = [...IamTagServices];
export const IamModels = [IamTagModel];
export const IamRepositories = [IamSequelizeTagRepository];
