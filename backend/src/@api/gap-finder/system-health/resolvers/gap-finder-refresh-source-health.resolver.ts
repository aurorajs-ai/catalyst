import { GapFinderSourceHealth as GapFinderSourceHealthGraphql } from '@api/graphql';
import { RefreshSourceHealthHandler, SourceHealthRow } from '@app/gap-finder/system-health';
import { Auth } from '@aurora/decorators';
import { HandlerMeta, Timezone } from '@aurorajs.dev/core-back';
import { Mutation, Resolver } from '@nestjs/graphql';

/**
 * Thin GraphQL transport for `gapFinderRefreshSourceHealth` (design D2/D5, HR-FLOWS-001). ALL
 * logic lives in `RefreshSourceHealthHandler.main` (delegates to the SAME executor service the
 * cron uses). Gated by `gapFinder.health.run` — separate, lower-privilege permission from the
 * query's `.access` (this mutation consumes external source budget).
 */
@Resolver()
@Auth('gapFinder.health.run')
export class GapFinderRefreshSourceHealthResolver {
  constructor(private readonly handler: RefreshSourceHealthHandler) {}

  @Mutation('gapFinderRefreshSourceHealth')
  async main(@Timezone() timezone?: string): Promise<GapFinderSourceHealthGraphql[]> {
    const handlerMeta: HandlerMeta = { timezone };

    const sources = await this.handler.main(handlerMeta);

    return sources.map(mapSource);
  }
}

function mapSource(row: SourceHealthRow): GapFinderSourceHealthGraphql {
  return {
    code: row.code,
    isActive: row.isActive,
    health: row.health as GapFinderSourceHealthGraphql['health'],
    lastHealthcheck: row.lastHealthcheck,
    lastLatencyMs: row.lastLatencyMs,
    capabilities: row.capabilities,
  };
}
