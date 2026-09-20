import { type OAuthApplication } from '@api/graphql.js';
import type { QueryStatement } from '@aurorajs.dev/core-back';
import * as bcrypt from 'bcrypt';
import { InvalidClientError } from '../../flows/domain/errors/index.js';

/**
 * Minimal port over the Cliter-generated `OAuthFindApplicationService`. The service's
 * `main(queryStatement?, constraint?, handlerMeta?)` is structurally assignable to this.
 */
export interface OAuthFindApplicationPort {
  main(queryStatement?: QueryStatement): Promise<OAuthApplication>;
}

/**
 * A fixed bcrypt hash used on the application-not-found path to equalise timing.
 * The presented secret is compared against this constant so the not-found path
 * performs the same amount of work as a real bcrypt compare, preventing timing
 * attacks that would reveal whether a given application code exists.
 *
 * Value: a fixed, valid cost-10 bcrypt hash; its preimage is irrelevant —
 * only its shape and cost factor matter for timing equalization.
 */
const DUMMY_BCRYPT_HASH = '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

/**
 * Phase 1 of OAuth client authentication (RFC 6749 §2.2/§2.3.1 + Aurora's Application model):
 * find the `OAuthApplication` by `code` (the public client_id) and verify its `secret` against
 * the stored bcrypt hash using `bcrypt.compare`.
 *
 * Not-found and mismatch both raise `InvalidClientError`, indistinguishable to the caller
 * (no code enumeration). A dummy bcrypt comparison runs on the not-found path so the timing
 * does not betray whether the code existed.
 *
 * The application is returned with its `clients` association eager-loaded, so callers that
 * also need phase 2 (grant→client resolution, see `oAuthResolveApplicationClient`) reuse the
 * same query. Callers that only need authentication (e.g., token revocation, RFC 7009 §2.1)
 * ignore `clients`.
 *
 * @rule BR-OAUTH-APPLICATION (pending id assignment after promote)
 */
export const oAuthAuthenticateApplication = async (
  findApplication: OAuthFindApplicationPort,
  args: { clientId: string; clientSecret: string },
): Promise<OAuthApplication> => {
  const application = await tryFindApplicationByCode(findApplication, args.clientId);

  if (!application) {
    // Dummy compare: ensures timing is equivalent to a real bcrypt compare so the
    // not-found path does not reveal whether the application code exists.
    await bcrypt.compare(args.clientSecret, DUMMY_BCRYPT_HASH);
    throw new InvalidClientError();
  }

  const secretMatches = await bcrypt.compare(args.clientSecret, application.secret);
  if (!secretMatches) {
    throw new InvalidClientError();
  }

  return application;
};

const tryFindApplicationByCode = async (
  findApplication: OAuthFindApplicationPort,
  code: string,
): Promise<OAuthApplication | null> => {
  try {
    // Aurora Query DSL: filter by scalar `code` and eager-load the `clients`
    // relation via the `relations` block (D3a — dar-forma-a-hijos).
    const application = await findApplication.main({
      where: { code: { eq: code } },
      relations: { clients: true },
    } satisfies QueryStatement);
    return application ?? null;
  } catch {
    return null;
  }
};
