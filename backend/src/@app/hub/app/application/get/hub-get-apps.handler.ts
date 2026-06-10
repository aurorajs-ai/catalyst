/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 *
 * SECURITY DIVERGENCE — do NOT remove this block on regeneration.
 * Threat: hubGetApps is a public dashboard read gated by hub.dashboard.access.
 * A client that supplies `constraint: { include: [{ association: 'application' }] }`
 * would trigger eager-loading of OAuthApplication, whose `secret` column is stored
 * as plaintext varchar.  The sanitizeIncludes() call below strips `include` from
 * BOTH queryStatement and constraint before forwarding to the service.
 * `where` / `order` / `limit` / `offset` are preserved; only `include` is dropped.
 * The systemic fix (type:password on secret) is tracked separately.
 */
import { HubApp } from '@api/graphql';
import { HubGetAppsService } from '@app/hub/app';
import { HubAppFieldSchema } from '@app/hub/app/domain';
import { Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

/** Strip the `include` key from a QueryStatement without mutating the original. */
function sanitizeIncludes(
  statement: QueryStatement | undefined,
): QueryStatement | undefined {
  if (!statement) return statement;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { include: _dropped, ...safe } = statement as QueryStatement & { include?: unknown };
  return safe as QueryStatement;
}

@Injectable()
export class HubGetAppsHandler {
  constructor(private readonly getService: HubGetAppsService) {}

  @Format(HubAppFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<HubApp[]> {
    return await this.getService.main(
      sanitizeIncludes(queryStatement),
      sanitizeIncludes(constraint),
      handlerMeta,
    );
  }
}
