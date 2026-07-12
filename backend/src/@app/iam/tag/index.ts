/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { IamDrizzleTagRepository } from './infrastructure/drizzle/iam-drizzle-tag.repository';
export { iamTagTable } from './infrastructure/drizzle/iam-drizzle-tag.schema';
// MANUALLY RECONCILED (add-custom-fields, task 5.2) — the generator created
// iam-drizzle-tag-custom-field-value.schema.ts (referenced by iam.relations.ts) but never
// exported it from this barrel; the relations file's import silently failed to compile. Flag
// for the CLI template.
export { iamTagCustomFieldValueTable } from './infrastructure/drizzle/iam-drizzle-tag-custom-field-value.schema';
// MANUALLY ADDED (add-custom-fields, Group 5) — hand-written repository for the satellite table
// (the generator does not scaffold one; see task report).
export { IamDrizzleTagCustomFieldValueRepository } from './infrastructure/drizzle/iam-drizzle-tag-custom-field-value.repository';

// 3 - import services
import { IamCreateTagService } from './application/create/iam-create-tag.service';
import { IamDeleteTagByIdService } from './application/delete/iam-delete-tag-by-id.service';
import { IamFindTagByIdService } from './application/find/iam-find-tag-by-id.service';
import { IamFindTagService } from './application/find/iam-find-tag.service';
import { IamGetTagsService } from './application/get/iam-get-tags.service';
import { IamPaginateTagsService } from './application/paginate/iam-paginate-tags.service';
import { IamUpdateTagByIdService } from './application/update/iam-update-tag-by-id.service';

// 4 - import handlers
import { IamCreateTagHandler } from './application/create/iam-create-tag.handler';
import { IamDeleteTagByIdHandler } from './application/delete/iam-delete-tag-by-id.handler';
import { IamFindTagByIdHandler } from './application/find/iam-find-tag-by-id.handler';
import { IamFindTagHandler } from './application/find/iam-find-tag.handler';
import { IamGetCustomFieldValuesTagHandler } from './application/get-custom-field-values/iam-get-custom-field-values-tag.handler';
import { IamGetTagsHandler } from './application/get/iam-get-tags.handler';
import { IamPaginateTagsHandler } from './application/paginate/iam-paginate-tags.handler';
import { IamSubmitCustomFieldValuesTagHandler } from './application/submit-custom-field-values/iam-submit-custom-field-values-tag.handler';
import { IamUpdateTagByIdHandler } from './application/update/iam-update-tag-by-id.handler';

// 5 - export services
export {
  IamCreateTagService,
  IamDeleteTagByIdService,
  IamFindTagByIdService,
  IamFindTagService,
  IamGetTagsService,
  IamPaginateTagsService,
  IamUpdateTagByIdService,
};

// 6 - export handlers
export {
  IamCreateTagHandler,
  IamDeleteTagByIdHandler,
  IamFindTagByIdHandler,
  IamFindTagHandler,
  IamGetCustomFieldValuesTagHandler,
  IamGetTagsHandler,
  IamPaginateTagsHandler,
  IamSubmitCustomFieldValuesTagHandler,
  IamUpdateTagByIdHandler,
};

export const IamTagHandlers = [
  IamCreateTagHandler,
  IamPaginateTagsHandler,
  IamGetTagsHandler,
  IamFindTagByIdHandler,
  IamFindTagHandler,
  IamUpdateTagByIdHandler,
  IamDeleteTagByIdHandler,
  // MANUALLY WIRED (add-custom-fields)
  IamGetCustomFieldValuesTagHandler,
  IamSubmitCustomFieldValuesTagHandler,
];

export const IamTagServices = [
  IamCreateTagService,
  IamPaginateTagsService,
  IamGetTagsService,
  IamFindTagService,
  IamFindTagByIdService,
  IamUpdateTagByIdService,
  IamDeleteTagByIdService,
];
