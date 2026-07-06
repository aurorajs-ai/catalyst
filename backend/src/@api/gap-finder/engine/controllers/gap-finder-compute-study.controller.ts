import { ComputeStudyHandler, ComputeStudyResponse } from '@app/gap-finder/engine';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { GapFinderComputeStudyDto } from '../dto/gap-finder-compute-study.dto';

/**
 * Thin REST transport for the compute flow (HR-FLOWS-001): parses the body, calls the
 * composite handler, returns its response. No business logic, no error mapping here — the
 * handler owns validation, assembly, calculation, persistence and error→HTTP translation.
 */
@ApiTags('[gap-finder] engine')
@Controller('gap-finder/engine')
@Auth('gapFinder.engine.create')
export class GapFinderComputeStudyController {
  constructor(private readonly handler: ComputeStudyHandler) {}

  @Post('compute')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Compute a valuation-gap study for a ticker (live or point-in-time)' })
  @ApiOkResponse({
    description: 'The full traceable EngineResult plus persistence metadata.',
  })
  async main(
    @Body() payload: GapFinderComputeStudyDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ComputeStudyResponse> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
