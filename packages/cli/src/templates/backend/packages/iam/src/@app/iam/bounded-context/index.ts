/**
 * @aurora-catalyst-generated
 * @source cliter/iam/bounded-context.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { IamDrizzleBoundedContextRepository } from './infrastructure/drizzle/iam-drizzle-bounded-context.repository.js';
export { iamBoundedContextTable } from './infrastructure/drizzle/iam-drizzle-bounded-context.schema.js';

// 3 - import services
import { IamCreateBoundedContextService } from './application/create/iam-create-bounded-context.service.js';
import { IamCreateBoundedContextsService } from './application/create/iam-create-bounded-contexts.service.js';
import { IamDeleteBoundedContextByIdService } from './application/delete/iam-delete-bounded-context-by-id.service.js';
import { IamDeleteBoundedContextsService } from './application/delete/iam-delete-bounded-contexts.service.js';
import { IamFindBoundedContextByIdService } from './application/find/iam-find-bounded-context-by-id.service.js';
import { IamFindBoundedContextService } from './application/find/iam-find-bounded-context.service.js';
import { IamGetBoundedContextsService } from './application/get/iam-get-bounded-contexts.service.js';
import { IamPaginateBoundedContextsService } from './application/paginate/iam-paginate-bounded-contexts.service.js';
import { IamUpdateBoundedContextByIdService } from './application/update/iam-update-bounded-context-by-id.service.js';
import { IamUpdateBoundedContextsService } from './application/update/iam-update-bounded-contexts.service.js';

// 4 - import handlers
import { IamCreateBoundedContextHandler } from './application/create/iam-create-bounded-context.handler.js';
import { IamCreateBoundedContextsHandler } from './application/create/iam-create-bounded-contexts.handler.js';
import { IamDeleteBoundedContextByIdHandler } from './application/delete/iam-delete-bounded-context-by-id.handler.js';
import { IamDeleteBoundedContextsHandler } from './application/delete/iam-delete-bounded-contexts.handler.js';
import { IamFindBoundedContextByIdHandler } from './application/find/iam-find-bounded-context-by-id.handler.js';
import { IamFindBoundedContextHandler } from './application/find/iam-find-bounded-context.handler.js';
import { IamGetBoundedContextsHandler } from './application/get/iam-get-bounded-contexts.handler.js';
import { IamPaginateBoundedContextsHandler } from './application/paginate/iam-paginate-bounded-contexts.handler.js';
import { IamUpdateBoundedContextByIdHandler } from './application/update/iam-update-bounded-context-by-id.handler.js';
import { IamUpdateBoundedContextsHandler } from './application/update/iam-update-bounded-contexts.handler.js';

// 5 - export services
export {
  IamCreateBoundedContextService,
  IamCreateBoundedContextsService,
  IamDeleteBoundedContextByIdService,
  IamDeleteBoundedContextsService,
  IamFindBoundedContextByIdService,
  IamFindBoundedContextService,
  IamGetBoundedContextsService,
  IamPaginateBoundedContextsService,
  IamUpdateBoundedContextByIdService,
  IamUpdateBoundedContextsService,
};

// 6 - export handlers
export {
  IamCreateBoundedContextHandler,
  IamCreateBoundedContextsHandler,
  IamDeleteBoundedContextByIdHandler,
  IamDeleteBoundedContextsHandler,
  IamFindBoundedContextByIdHandler,
  IamFindBoundedContextHandler,
  IamGetBoundedContextsHandler,
  IamPaginateBoundedContextsHandler,
  IamUpdateBoundedContextByIdHandler,
  IamUpdateBoundedContextsHandler,
};

export const IamBoundedContextHandlers = [
  IamCreateBoundedContextHandler,
  IamCreateBoundedContextsHandler,
  IamPaginateBoundedContextsHandler,
  IamGetBoundedContextsHandler,
  IamFindBoundedContextByIdHandler,
  IamFindBoundedContextHandler,
  IamUpdateBoundedContextByIdHandler,
  IamUpdateBoundedContextsHandler,
  IamDeleteBoundedContextByIdHandler,
  IamDeleteBoundedContextsHandler,
];

export const IamBoundedContextServices = [
  IamCreateBoundedContextService,
  IamCreateBoundedContextsService,
  IamPaginateBoundedContextsService,
  IamGetBoundedContextsService,
  IamFindBoundedContextService,
  IamFindBoundedContextByIdService,
  IamUpdateBoundedContextByIdService,
  IamUpdateBoundedContextsService,
  IamDeleteBoundedContextByIdService,
  IamDeleteBoundedContextsService,
];
