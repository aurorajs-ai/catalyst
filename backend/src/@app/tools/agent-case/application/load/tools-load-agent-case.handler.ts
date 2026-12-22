/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-case.module.yaml
 */
import { ToolsUpdateAgentCaseByIdInput } from '@api/graphql.js';
import { ToolsUpdateAgentCaseByIdDto } from '@api/tools/agent-case/index.js';
import { ToolsAgentCaseFieldSchema } from '@app/tools/agent-case/domain/index.js';
import { ApplySchema, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsLoadAgentCaseHandler {
  // TODO: inject services needed for this operation
  constructor() {}

  // @ApplySchema runs the aggregate's FieldSchema over `payload`. Two behaviours to know: it
  // REWRITES values (a `password` key is bcrypt-hashed right here, so never forward this payload
  // to another decorated handler), and it rejects with 400 a key matching a `readOnly` property,
  // or a `createOnly` one under 'update'. Yours to adjust: switch `operation` to 'create',
  // declare `payloadIndex: N` if `payload` moves off argument 0, or remove the decorator when
  // `payload` is not aggregate-shaped — removal is required, not cosmetic: a primitive arrives
  // mangled, because the pipeline copies it with a spread.
  @ApplySchema({ schema: ToolsAgentCaseFieldSchema, operation: 'update' })
  async main(
    payload: ToolsUpdateAgentCaseByIdInput | ToolsUpdateAgentCaseByIdDto,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    // TODO: implement business logic
    return true;
  }
}
