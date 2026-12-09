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
    const countries = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return countries;
  }
}
