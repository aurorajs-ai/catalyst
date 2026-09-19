// Consumed by `@bridges/iam/user/adapters/iam-credential-verifier.adapter.ts` to back the
// `ICredentialVerifier` port declared in `@aurora/modules`.
import { IamUser } from '@api/graphql.js';
import { IamDrizzleUserRepository } from '@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.js';
import { QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

@Injectable()
export class IamFindUserByUsernamePasswordService {
  constructor(private readonly repository: IamDrizzleUserRepository) {}

  // Finds an IamUser by filtering on the related IamAccount's `username` (Aurora Query DSL:
  // `where.account.username` narrows the PARENT via EXISTS) and loading that account
  // (`relations.account: true`) so `.account.isActive` is readable on the result — the two
  // DSL blocks are separate by design (D3a: dar-forma-a-hijos ≠ filtrar-padres).
  // Verifies the bcrypt password. Returns the row when the account is active AND the password
  // matches; returns null otherwise. Critically, all failure modes (user not found, password
  // mismatch, account inactive) collapse to a single `null` return to prevent username
  // enumeration attacks (RFC 6819 §5.3.4).
  async main(username: string, password: string): Promise<IamUser | null> {
    // `DrizzleCatalystRepository#find` takes the DSL-native `QueryStatement`
    // shape directly (no cast needed): `relations.account: true` eager-loads
    // the account so `.account.isActive` is readable below.
    const queryStatement: QueryStatement = {
      where: { account: { username: { eq: username } } },
      relations: { account: true },
    };
    const user = await this.repository.find({ queryStatement });

    if (!user) return null;
    if (!user.account?.isActive) return null;
    if (!user.password || !bcrypt.compareSync(password, user.password)) return null;

    return user;
  }
}
