import { IamAccount } from '@api/graphql.js';
import { IamMeMetaItemsDto } from '@api/iam/account/index.js';
import { IamRemoveMeMetaItemsHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] account')
@Controller('iam/account/remove-me-meta-items')
@Auth()
export class IamRemoveMeMetaItemsController {
  constructor(private readonly handler: IamRemoveMeMetaItemsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({
    summary: 'Remove items from a catalogued list of the meta of the authenticated user',
  })
  @ApiOkResponse({
    description: 'The resulting list stored under the key.',
    type: [Object],
  })
  async main(
    @Body() payload: IamMeMetaItemsDto,
    @CurrentAccount() currentAccount: IamAccount,
    @Timezone() timezone?: string,
  ): Promise<unknown[]> {
    return await this.handler.main(payload, currentAccount, { timezone });
  }
}
