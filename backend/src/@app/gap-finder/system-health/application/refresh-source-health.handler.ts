import { GapFinderSourceHealthcheckService } from '@app/gap-finder/shared/services';
import { GapFinderGetSourceRegistriesHandler } from '@app/gap-finder/source-registry';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { mapSourceRegistryRow, SourceHealthRow } from '../domain';

/**
 * `gapFinderRefreshSourceHealth` (design D2/D5): on-demand trigger for the SAME
 * `GapFinderSourceHealthcheckService.run()` the cron uses (no divergent logic), then re-reads
 * `sources[]` so the view can repaint without a second round-trip. Gated by `gapFinder.health.run`
 * (menor privilegio — separate from `.access`, since this consumes external source budget).
 */
@Injectable()
export class RefreshSourceHealthHandler {
  constructor(
    private readonly sourceHealthcheckService: GapFinderSourceHealthcheckService,
    private readonly getSourceRegistriesHandler: GapFinderGetSourceRegistriesHandler,
  ) {}

  async main(handlerMeta?: HandlerMeta): Promise<SourceHealthRow[]> {
    await this.sourceHealthcheckService.run();

    const sourceRows = await this.getSourceRegistriesHandler.main({}, undefined, handlerMeta);

    return (sourceRows as any[]).map(mapSourceRegistryRow);
  }
}
