/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/bounded-context.module.yaml
 */
import {
  IamBoundedContext,
  IamCreateBoundedContextInput,
  IamUpdateBoundedContextByIdInput,
  IamUpdateBoundedContextsInput,
} from '@api/graphql.js';
import { iamBoundedContextTable } from '@app/iam/bounded-context/infrastructure/drizzle/iam-drizzle-bounded-context.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class IamDrizzleBoundedContextRepository extends DrizzleCatalystRepository<
  typeof iamBoundedContextTable.$inferSelect,
  IamBoundedContext,
  IamCreateBoundedContextInput,
  IamUpdateBoundedContextByIdInput,
  IamUpdateBoundedContextsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = iamBoundedContextTable;
    this.queryKey = 'iamBoundedContext';
    this.aggregateName = 'IamBoundedContext';
  }
}
