/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/user.module.yaml
 */
import { IamDrizzleUserRepository } from '@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamDeleteUserByIdService {
  constructor(private readonly repository: IamDrizzleUserRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const user = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(user.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
