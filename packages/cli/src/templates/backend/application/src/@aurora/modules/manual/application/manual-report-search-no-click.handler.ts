import { Injectable } from '@nestjs/common';
import { logManualSearchFailure } from './manual-search-log.js';

export interface ManualReportSearchNoClickInput {
  lang: string;
  query: string;
}

/** Receives the frontend's signal that a search with results got no click (design D5). */
@Injectable()
export class ManualReportSearchNoClickHandler {
  main({ lang, query }: ManualReportSearchNoClickInput): void {
    const term = query.trim();
    if (term) logManualSearchFailure('no-click', lang, term);
  }
}
