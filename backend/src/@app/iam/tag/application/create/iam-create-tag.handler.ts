/**
 * @aurora-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { IamCreateTagInput, IamTag } from '@api/graphql';
import { IamCreateTagService, IamFindTagByIdService } from '@app/iam/tag';
import { AuditingMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamCreateTagHandler {
  constructor(
    private readonly createService: IamCreateTagService,
    private readonly findByIdService: IamFindTagByIdService,
  ) {}

  async main(
    payload: IamCreateTagInput,
    timezone?: string,
    auditing?: AuditingMeta,
  ): Promise<IamTag> {
    await this.createService.main(payload, {
      timezone,
      repositoryOptions: {
        auditing,
      },
    });

    return await this.findByIdService.main(
      payload.id,
      {},
      {
        timezone,
      },
    );
  }
}
