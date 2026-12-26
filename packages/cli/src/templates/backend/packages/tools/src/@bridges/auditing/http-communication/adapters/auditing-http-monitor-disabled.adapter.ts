import {
  assertHttpMonitorDeclaration,
  type HttpMonitor,
  type HttpMonitorDeclaration,
} from '@aurora/modules/http-monitor/index.js';
import { HttpService } from '@nestjs/axios';
import axios from 'axios';

/**
 * Bound when `AUDITING_HTTP_COMMUNICATION_ENABLED=false`: plain clients that make the real call and
 * record nothing. Declarations are still validated, so a typo does not wait for the switch to be
 * turned on.
 */
export class AuditingHttpMonitorDisabledAdapter implements HttpMonitor {
  createHttpService(declaration: HttpMonitorDeclaration): HttpService {
    assertHttpMonitorDeclaration(declaration);
    return new HttpService(axios.create());
  }

  createFetch(declaration: HttpMonitorDeclaration): typeof fetch {
    assertHttpMonitorDeclaration(declaration);
    return (input, init) => globalThis.fetch(input, init);
  }

  withBusinessKey<T>(_key: string, fn: () => T): T {
    return fn();
  }
}
