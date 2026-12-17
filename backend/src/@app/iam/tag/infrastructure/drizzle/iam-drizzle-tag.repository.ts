/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tag.module.yaml
 */
import {
  IamCreateTagInput,
  IamTag,
  IamUpdateTagByIdInput,
  IamUpdateTagsInput,
} from '@api/graphql.js';
import { iamTagTable } from '@app/iam/tag/infrastructure/drizzle/iam-drizzle-tag.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class IamDrizzleTagRepository extends DrizzleCatalystRepository<
  typeof iamTagTable.$inferSelect,
  IamTag,
  IamCreateTagInput,
  IamUpdateTagByIdInput,
  IamUpdateTagsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = iamTagTable;
    this.queryKey = 'iamTag';
    this.aggregateName = 'IamTag';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
