import { Logger } from '@nestjs/common';
import { ManualReportSearchNoClickHandler } from './manual-report-search-no-click.handler.js';

describe('ManualReportSearchNoClickHandler', () => {
  const handler = new ManualReportSearchNoClickHandler();

  it('logs one structured no-click line with the query, language and time and nothing else', () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);

    handler.main({ lang: 'es', query: ' bloquear cuenta ' });

    expect(log).toHaveBeenCalledTimes(1);
    const line = JSON.parse(log.mock.calls[0]?.[0] as string) as Record<string, unknown>;
    expect(Object.keys(line).sort()).toEqual(['at', 'event', 'lang', 'query', 'reason']);
    expect(line).toMatchObject({
      event: 'manual.search.failed',
      reason: 'no-click',
      query: 'bloquear cuenta',
      lang: 'es',
    });
  });

  it('logs nothing for a blank query', () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);

    handler.main({ lang: 'es', query: '  ' });

    expect(log).not.toHaveBeenCalled();
  });
});
