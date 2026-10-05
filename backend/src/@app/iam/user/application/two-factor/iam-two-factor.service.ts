import {
  IAM_TWO_FACTOR_CHALLENGE_TTL_SECONDS,
  IAM_TWO_FACTOR_DEFAULT_ISSUER,
  IAM_TWO_FACTOR_DEFAULT_LOCK_SECONDS,
  IAM_TWO_FACTOR_DEFAULT_MAX_ATTEMPTS,
  IAM_TWO_FACTOR_REQUIRED_KEY,
  iamBuildOtpauthUri,
  iamCreateTwoFactorChallenge,
  iamDecideTwoFactor,
  iamGenerateRecoveryCodes,
  iamGenerateTotpSecret,
  iamHashRecoveryCode,
  iamIsTwoFactorAvailable,
  iamTwoFactorError,
  type IamTwoFactorDecisionState,
  type IamTwoFactorLimits,
  type IamTwoFactorOperation,
  type IamTwoFactorOutcome,
  type IamTwoFactorProof,
} from '@app/iam/shared/index.js';
import {
  IamDrizzleUserRepository,
  type IamTwoFactorSnapshot,
  type IamTwoFactorSummary,
} from '@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.js';
import { Crypt } from '@aurorajs.dev/core-back';
import {
  TOOLS_KEY_VALUE_CONFIG,
  type IToolsKeyValueConfig,
} from '@bridges/tools/key-value/index.js';
import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

type IamTwoFactorRefusal = Exclude<IamTwoFactorOutcome, 'accepted'>;

/** Result of an operation that stores no new recovery codes. An accepted one names the account of the user: the sign-in needs it to create the session. */
export type IamTwoFactorOperationResult =
  { outcome: 'accepted'; accountId: string } | { outcome: IamTwoFactorRefusal };

/** Result of an operation that generates a new set: the codes are in clear, shown once, never stored. */
export type IamTwoFactorCodesResult =
  | { outcome: 'accepted'; accountId: string; recoveryCodes: string[] }
  | { outcome: IamTwoFactorRefusal };

/** Results of the operations on the session owner: there is no challenge to be invalid. */
type IamTwoFactorOwnerRefusal = Exclude<IamTwoFactorRefusal, 'invalid-challenge'>;

export type IamTwoFactorSessionResult =
  { outcome: 'accepted'; recoveryCodes: string[] } | { outcome: IamTwoFactorOwnerRefusal };

export type IamTwoFactorDisableResult =
  { outcome: 'accepted' } | { outcome: IamTwoFactorOwnerRefusal };

export interface IamTwoFactorEnrollment {
  otpauthUri: string;
  secret: string;
}

/**
 * Everything the second-factor operations of IAM share: the capability switch, the policy key,
 * the limits, the encryption of the TOTP secret and the serialized verification transaction.
 * The rules themselves live in `iamDecideTwoFactor`; the row lock lives in the repository. This
 * service only decodes the snapshot (decrypts the secret, parses the stored columns) and wires
 * the two together, so a handler or an adapter never touches `Crypt` or the transaction.
 *
 * The secret is encrypted here, explicitly, because the column is `readOnly` and so the
 * field-schema write pipeline (which would otherwise encrypt an `encrypted` property) is closed.
 *
 * @rule BR-IAM-USER-001 (derogated: successor declared in the change add-iam-two-factor-totp)
 */
@Injectable()
export class IamTwoFactorService {
  readonly limits: IamTwoFactorLimits;
  readonly issuer: string;

  constructor(
    private readonly repository: IamDrizzleUserRepository,
    private readonly configService: ConfigService,
    @Inject(TOOLS_KEY_VALUE_CONFIG)
    private readonly keyValueConfig: IToolsKeyValueConfig,
  ) {
    this.limits = {
      maxAttempts: Number(
        configService.get<string | number>(
          'IAM_TWO_FACTOR_MAX_ATTEMPTS',
          IAM_TWO_FACTOR_DEFAULT_MAX_ATTEMPTS,
        ),
      ),
      lockSeconds: Number(
        configService.get<string | number>(
          'IAM_TWO_FACTOR_LOCK_SECONDS',
          IAM_TWO_FACTOR_DEFAULT_LOCK_SECONDS,
        ),
      ),
    };
    this.issuer = configService.get<string>('IAM_TWO_FACTOR_ISSUER', IAM_TWO_FACTOR_DEFAULT_ISSUER);
  }

