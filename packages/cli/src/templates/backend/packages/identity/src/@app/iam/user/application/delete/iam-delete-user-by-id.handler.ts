/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/user.module.yaml
 */
import { IamUser } from '@api/graphql.js';
import { IamDeleteUserByIdService } from '@app/iam/user/application/delete/iam-delete-user-by-id.service.js';
import { IamFindUserByIdService } from '@app/iam/user/application/find/iam-find-user-by-id.service.js';
import { IamUserFieldSchema } from '@app/iam/user/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamDeleteUserByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: IamDeleteUserByIdService,
    private readonly findByIdService: IamFindUserByIdService,
  ) {}

  @EmitEvent('iam.user.deleted')
  @Format(IamUserFieldSchema)
  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<IamUser> {
    const user = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!user) {
      throw new NotFoundException(`IamUser with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return user;
  }
}
