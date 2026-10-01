import { Injectable } from '@nestjs/common';
import type { AccessTokenState, IAccessTokenStateReader } from '../../../domain/ports/index.js';

/**
 * Framework-default implementation of `IAccessTokenStateReader` for scaffolds that have no
 * `o-auth` bounded context (no `o_auth_access_token` table to read).
 *
 * Provided directly inside the published scaffold's `AuthenticationModule` (inserted by the
 * packager step in `scripts/packager/backend/application.mjs`), like `AnonymousAccountLoaderAdapter`.
 * The catalyst SOURCE `authentication.module.ts` does NOT register it: the module-scoped binding
 * would shadow the @Global() `BridgesModule` export in a full install.
 *
 * Fails closed: every token id is unknown, so the liveness check rejects any bearer token. A
 * scaffold that needs working bearer tokens must bind a real reader.
 */
@Injectable()
export class NullAccessTokenStateReaderAdapter implements IAccessTokenStateReader {
  findById(_id: string): Promise<AccessTokenState | null> {
    return Promise.resolve(null);
  }
}
