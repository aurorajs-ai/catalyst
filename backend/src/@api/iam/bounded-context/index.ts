/**
 * @aurora-catalyst-generated
 * @source cliter/iam/bounded-context.aurora.yaml
 */
// 1 - export DTOs
export { IamBoundedContextDto } from './dto/iam-bounded-context.dto.js';
export { IamCreateBoundedContextDto } from './dto/iam-create-bounded-context.dto.js';
export { IamUpdateBoundedContextByIdDto } from './dto/iam-update-bounded-context-by-id.dto.js';
export { IamUpdateBoundedContextsDto } from './dto/iam-update-bounded-contexts.dto.js';

// 2 - export controllers
export {
  IamCreateBoundedContextController,
  IamCreateBoundedContextsController,
  IamDeleteBoundedContextByIdController,
  IamDeleteBoundedContextsController,
  IamFindBoundedContextByIdController,
  IamFindBoundedContextController,
  IamGetBoundedContextsController,
  IamPaginateBoundedContextsController,
  IamUpdateBoundedContextByIdController,
  IamUpdateBoundedContextsController,
};

// 3 - export resolvers
export {
  IamCreateBoundedContextResolver,
  IamCreateBoundedContextsResolver,
  IamDeleteBoundedContextByIdResolver,
  IamDeleteBoundedContextsResolver,
  IamFindBoundedContextByIdResolver,
  IamFindBoundedContextResolver,
  IamGetBoundedContextsResolver,
  IamPaginateBoundedContextsResolver,
  IamUpdateBoundedContextByIdResolver,
  IamUpdateBoundedContextsResolver,
};

// 4 - import controllers
import { IamCreateBoundedContextController } from './controllers/iam-create-bounded-context.controller.js';
import { IamCreateBoundedContextsController } from './controllers/iam-create-bounded-contexts.controller.js';
import { IamDeleteBoundedContextByIdController } from './controllers/iam-delete-bounded-context-by-id.controller.js';
import { IamDeleteBoundedContextsController } from './controllers/iam-delete-bounded-contexts.controller.js';
import { IamFindBoundedContextByIdController } from './controllers/iam-find-bounded-context-by-id.controller.js';
import { IamFindBoundedContextController } from './controllers/iam-find-bounded-context.controller.js';
import { IamGetBoundedContextsController } from './controllers/iam-get-bounded-contexts.controller.js';
import { IamPaginateBoundedContextsController } from './controllers/iam-paginate-bounded-contexts.controller.js';
import { IamUpdateBoundedContextByIdController } from './controllers/iam-update-bounded-context-by-id.controller.js';
import { IamUpdateBoundedContextsController } from './controllers/iam-update-bounded-contexts.controller.js';

// 5 - import resolvers
import { IamCreateBoundedContextResolver } from './resolvers/iam-create-bounded-context.resolver.js';
import { IamCreateBoundedContextsResolver } from './resolvers/iam-create-bounded-contexts.resolver.js';
import { IamDeleteBoundedContextByIdResolver } from './resolvers/iam-delete-bounded-context-by-id.resolver.js';
import { IamDeleteBoundedContextsResolver } from './resolvers/iam-delete-bounded-contexts.resolver.js';
import { IamFindBoundedContextByIdResolver } from './resolvers/iam-find-bounded-context-by-id.resolver.js';
import { IamFindBoundedContextResolver } from './resolvers/iam-find-bounded-context.resolver.js';
import { IamGetBoundedContextsResolver } from './resolvers/iam-get-bounded-contexts.resolver.js';
import { IamPaginateBoundedContextsResolver } from './resolvers/iam-paginate-bounded-contexts.resolver.js';
import { IamUpdateBoundedContextByIdResolver } from './resolvers/iam-update-bounded-context-by-id.resolver.js';
import { IamUpdateBoundedContextsResolver } from './resolvers/iam-update-bounded-contexts.resolver.js';

export const IamBoundedContextApiControllers = [
  IamCreateBoundedContextController,
  IamCreateBoundedContextsController,
  IamPaginateBoundedContextsController,
  IamGetBoundedContextsController,
  IamFindBoundedContextByIdController,
  IamFindBoundedContextController,
  IamUpdateBoundedContextByIdController,
  IamUpdateBoundedContextsController,
  IamDeleteBoundedContextByIdController,
  IamDeleteBoundedContextsController,
];

export const IamBoundedContextApiResolvers = [
  IamCreateBoundedContextResolver,
  IamCreateBoundedContextsResolver,
  IamPaginateBoundedContextsResolver,
  IamGetBoundedContextsResolver,
  IamFindBoundedContextByIdResolver,
  IamFindBoundedContextResolver,
  IamUpdateBoundedContextByIdResolver,
  IamUpdateBoundedContextsResolver,
  IamDeleteBoundedContextByIdResolver,
  IamDeleteBoundedContextsResolver,
];