  isAvailable(): boolean {
    return iamIsTwoFactorAvailable(this.configService);
  }

  /** The raw value of the forced-policy key; callers combine it with `isAvailable()`. Absent or null is false. */
  async isPolicyRequired(): Promise<boolean> {
    return (await this.keyValueConfig.getKeyValue(IAM_TWO_FACTOR_REQUIRED_KEY)) === true;
  }

  findSummaryByAccountId(accountId: string): Promise<IamTwoFactorSummary | null> {
    return this.repository.findTwoFactorSummaryByAccountId(accountId);
  }

  /**
   * The user a self-service operation acts on, found from the token account only: refused while
   * the capability is off, and for an account without user (SERVICE). Every profile operation
   * except the status query and the administrator reset starts here.
   */
  async requireOwner(accountId: string): Promise<IamTwoFactorSummary> {
    if (!this.isAvailable()) throw iamTwoFactorError('twoFactorUnavailable');

    const summary = await this.findSummaryByAccountId(accountId);
    if (!summary) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'The account has no user (SERVICE accounts cannot use two-factor authentication)',
      });
    }

    return summary;
  }

  /** Issues the sign-in challenge of a user, replacing any previous one. Returns the clear token for the client. */
  async issueChallenge(userId: string): Promise<string> {
    const { challenge, digest } = iamCreateTwoFactorChallenge(userId);
    await this.repository.storeTwoFactorChallenge(
      userId,
      digest,
      IAM_TWO_FACTOR_CHALLENGE_TTL_SECONDS,
    );

    return challenge;
  }

  /** Profile enrollment. `null` means 2FA is already active (nothing was written). */
  async enroll(user: { userId: string; username: string }): Promise<IamTwoFactorEnrollment | null> {
    const { secret, ciphertext } = this.newSecret();
    const stored = await this.repository.storePendingTwoFactorSecret(user.userId, ciphertext);
    if (!stored) return null;

    return { secret, otpauthUri: this.uriFor(secret, user.username) };
  }

  /** Enrollment inside the sign-in: the challenge is checked in the same transaction that stores the secret. */
  async startEnrollmentWithChallenge(
    userId: string,
    verifier: string,
  ): Promise<({ status: 'started' } & IamTwoFactorEnrollment) | { status: 'invalid-challenge' }> {
    const { secret, ciphertext } = this.newSecret();

    const result = await this.repository.withLockedTwoFactorState(userId, (snapshot) => ({
      ...iamDecideTwoFactor(
        this.toDecisionState(snapshot),
        { kind: 'start-enrollment', verifier, pendingSecretCiphertext: ciphertext },
        this.limits,
      ),
      username: snapshot.accountUsername ?? '',
    }));

    if (result?.outcome !== 'accepted') return { status: 'invalid-challenge' };

    return { status: 'started', secret, otpauthUri: this.uriFor(secret, result.username) };
  }

  signIn(
    userId: string,
    verifier: string,
    proof: IamTwoFactorProof,
  ): Promise<IamTwoFactorOperationResult> {
    return this.execute(userId, { kind: 'sign-in', verifier, proof });
  }

  confirmEnrollment(
    userId: string,
    verifier: string,
    code: string,
  ): Promise<IamTwoFactorCodesResult> {
    return this.executeWithCodes(userId, (newRecoveryDigests) => ({
      kind: 'confirm-enrollment',
      verifier,
      code,
      newRecoveryDigests,
    }));
  }

  activate(userId: string, code: string): Promise<IamTwoFactorSessionResult> {
    return this.executeForOwner(userId, (newRecoveryDigests) => ({
      kind: 'activate',
      code,
      newRecoveryDigests,
    }));
  }

  async disable(userId: string, proof: IamTwoFactorProof): Promise<IamTwoFactorDisableResult> {
    const result = await this.execute(userId, { kind: 'disable', proof });
    if (result.outcome === 'invalid-challenge') throw this.userNotFound(userId);

    return result.outcome === 'accepted' ? { outcome: 'accepted' } : { outcome: result.outcome };
  }

  regenerate(userId: string, code: string): Promise<IamTwoFactorSessionResult> {
    return this.executeForOwner(userId, (newRecoveryDigests) => ({
      kind: 'regenerate',
      code,
      newRecoveryDigests,
    }));
  }

  /** Administrator reset: independent of the capability switch, so stored state can always be cleared. */
  reset(userId: string): Promise<void> {
    return this.repository.resetTwoFactor(userId);
  }

  /** A missing user (deleted since the token was issued) is, for the profile operations, a NotFound. */
  private userNotFound(userId: string): NotFoundException {
    return new NotFoundException(`IamUser with id: ${userId}, not found`);
  }

  private async executeForOwner(
    userId: string,
    buildOperation: (newRecoveryDigests: string[]) => IamTwoFactorOperation,
  ): Promise<IamTwoFactorSessionResult> {
    const result = await this.executeWithCodes(userId, buildOperation);
    if (result.outcome === 'invalid-challenge') throw this.userNotFound(userId);

    return result.outcome === 'accepted'
      ? { outcome: 'accepted', recoveryCodes: result.recoveryCodes }
      : { outcome: result.outcome };
  }

  /** The recovery codes are generated up front and handed back only when the decision accepted. */
  private async executeWithCodes(
    userId: string,
    buildOperation: (newRecoveryDigests: string[]) => IamTwoFactorOperation,
  ): Promise<IamTwoFactorCodesResult> {
    const recoveryCodes = iamGenerateRecoveryCodes();
    const result = await this.execute(
      userId,
      buildOperation(recoveryCodes.map(iamHashRecoveryCode)),
    );

    return result.outcome === 'accepted' ? { ...result, recoveryCodes } : result;
  }

  /** Runs one operation in the serialized transaction. A user that does not exist reads as an invalid challenge. */
  private async execute(
    userId: string,
    operation: IamTwoFactorOperation,
  ): Promise<IamTwoFactorOperationResult> {
    const decision = await this.repository.withLockedTwoFactorState(userId, (snapshot) => ({
      ...iamDecideTwoFactor(this.toDecisionState(snapshot), operation, this.limits),
      accountId: snapshot.user.accountId,
    }));

    if (!decision) return { outcome: 'invalid-challenge' };
    if (decision.outcome !== 'accepted') return { outcome: decision.outcome };

    return { outcome: 'accepted', accountId: decision.accountId };
  }

  private newSecret(): { secret: string; ciphertext: string } {
    const secret = iamGenerateTotpSecret();

    return { secret, ciphertext: Crypt.encryptWithAuroraPublicKey(secret) };
  }

  private uriFor(secret: string, accountName: string): string {
    return iamBuildOtpauthUri({ secret, issuer: this.issuer, accountName });
  }

  private toDecisionState(snapshot: IamTwoFactorSnapshot): IamTwoFactorDecisionState {
    const { user } = snapshot;
    const toMs = (value: string | null): number | null =>
      value === null ? null : new Date(value).getTime();

    return {
      nowMs: snapshot.nowMs,
      accountIsActive: snapshot.accountIsActive,
      isEnabled: user.isTwoFactorAuthenticationEnabled,
      secret: user.twoFactorAuthenticationSecret
        ? Crypt.decryptWithAuroraPrivateKey(user.twoFactorAuthenticationSecret)
        : null,
      lastUsedStep: user.twoFactorAuthenticationLastUsedStep,
      failedAttempts: user.twoFactorAuthenticationFailedAttempts,
      lockedUntilMs: toMs(user.twoFactorAuthenticationLockedUntil),
      recoveryDigests: user.twoFactorAuthenticationRecoveryCodes
        ? (JSON.parse(user.twoFactorAuthenticationRecoveryCodes) as string[])
        : [],
      challengeHash: user.twoFactorAuthenticationChallengeHash,
      challengeExpiresAtMs: toMs(user.twoFactorAuthenticationChallengeExpiresAt),
    };
  }
}
