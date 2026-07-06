/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { GapFinderPaginateFxRatesService } from '@app/gap-finder/fx-rate';
import { GapFinderFxRateFieldSchema } from '@app/gap-finder/fx-rate/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderPaginateFxRatesHandler {
  constructor(private readonly paginateService: GapFinderPaginateFxRatesService) {}

  @Format(GapFinderFxRateFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
