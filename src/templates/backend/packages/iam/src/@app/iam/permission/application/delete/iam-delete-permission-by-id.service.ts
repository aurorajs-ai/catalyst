/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission.aurora.yaml
 */
import { IamSequelizePermissionRepository } from '@app/iam/permission';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamDeletePermissionByIdService {
  constructor(private readonly repository: IamSequelizePermissionRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const permission = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(permission.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
