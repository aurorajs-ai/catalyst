/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { IamUpdateTagByIdInput } from '@api/graphql';
import { IamUpdateTagByIdDto } from '@api/iam/tag';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamSubmitCustomFieldValuesTagHandler {
  // TODO: inject services needed for this operation
  constructor() {}

  async main(
    payload: IamUpdateTagByIdInput | IamUpdateTagByIdDto,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    // TODO: implement business logic
    return true;
  }
}
