/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - @CurrentAccount() forwarded to handlerMeta.currentAccount, so the state machine entry
 *    records who created the item.
 */
import {
  FixtureCreateStatefulItemDto,
  FixtureStatefulItemDto,
} from '@api/fixture/stateful-item/index.js';
import { FixtureCreateStatefulItemHandler } from '@app/fixture/stateful-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] stateful-item')
@Controller('fixture/stateful-item/create')
@Auth('fixture.statefulItem.create')
export class FixtureCreateStatefulItemController {
  constructor(private readonly handler: FixtureCreateStatefulItemHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create stateful-item' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: FixtureStatefulItemDto,
  })
  async main(
    @Body() payload: FixtureCreateStatefulItemDto,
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
