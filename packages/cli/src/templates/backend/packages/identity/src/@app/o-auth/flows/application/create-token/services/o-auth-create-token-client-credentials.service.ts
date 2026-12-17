import {
  OAuthApplicationTokenEndpointAuthMethodEnum,
  OAuthClientGrantTypeEnum,
  OAuthCredentialGrantTypeEnum,
} from '@api/graphql.js';
import { OAuthCreateAccessTokenService } from '@app/o-auth/access-token/index.js';
import { OAuthFindApplicationService } from '@app/o-auth/application/index.js';
import { OAuthCreateCredentialService } from '@app/o-auth/credential/index.js';
import {
  oAuthAuthenticateApplication,
  oAuthSelectApplicationClient,
} from '@app/o-auth/shared/index.js';
// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/errors` is
// plain error classes and `domain/ports` is contracts-only; both are zero side-effects.
import { TokenIssuanceDisabledError } from '@aurora/modules/authentication/domain/errors/index.js';
import {
  ACCOUNT_LOADER,
  type IAccountLoader,
  type IJwtSigner,
  JWT_SIGNER,
} from '@aurora/modules/authentication/domain/ports/index.js';
import { Inject, Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  TokenIssuanceUnavailableError,
  UnauthorizedClientError,
} from '../../../domain/errors/index.js';
import type {
  OAuthCreateTokenClientCredentialsInput,
  OAuthCreateTokenResponse,
} from '../../../domain/flows.types.js';
import { oAuthSetGrantAccountIdentity } from '../../../domain/o-auth-set-grant-account-identity.js';

/**
 * Client Credentials Grant (RFC 6749 §4.4): the client IS the identity, so the token acts as the
 * client's SERVICE account. Access token only — no refresh token (§4.4.3) and no refresh row.
 *
 * `accountId` of the access row is the SERVICE id on purpose: the bearer guard rejects any row
 * whose `accountId` differs from the JWT `sub`.
 */
@Injectable()
export class OAuthCreateTokenClientCredentialsService {
  private readonly logger = new Logger(OAuthCreateTokenClientCredentialsService.name);

  constructor(
    @Inject(JWT_SIGNER)
    private readonly jwtSigner: IJwtSigner,
    @Inject(ACCOUNT_LOADER)
    private readonly accountLoader: IAccountLoader,
    private readonly findApplication: OAuthFindApplicationService,
    private readonly createAccessToken: OAuthCreateAccessTokenService,
    private readonly createCredential: OAuthCreateCredentialService,
  ) {}

  /**
   * SERVICE-account resolution invariant: the account is the single ACTIVE `IamAccount` of type
   * SERVICE bound to the resolved `CLIENT_CREDENTIALS` client. None (or deactivated before the
   * issuance load) is `unauthorized_client`; more than one is a server misconfiguration, so it
   * fails closed with a 500 and never picks one.
   *
   * @rule BR-OAUTH-ACCESSTOKEN-007
   * @rule BR-OAUTH-APPLICATION-002
   * @rule BR-IAM-ACCOUNT-007
   * @rule BR-OAUTH-ACCESSTOKEN-006
   */
  async main(input: OAuthCreateTokenClientCredentialsInput): Promise<OAuthCreateTokenResponse> {
    const application = await oAuthAuthenticateApplication(this.findApplication, input);

    // RFC 6749 §4.4: confidential clients only. Decided from the DECLARED method, not from what
    // the request carried (BR-OAUTH-APPLICATION-002): a NONE application passes authentication
    // with a body-only client_id, so without this it would get a service token with no secret.
    if (application.tokenEndpointAuthMethod === OAuthApplicationTokenEndpointAuthMethodEnum.NONE) {
      throw new UnauthorizedClientError();
    }

    const client = oAuthSelectApplicationClient(
      application.clients,
      input.clientId,
      OAuthClientGrantTypeEnum.CLIENT_CREDENTIALS,
    );

    // Resolved WITHOUT the refresh: the refresh may write `dPermissions`, and that write must run
    // with the account as actor, which only the resolution tells us.
    const lookup = await this.accountLoader.loadServiceAccountByClientId(client.id);

    if (lookup.kind === 'none') throw new UnauthorizedClientError();
    if (lookup.kind === 'ambiguous') {
      this.logger.error(
        `application "${application.code}" client ${client.id} has ${lookup.count} active SERVICE accounts: ambiguous configuration`,
      );
      throw new InternalServerErrorException();
    }
    if (!lookup.account.isActive) throw new UnauthorizedClientError();

    // Client authenticated and exactly one active SERVICE account resolved: it is the actor of
    // the dPermissions refresh the load below may write.
    oAuthSetGrantAccountIdentity(lookup.account.id);

    const account = await this.accountLoader.loadById(lookup.account.id, {
      refreshPermissions: true,
      refreshTenants: true,
    });
    // The row can be deleted or deactivated between the lookup and this load.
    if (!account || !account.isActive) throw new UnauthorizedClientError();

    // The row id is generated first because it is the JWT `jti`: the guard resolves the row from
    // it on every request.
    const accessTokenId = randomUUID();

    // Only the issuance-disabled refusal becomes the typed 503; any other signing failure (an
    // unreadable key, a JWT library defect) is logged and rethrown as the genuine 500 it is.
    let access;
    try {
      access = await this.jwtSigner.signAccess({
        sub: account.id,
        jti: accessTokenId,
        clientId: application.code,
      });
    } catch (error) {
      if (error instanceof TokenIssuanceDisabledError) {
        throw new TokenIssuanceUnavailableError();
      }

      this.logger.error(
        `signing a client credentials access token failed for application "${application.code}"`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }

    await this.createAccessToken.main({
      id: accessTokenId,
      clientId: client.id,
      accountId: account.id,
      isRevoked: false,
      expiresAt: access.expiresAt,
    });

    await this.createCredential.main({
      id: randomUUID(),
      grantType: OAuthCredentialGrantTypeEnum.CLIENT_CREDENTIALS,
      accountId: account.id,
      accessTokenId,
      refreshTokenId: null,
      ipAddress: truncate(input.ipAddress, 45),
      userAgent: truncate(input.userAgent, 255),
    });

    return {
      access_token: access.token,
      token_type: 'Bearer',
      expires_in: secondsUntil(access.expiresAt),
    };
  }
}

function truncate(value: string | null, max: number): string | null {
  if (value === null) return null;
  return value.length > max ? value.slice(0, max) : value;
}

function secondsUntil(date: Date): number {
  return Math.max(0, Math.floor((date.getTime() - Date.now()) / 1000));
}
