/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ToolsUpdateAgentVersionByIdInput } from '@api/graphql.js';
import { ToolsUpdateAgentVersionByIdDto } from '@api/tools/agent-version/index.js';
import { ToolsAgentVersionFieldSchema } from '@app/tools/agent-version/domain/index.js';
import { ApplySchema, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsCreateDraftAgentVersionHandler {
  // TODO: inject services needed for this operation
  constructor() {}

  // @ApplySchema runs the aggregate's FieldSchema over `payload`. Two behaviours to know: it
  // REWRITES values (a `password` key is bcrypt-hashed right here, so never forward this payload
  // to another decorated handler), and it rejects with 400 a key matching a `readOnly` property,
  // or a `createOnly` one under 'update'. Yours to adjust: switch `operation` to 'create',
  // declare `payloadIndex: N` if `payload` moves off argument 0, or remove the decorator when
  // `payload` is not aggregate-shaped — removal is required, not cosmetic: a primitive arrives
  // mangled, because the pipeline copies it with a spread.
  @ApplySchema({ schema: ToolsAgentVersionFieldSchema, operation: 'update' })
  async main(
    payload: ToolsUpdateAgentVersionByIdInput | ToolsUpdateAgentVersionByIdDto,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    // TODO: implement business logic
    return true;
  }
}
