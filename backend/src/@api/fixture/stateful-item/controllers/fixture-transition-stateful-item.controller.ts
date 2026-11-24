/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - body is FixtureTransitionStatefulItemDto and the operation returns the item.
 *  - @CurrentAccount() forwarded to handlerMeta.currentAccount: the state machine authorizes the
 *    manual transition against the roles of this account.
 */
import {
  FixtureStatefulItemDto,
  FixtureTransitionStatefulItemDto,
} from '@api/fixture/stateful-item/index.js';
import { FixtureTransitionStatefulItemHandler } from '@app/fixture/stateful-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] stateful-item')
@Controller('fixture/stateful-item/transition')
@Auth('fixture.statefulItem.update')
export class FixtureTransitionStatefulItemController {
  constructor(private readonly handler: FixtureTransitionStatefulItemHandler) {}

  @Post()
  @ApiOperation({ summary: 'transition stateful-item' })
  @ApiCreatedResponse({
    description: 'The item has been moved to the target state.',
    type: FixtureStatefulItemDto,
  })
  async main(
    @Body() payload: FixtureTransitionStatefulItemDto,
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      currentAccount,
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
