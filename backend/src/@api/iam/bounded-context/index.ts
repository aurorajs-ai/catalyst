/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/bounded-context.module.yaml
 */
// 1 - export DTOs
export { IamBoundedContextDto } from './dto/iam-bounded-context.dto.js';
export { IamUpdateBoundedContextByIdDto } from './dto/iam-update-bounded-context-by-id.dto.js';
export { IamUpdateBoundedContextsDto } from './dto/iam-update-bounded-contexts.dto.js';

// 2 - export controllers
export {};

// 3 - export resolvers
export {
  IamCreateBoundedContextResolver,
  IamDeleteBoundedContextByIdResolver,
  IamFindBoundedContextByIdResolver,
  IamGetBoundedContextsResolver,
  IamPaginateBoundedContextsResolver,
  IamUpdateBoundedContextByIdResolver,
};

// 4 - import controllers

// 5 - import resolvers
import { IamCreateBoundedContextResolver } from './resolvers/iam-create-bounded-context.resolver.js';
import { IamDeleteBoundedContextByIdResolver } from './resolvers/iam-delete-bounded-context-by-id.resolver.js';
import { IamFindBoundedContextByIdResolver } from './resolvers/iam-find-bounded-context-by-id.resolver.js';
import { IamGetBoundedContextsResolver } from './resolvers/iam-get-bounded-contexts.resolver.js';
import { IamPaginateBoundedContextsResolver } from './resolvers/iam-paginate-bounded-contexts.resolver.js';
import { IamUpdateBoundedContextByIdResolver } from './resolvers/iam-update-bounded-context-by-id.resolver.js';

export const IamBoundedContextApiControllers = [];

export const IamBoundedContextApiResolvers = [
  IamCreateBoundedContextResolver,
  IamPaginateBoundedContextsResolver,
  IamGetBoundedContextsResolver,
  IamFindBoundedContextByIdResolver,
  IamUpdateBoundedContextByIdResolver,
  IamDeleteBoundedContextByIdResolver,
];
