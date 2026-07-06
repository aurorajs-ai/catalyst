import { IngestionSummary, IngestTickerHandler } from '@app/gap-finder/ingestion';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { GapFinderIngestTickerDto } from '../dto/gap-finder-ingest-ticker.dto';

/**
 * Thin REST transport for the ingestion flow (HR-FLOWS-001): parses the body, calls the
 * composite handler, returns its summary. No business logic, no error mapping here.
 * Synchronous 200 by design (D7) — Fase 5 can move to 202 without changing the contract.
 */
@ApiTags('[gap-finder] ingestion')
@Controller('gap-finder/ingestion')
@Auth('gapFinder.ingestion.create')
export class GapFinderIngestTickerController {
  constructor(private readonly handler: IngestTickerHandler) {}

  @Post('ingest')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Ingest a ticker and its peer group from the configured source' })
  @ApiOkResponse({
    description: 'Per-company ingestion summary (ingested / cached / quarantined / degraded).',
  })
  async main(
    @Body() payload: GapFinderIngestTickerDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<IngestionSummary> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
