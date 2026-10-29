import { Auth } from '@aurora/decorators/index.js';
import { Injectable } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { ManualReportSearchNoClickHandler } from '../application/index.js';

/**
 * GraphQL transport of the no-click signal (`manualReportSearchNoClick`). It takes no principal:
 * the failed-search record is anonymous. Any authenticated account may call it.
 */
@Injectable()
@Resolver()
@Auth()
export class ManualReportSearchNoClickResolver {
  constructor(private readonly handler: ManualReportSearchNoClickHandler) {}

  @Mutation('manualReportSearchNoClick')
  manualReportSearchNoClick(@Args('lang') lang: string, @Args('query') query: string): boolean {
    this.handler.main({ lang, query });
    return true;
  }
}
