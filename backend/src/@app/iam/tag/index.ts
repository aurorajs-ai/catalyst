/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tag.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { IamDrizzleTagRepository } from './infrastructure/drizzle/iam-drizzle-tag.repository.js';
export { iamTagTable } from './infrastructure/drizzle/iam-drizzle-tag.schema.js';

// 3 - import services
import { IamCreateTagService } from './application/create/iam-create-tag.service.js';
import { IamDeleteTagByIdService } from './application/delete/iam-delete-tag-by-id.service.js';
import { IamFindTagByIdService } from './application/find/iam-find-tag-by-id.service.js';
import { IamPaginateTagsService } from './application/paginate/iam-paginate-tags.service.js';
import { IamUpdateTagByIdService } from './application/update/iam-update-tag-by-id.service.js';

// 4 - import handlers
import { IamCreateTagHandler } from './application/create/iam-create-tag.handler.js';
import { IamDeleteTagByIdHandler } from './application/delete/iam-delete-tag-by-id.handler.js';
import { IamFindTagByIdHandler } from './application/find/iam-find-tag-by-id.handler.js';
import { IamPaginateTagsHandler } from './application/paginate/iam-paginate-tags.handler.js';
import { IamUpdateTagByIdHandler } from './application/update/iam-update-tag-by-id.handler.js';

// 5 - export services
export {
  IamCreateTagService,
  IamDeleteTagByIdService,
  IamFindTagByIdService,
  IamPaginateTagsService,
  IamUpdateTagByIdService,
};

// 6 - export handlers
export {
  IamCreateTagHandler,
  IamDeleteTagByIdHandler,
  IamFindTagByIdHandler,
  IamPaginateTagsHandler,
  IamUpdateTagByIdHandler,
};

export const IamTagHandlers = [
  IamCreateTagHandler,
  IamPaginateTagsHandler,
  IamFindTagByIdHandler,
  IamUpdateTagByIdHandler,
  IamDeleteTagByIdHandler,
];

export const IamTagServices = [
  IamCreateTagService,
  IamPaginateTagsService,
  IamFindTagByIdService,
  IamUpdateTagByIdService,
  IamDeleteTagByIdService,
];
