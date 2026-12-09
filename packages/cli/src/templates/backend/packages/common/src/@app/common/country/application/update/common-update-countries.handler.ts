/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */
import { CommonCountry, CommonUpdateCountriesInput } from '@api/graphql.js';
import { CommonGetCountriesService } from '@app/common/country/application/get/common-get-countries.service.js';
import { CommonUpdateCountriesService } from '@app/common/country/application/update/common-update-countries.service.js';
import { CommonCountryFieldSchema } from '@app/common/country/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class CommonUpdateCountriesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: CommonUpdateCountriesService,
    private readonly getService: CommonGetCountriesService,
  ) {}

  @EmitEvent('common.country.updated')
  @ApplySchema({ schema: CommonCountryFieldSchema, operation: 'update' })
  async main(
    payload: CommonUpdateCountriesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonCountry[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
