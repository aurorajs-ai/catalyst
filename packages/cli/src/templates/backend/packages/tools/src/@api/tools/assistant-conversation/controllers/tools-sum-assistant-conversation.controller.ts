/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import { ToolsSumAssistantConversationHandler } from '@app/tools/assistant-conversation/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] assistant-conversation')
@Controller('tools/assistant-conversation/sum')
@Auth('tools.assistantConversation.get')
export class ToolsSumAssistantConversationController {
  constructor(private readonly handler: ToolsSumAssistantConversationHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Sum a column of assistant-conversations according to query' })
  @ApiOkResponse({ description: 'The column has been summed successfully.', type: Number })
  @ApiQuery({ name: 'field', type: String })
  @ApiQuery({ name: 'queryStatement', type: Object })
  @ApiQuery({ name: 'constraint', type: Object })
  async main(
    @Body('field') field: string,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(field, queryStatement, constraint, {
      timezone,
    });
  }
}
