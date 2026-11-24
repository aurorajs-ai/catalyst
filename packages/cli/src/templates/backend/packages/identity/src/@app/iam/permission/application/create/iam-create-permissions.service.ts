/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission.module.yaml
 */
import { IamCreatePermissionInput } from '@api/graphql.js';
import { IamDrizzlePermissionRepository } from '@app/iam/permission/infrastructure/drizzle/iam-drizzle-permission.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamCreatePermissionsService {
  constructor(private readonly repository: IamDrizzlePermissionRepository) {}

  async main(payload: IamCreatePermissionInput[], handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
