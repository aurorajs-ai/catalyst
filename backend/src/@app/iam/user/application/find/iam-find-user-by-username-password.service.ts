// Consumed by `@bridges/iam/user/adapters/iam-credential-verifier.adapter.ts` to back the
// `ICredentialVerifier` port declared in `@aurora/modules`.
import { IamUser } from '@api/graphql.js';
import { IamDrizzleUserRepository } from '@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.js';
import { QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';

const DEFAULT_MAX_ATTEMPTS = 5;
const DEFAULT_LOCK_SECONDS = 900;

/**
 * bcrypt hash (cost 10, the cost `PasswordTypeHandler` stores) of a random string nobody knows.
 * Compared against whenever there is no stored hash to compare with, or the outcome is already
 * decided, so every path pays the same bcrypt cost and the response time reveals neither whether
 * the username exists nor whether the account is inactive or locked.
 */
export const DUMMY_HASH = '$2b$10$gihkXtUgBeTvHCZniEEyW.s5Elyh0gQTu3WZsdBsjSW77yvg23FR6';

@Injectable()
export class IamFindUserByUsernamePasswordService {
  private readonly maxAttempts: number;
  private readonly lockSeconds: number;

  constructor(
    private readonly repository: IamDrizzleUserRepository,
    configService: ConfigService,
  ) {
    this.maxAttempts = Number(
      configService.get<string | number>('OAUTH_LOGIN_MAX_ATTEMPTS', DEFAULT_MAX_ATTEMPTS),
    );
    this.lockSeconds = Number(
      configService.get<string | number>('OAUTH_LOGIN_LOCK_SECONDS', DEFAULT_LOCK_SECONDS),
    );
  }

  // Finds an IamUser by filtering on the related IamAccount's `username` (Aurora Query DSL:
  // `where.account.username` narrows the PARENT via EXISTS) and loading that account
  // (`relations.account: true`) so `.account.isActive` is readable on the result — the two
  // DSL blocks are separate by design (D3a: dar-forma-a-hijos ≠ filtrar-padres).
  // Verifies the bcrypt password. Returns the row when the account is active, not locked AND the
  // password matches; returns null otherwise. Critically, all failure modes (user not found,
  // password mismatch, account inactive, account locked) collapse to a single `null` return and
  // run exactly one asynchronous bcrypt comparison, to prevent username enumeration by response
  // or by timing (RFC 6819 §5.3.4). The attempt is reserved atomically in the database BEFORE the
  // comparison: the lock state read above is only a fast path, so N concurrent guesses cannot all
  // see an unlocked account. A refused reservation means locked; a correct password then still
  // yields null and the counter is left alone.
  async main(username: string, password: string): Promise<IamUser | null> {
    // `DrizzleCatalystRepository#find` takes the DSL-native `QueryStatement`
    // shape directly (no cast needed): `relations.account: true` eager-loads
    // the account so `.account.isActive` is readable below.
    const queryStatement: QueryStatement = {
      where: { account: { username: { eq: username } } },
      relations: { account: true },
    };
    const user = await this.repository.find({ queryStatement });

    const isActive = !!user?.account?.isActive;
    const isLocked = !!user?.lockedUntil && new Date(user.lockedUntil).getTime() > Date.now();
    const isCandidate =
      !!user &&
      isActive &&
      !isLocked &&
      (await this.repository.reserveLoginAttempt(user.id, this.maxAttempts, this.lockSeconds));

    // Always exactly one comparison, never the blocking `compareSync`: it would stall the event
    // loop for every concurrent request. Its result is meaningless unless the user is a candidate.
    const matches = await bcrypt.compare(
      password,
      isCandidate && user.password ? user.password : DUMMY_HASH,
    );

    if (!isCandidate || !user.password || !matches) return null;

    await this.repository.resetFailedLogins(user.id);

    return user;
  }
}
