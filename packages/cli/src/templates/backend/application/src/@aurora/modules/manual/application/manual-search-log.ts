import { Logger } from '@nestjs/common';

const logger = new Logger('ManualSearch');

/**
 * One structured line per failed search. Deliberately takes no principal: the record must stay
 * anonymous, and the logs of the deployment are the store (design D5).
 */
export function logManualSearchFailure(
  reason: 'no-result' | 'no-click',
  lang: string,
  query: string,
): void {
  logger.log(
    JSON.stringify({
      event: 'manual.search.failed',
      reason,
      query,
      lang,
      at: new Date().toISOString(),
    }),
  );
}
