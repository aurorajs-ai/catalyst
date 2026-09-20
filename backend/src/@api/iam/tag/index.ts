/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 */
// 1 - export DTOs
export { IamCreateTagDto } from './dto/iam-create-tag.dto.js';
export { IamTagDto } from './dto/iam-tag.dto.js';
export { IamUpdateTagByIdDto } from './dto/iam-update-tag-by-id.dto.js';
export { IamUpdateTagsDto } from './dto/iam-update-tags.dto.js';

// 2 - export controllers
export {
  IamCreateTagController,
  IamDeleteTagByIdController,
  IamFindTagByIdController,
  IamFindTagController,
  IamGetTagsController,
  IamPaginateTagsController,
  IamUpdateTagByIdController,
};

// 3 - export resolvers
export {
  IamCreateTagResolver,
  IamDeleteTagByIdResolver,
  IamFindTagByIdResolver,
  IamFindTagResolver,
  IamGetTagsResolver,
  IamPaginateTagsResolver,
  IamUpdateTagByIdResolver,
};

// 4 - import controllers
import { IamCreateTagController } from './controllers/iam-create-tag.controller.js';
import { IamDeleteTagByIdController } from './controllers/iam-delete-tag-by-id.controller.js';
import { IamFindTagByIdController } from './controllers/iam-find-tag-by-id.controller.js';
import { IamFindTagController } from './controllers/iam-find-tag.controller.js';
import { IamGetTagsController } from './controllers/iam-get-tags.controller.js';
import { IamPaginateTagsController } from './controllers/iam-paginate-tags.controller.js';
import { IamUpdateTagByIdController } from './controllers/iam-update-tag-by-id.controller.js';

// 5 - import resolvers
import { IamCreateTagResolver } from './resolvers/iam-create-tag.resolver.js';
import { IamDeleteTagByIdResolver } from './resolvers/iam-delete-tag-by-id.resolver.js';
import { IamFindTagByIdResolver } from './resolvers/iam-find-tag-by-id.resolver.js';
import { IamFindTagResolver } from './resolvers/iam-find-tag.resolver.js';
import { IamGetTagsResolver } from './resolvers/iam-get-tags.resolver.js';
import { IamPaginateTagsResolver } from './resolvers/iam-paginate-tags.resolver.js';
import { IamUpdateTagByIdResolver } from './resolvers/iam-update-tag-by-id.resolver.js';

export const IamTagApiControllers = [
  IamCreateTagController,
  IamPaginateTagsController,
  IamGetTagsController,
  IamFindTagByIdController,
  IamFindTagController,
  IamUpdateTagByIdController,
  IamDeleteTagByIdController,
];

export const IamTagApiResolvers = [
  IamCreateTagResolver,
  IamPaginateTagsResolver,
  IamGetTagsResolver,
  IamFindTagByIdResolver,
  IamFindTagResolver,
  IamUpdateTagByIdResolver,
  IamDeleteTagByIdResolver,
];
