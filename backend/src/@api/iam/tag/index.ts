/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tag.module.yaml
 */
// 1 - export DTOs
export { IamTagDto } from './dto/iam-tag.dto.js';
export { IamUpdateTagByIdDto } from './dto/iam-update-tag-by-id.dto.js';
export { IamUpdateTagsDto } from './dto/iam-update-tags.dto.js';

// 2 - export controllers
export {};

// 3 - export resolvers
export {
  IamCreateTagResolver,
  IamDeleteTagByIdResolver,
  IamFindTagByIdResolver,
  IamPaginateTagsResolver,
  IamUpdateTagByIdResolver,
};

// 4 - import controllers

// 5 - import resolvers
import { IamCreateTagResolver } from './resolvers/iam-create-tag.resolver.js';
import { IamDeleteTagByIdResolver } from './resolvers/iam-delete-tag-by-id.resolver.js';
import { IamFindTagByIdResolver } from './resolvers/iam-find-tag-by-id.resolver.js';
import { IamPaginateTagsResolver } from './resolvers/iam-paginate-tags.resolver.js';
import { IamUpdateTagByIdResolver } from './resolvers/iam-update-tag-by-id.resolver.js';

export const IamTagApiControllers = [];

export const IamTagApiResolvers = [
  IamCreateTagResolver,
  IamPaginateTagsResolver,
  IamFindTagByIdResolver,
  IamUpdateTagByIdResolver,
  IamDeleteTagByIdResolver,
];
