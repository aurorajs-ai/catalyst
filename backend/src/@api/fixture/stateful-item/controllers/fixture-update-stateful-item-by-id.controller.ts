/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import {
  FixtureStatefulItemDto,
  FixtureUpdateStatefulItemByIdDto,
} from '@api/fixture/stateful-item/index.js';
import { FixtureUpdateStatefulItemByIdHandler } from '@app/fixture/stateful-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] stateful-item')
@Controller('fixture/stateful-item/update')
@Auth('fixture.statefulItem.update')
export class FixtureUpdateStatefulItemByIdController {
  constructor(private readonly handler: FixtureUpdateStatefulItemByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update stateful-item by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: FixtureStatefulItemDto,
  })
  async main(
    @Body() payload: FixtureUpdateStatefulItemByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
