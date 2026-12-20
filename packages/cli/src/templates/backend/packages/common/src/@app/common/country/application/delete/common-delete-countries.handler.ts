/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */
import { CommonCountry } from '@api/graphql.js';
import { CommonDeleteCountriesService } from '@app/common/country/application/delete/common-delete-countries.service.js';
import { CommonGetCountriesService } from '@app/common/country/application/get/common-get-countries.service.js';
import { CommonCountryFieldSchema } from '@app/common/country/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class CommonDeleteCountriesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: CommonDeleteCountriesService,
    private readonly getService: CommonGetCountriesService,
  ) {}

  @EmitEvent('common.country.deleted')
  @Format(CommonCountryFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonCountry[]> {
    // The DELETE removes every row matching `where` and ignores `limit`, `offset`, `order` and
    // `aggregation`: the rows returned and emitted must be those same rows. The read keeps `where`
    // and `relations` only (`relations` loads children and never removes a parent row), and sets
    // each only when present: the Query DSL validator rejects a key holding `undefined`, and a
    // bulk delete without `where` must reach the repository's 400, not that validator's 500.
    const countries = await this.getService.main(
      {
        ...(queryStatement?.where && { where: queryStatement.where }),
        ...(queryStatement?.relations && { relations: queryStatement.relations }),
      },
      {
        ...(constraint?.where && { where: constraint.where }),
        ...(constraint?.relations && { relations: constraint.relations }),
      },
      handlerMeta,
    );

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return countries;
  }
}
