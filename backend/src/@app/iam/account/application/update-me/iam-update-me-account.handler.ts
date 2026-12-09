/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount, IamUpdateMeAccountInput, IamUpdateMeUserInput } from '@api/graphql.js';
import { IamFindAccountByIdService } from '@app/iam/account/application/find/iam-find-account-by-id.service.js';
import { IamGetAccountsService } from '@app/iam/account/application/get/iam-get-accounts.service.js';
import { IamUpdateAccountByIdPayload } from '@app/iam/account/application/iam-account.payload-types.js';
import { IamUpdateAccountByIdService } from '@app/iam/account/application/update/iam-update-account-by-id.service.js';
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { iamAssertValidAvatarDataUri } from '@app/iam/shared/index.js';
import {
  IamFindUserByUsernamePasswordService,
  IamUpdateUserByIdHandler,
} from '@app/iam/user/index.js';
import {
  ApplySchema,
  EmitEvent,
  HandlerMeta,
  Obj,
  QueryStatement,
  type WhereClause,
} from '@aurorajs.dev/core-back';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

/** The only keys the owner may write; anything else in the payload is dropped, never forwarded. */
const ACCOUNT_KEYS = ['email', 'username'] as const;
const USER_KEYS = ['name', 'surname', 'mobile', 'langId', 'avatar'] as const;

/** Copies the listed keys that are present (`null` included, `undefined` excluded). */
function pick<T extends object, K extends keyof T>(
  source: T | null | undefined,
  keys: readonly K[],
) {
  const picked: Partial<Pick<T, K>> = {};
  for (const key of keys) {
    if (source?.[key] !== undefined) picked[key] = source[key];
  }
  return picked;
}

@Injectable()
export class IamUpdateMeAccountHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly findByIdService: IamFindAccountByIdService,
    private readonly getAccountsService: IamGetAccountsService,
    private readonly updateByIdService: IamUpdateAccountByIdService,
    private readonly updateUserByIdHandler: IamUpdateUserByIdHandler,
    private readonly findUserByUsernamePasswordService: IamFindUserByUsernamePasswordService,
  ) {}

  /**
   * Updates the personal data of the authenticated account. The target is always the account of
   * the token (`currentAccount`), never an id from the payload, and the managedBy reservation is
   * deliberately not applied: the owner acting on their own data is not the administration API.
   *
   * @rule BR-IAM-ACCOUNT-012 — none of the derived columns can reach this write.
   * @rule BR-IAM-USER-003 — the current-password check of an email change is a login attempt: a
   * failure counts toward the lock, and a locked account is refused like a wrong password.
   */
  @EmitEvent('iam.account.updated')
  @ApplySchema({ schema: IamAccountFieldSchema, operation: 'update' })
  async main(
    payload: IamUpdateMeAccountInput,
    currentAccount: IamAccount,
    handlerMeta?: HandlerMeta,
  ): Promise<IamAccount> {
    // Picking (not omitting) is what keeps a REST body's extra keys out of persistence.
    const accountChanges = pick(payload, ACCOUNT_KEYS);
    const userChanges = pick<IamUpdateMeUserInput, (typeof USER_KEYS)[number]>(
      payload.user,
      USER_KEYS,
    );

    // Before any read or write, so a refused photo leaves nothing behind.
    if (typeof userChanges.avatar === 'string') {
      iamAssertValidAvatarDataUri(userChanges.avatar);
    }

    const existing = await this.findByIdService.main(
      currentAccount.id,
      { relations: { user: true } } satisfies QueryStatement,
      handlerMeta,
    );

    if (!existing) {
      throw new NotFoundException(`IamAccount with id: ${currentAccount.id}, not found`);
    }

    // Only an actual email change asks for the password; the username does not (not declared).
    // Key presence, not truthiness: clearing the email (null, '') is a change too, and it cuts
    // off account recovery by reset link.
    if ('email' in accountChanges && accountChanges.email !== existing.email) {
      const { currentPassword } = payload;

      // Before the verifier: an empty value would spend a login attempt for nothing.
      if (!currentPassword) {
        throw new BadRequestException({
          statusCode: 400,
          message: 'currentPassword is required to change the email',
          translation: 'iam.error.currentPasswordRequired',
        });
      }

      // The STORED username, never the requested one; null covers a wrong password and a locked
      // account alike, so both answer with the same body.
      const verified = await this.findUserByUsernamePasswordService.main(
        existing.username,
        currentPassword,
      );

      if (!verified) {
        throw new BadRequestException({
          statusCode: 400,
          message: 'The current password is wrong',
          translation: 'iam.error.wrongCurrentPassword',
        });
      }
    }

    // #region uniqueness validation (excluding self)
    const orClauses: WhereClause[] = [];
    if (accountChanges.username && accountChanges.username !== existing.username) {
      orClauses.push({ username: { eq: accountChanges.username } });
    }
    if (accountChanges.email && accountChanges.email !== existing.email) {
      orClauses.push({ email: { eq: accountChanges.email } });
    }

    if (orClauses.length > 0) {
      const collisions = await this.getAccountsService.main({ where: { or: orClauses } });

      if (accountChanges.email && collisions.some((c) => c.email === accountChanges.email)) {
        throw new ConflictException({
          statusCode: 409,
          message: `The email ${accountChanges.email} already exists`,
          translation: 'iam.error.uniqueEmail',
          params: { email: accountChanges.email },
        });
      }
      if (
        accountChanges.username &&
        collisions.some((c) => c.username === accountChanges.username)
      ) {
        throw new ConflictException({
          statusCode: 409,
          message: `The username ${accountChanges.username} already exists`,
          translation: 'iam.error.uniqueUsername',
          params: { username: accountChanges.username },
        });
      }
    }
    // #endregion

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    const accountDelta = Obj.diffAtomic(accountChanges, existing);
    if (Object.keys(accountDelta).length > 0) {
      const dataToUpdate: IamUpdateAccountByIdPayload = { ...accountDelta, id: existing.id };
      await this.updateByIdService.main(dataToUpdate, undefined, handlerMeta);
    }

    // Through the user handler so the schema is applied and the user delta is computed there.
    // No password is ever passed on, so no session is revoked.
    if (existing.user?.id && Object.keys(userChanges).length > 0) {
      await this.updateUserByIdHandler.main(
        { ...userChanges, id: existing.user.id },
        undefined,
        handlerMeta,
      );
    }

    return await this.findByIdService.main(
      existing.id,
      { relations: { user: true } } satisfies QueryStatement,
      handlerMeta,
    );
  }
}
