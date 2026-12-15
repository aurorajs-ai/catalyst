/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission-role.module.yaml
 */
import {
  IamCreatePermissionRoleInput,
  IamPermissionRole,
  IamUpdatePermissionRoleByIdInput,
  IamUpdatePermissionsRolesInput,
} from '@api/graphql.js';
import { iamPermissionRoleTable } from '@app/iam/permission-role/infrastructure/drizzle/iam-drizzle-permission-role.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class IamDrizzlePermissionRoleRepository extends DrizzleCatalystRepository<
  typeof iamPermissionRoleTable.$inferSelect,
  IamPermissionRole,
  IamCreatePermissionRoleInput,
  IamUpdatePermissionRoleByIdInput,
  IamUpdatePermissionsRolesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = iamPermissionRoleTable;
    this.queryKey = 'iamPermissionRole';
    this.aggregateName = 'IamPermissionRole';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
