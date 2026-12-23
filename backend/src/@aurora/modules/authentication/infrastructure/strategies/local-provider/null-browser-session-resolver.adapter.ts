import { Injectable } from '@nestjs/common';
import {
  BROWSER_SESSION_RESOLUTION_KIND,
  type BrowserSessionRequest,
  type BrowserSessionResolution,
  type IBrowserSessionResolver,
} from '../../../domain/ports/index.js';

/**
 * Framework-default implementation of `IBrowserSessionResolver` for scaffolds that have no
 * `o-auth` bounded context: there is no session store, so no cookie authenticates.
 */
@Injectable()
export class NullBrowserSessionResolverAdapter implements IBrowserSessionResolver {
  hasSessionCookie(_request: BrowserSessionRequest): boolean {
    return false;
  }

  resolve(_request: BrowserSessionRequest): Promise<BrowserSessionResolution> {
    return Promise.resolve({ kind: BROWSER_SESSION_RESOLUTION_KIND.NONE });
  }
}
