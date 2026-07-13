/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 */
// 1 - export DTOs
export { IamCreateTagDto } from './dto/iam-create-tag.dto';
export { IamTagDto } from './dto/iam-tag.dto';
export { IamUpdateTagByIdDto } from './dto/iam-update-tag-by-id.dto';
export { IamUpdateTagsDto } from './dto/iam-update-tags.dto';
// MANUALLY WIRED (add-custom-fields, task 5.5) — additionalApis DTO refinement.
export {
  IamCustomFieldValueSubmissionDto,
  IamSubmitCustomFieldValuesTagDto,
} from './dto/iam-submit-custom-field-values-tag.dto';

// 2 - export controllers
export {
  IamCreateTagController,
  IamDeleteTagByIdController,
  IamFindTagByIdController,
  IamFindTagController,
  IamGetTagsController,
  IamPaginateTagsController,
  IamUpdateTagByIdController,
  // MANUALLY WIRED (add-custom-fields) — the CLI scaffolded these controllers (additionalApis)
  // but did not register them in this barrel; see task report.
  IamGetCustomFieldValuesTagController,
  IamSubmitCustomFieldValuesTagController,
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
  // MANUALLY WIRED (add-custom-fields, task 1.10) — the CLI scaffolded these resolvers
  // (hasCustomFields field resolver + additionalApis submit mutation) but did not register them
  // in this barrel; see task report. `iam-get-custom-field-values-tag.resolver.ts` was DELETED
  // (not wired) — redundant with `IamTagCustomFieldValueResolver`'s `customFieldValues` field,
  // which already covers reads via GraphQL relations.
  IamTagCustomFieldValueResolver,
  IamSubmitCustomFieldValuesTagResolver,
};

// 4 - import controllers
import { IamCreateTagController } from './controllers/iam-create-tag.controller';
import { IamDeleteTagByIdController } from './controllers/iam-delete-tag-by-id.controller';
import { IamFindTagByIdController } from './controllers/iam-find-tag-by-id.controller';
import { IamFindTagController } from './controllers/iam-find-tag.controller';
import { IamGetCustomFieldValuesTagController } from './controllers/iam-get-custom-field-values-tag.controller';
import { IamGetTagsController } from './controllers/iam-get-tags.controller';
import { IamPaginateTagsController } from './controllers/iam-paginate-tags.controller';
import { IamSubmitCustomFieldValuesTagController } from './controllers/iam-submit-custom-field-values-tag.controller';
import { IamUpdateTagByIdController } from './controllers/iam-update-tag-by-id.controller';

// 5 - import resolvers
import { IamCreateTagResolver } from './resolvers/iam-create-tag.resolver';
import { IamDeleteTagByIdResolver } from './resolvers/iam-delete-tag-by-id.resolver';
import { IamFindTagByIdResolver } from './resolvers/iam-find-tag-by-id.resolver';
import { IamFindTagResolver } from './resolvers/iam-find-tag.resolver';
import { IamGetTagsResolver } from './resolvers/iam-get-tags.resolver';
import { IamPaginateTagsResolver } from './resolvers/iam-paginate-tags.resolver';
import { IamSubmitCustomFieldValuesTagResolver } from './resolvers/iam-submit-custom-field-values-tag.resolver';
import { IamTagCustomFieldValueResolver } from './resolvers/iam-tag-custom-field-value.resolver';
import { IamUpdateTagByIdResolver } from './resolvers/iam-update-tag-by-id.resolver';

export const IamTagApiControllers = [
  IamCreateTagController,
  IamPaginateTagsController,
  IamGetTagsController,
  IamFindTagByIdController,
  IamFindTagController,
  IamUpdateTagByIdController,
  IamDeleteTagByIdController,
  // MANUALLY WIRED (add-custom-fields)
  IamGetCustomFieldValuesTagController,
  IamSubmitCustomFieldValuesTagController,
];

export const IamTagApiResolvers = [
  IamCreateTagResolver,
  IamPaginateTagsResolver,
  IamGetTagsResolver,
  IamFindTagByIdResolver,
  IamFindTagResolver,
  IamUpdateTagByIdResolver,
  IamDeleteTagByIdResolver,
  // MANUALLY WIRED (add-custom-fields, task 1.10)
  IamTagCustomFieldValueResolver,
  IamSubmitCustomFieldValuesTagResolver,
];
