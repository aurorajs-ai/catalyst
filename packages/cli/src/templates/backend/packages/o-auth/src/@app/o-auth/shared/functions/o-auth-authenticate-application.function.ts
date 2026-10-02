import {
  type OAuthApplication,
  OAuthApplicationTokenEndpointAuthMethodEnum,
} from '@api/graphql.js';
import type { QueryStatement } from '@aurorajs.dev/core-back';
import * as bcrypt from 'bcrypt';
import { InvalidClientError } from '../../flows/domain/errors/index.js';
import type { OAuthClientIdentification } from '../../flows/domain/index.js';

/**
 * Minimal port over the Cliter-generated `OAuthFindApplicationService`. The service's
 * `main(queryStatement?, constraint?, handlerMeta?)` is structurally assignable to this.
 */
export interface OAuthFindApplicationPort {
  main(queryStatement?: QueryStatement): Promise<OAuthApplication>;
}

/**
 * A fixed bcrypt hash compared whenever there is no stored hash to compare against: an unknown
 * code, a confidential application identified without Basic credentials, or a confidential
 * application whose stored secret is null. Every one of those failures then costs the same as a
 * real mismatch, so neither timing nor body tells them apart.
 *
 * Value: a fixed, valid cost-10 bcrypt hash; its preimage is irrelevant —
 * only its shape and cost factor matter for timing equalization.
 */
const DUMMY_BCRYPT_HASH = '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

/**
 * Phase 1 of OAuth client authentication (RFC 6749 §2.2/§2.3.1 + Aurora's Application model):
 * find the `OAuthApplication` by `code` (the public client_id) and authenticate it the way ITS
 * `tokenEndpointAuthMethod` declares, before any bcrypt work. The declared method is the only
 * authority; nothing is inferred from what the request happens to carry.
 *
 *   - `NONE` (public client): the request must identify the client by `client_id` alone. Basic
 *     credentials are `invalid_client`. No secret comparison runs.
 *   - `CLIENT_SECRET_BASIC` (confidential client): the request must carry Basic credentials that
 *     match the stored bcrypt hash. A body-only identification, a wrong secret and a null stored
 *     secret all fail through a bcrypt comparison (the dummy hash when there is nothing to
 *     compare), so they are indistinguishable from an unknown code.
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
  args: OAuthClientIdentification,
): Promise<OAuthApplication> => {
  const application = await tryFindApplicationByCode(findApplication, args.clientId);

  if (!application) {
    await bcrypt.compare(args.clientSecret ?? '', DUMMY_BCRYPT_HASH);
    throw new InvalidClientError();
  }

  if (application.tokenEndpointAuthMethod === OAuthApplicationTokenEndpointAuthMethodEnum.NONE) {
    if (args.clientAuthMethod !== 'none') throw new InvalidClientError();
    return application;
  }

  if (args.clientAuthMethod !== 'basic') {
    await bcrypt.compare(args.clientSecret ?? '', DUMMY_BCRYPT_HASH);
    throw new InvalidClientError();
  }

  const secretMatches = await bcrypt.compare(
    args.clientSecret ?? '',
    application.secret ?? DUMMY_BCRYPT_HASH,
  );
  // The dummy hash is public: its result is never trusted, it only equalizes timing.
  if (!application.secret || !secretMatches) {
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
