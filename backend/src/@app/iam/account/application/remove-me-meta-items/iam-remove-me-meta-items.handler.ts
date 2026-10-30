import { IamAccount, IamMeMetaItemsInput, IamUser } from '@api/graphql.js';
import { IAM_ACCOUNT_OWNER_META_LISTS } from '@app/iam/account/domain/index.js';
import { iamRemoveListItems, iamResolveMetaListRequest } from '@app/iam/shared/index.js';
import { IamFindUserByIdService, IamUpdateUserByIdService } from '@app/iam/user/index.js';
import {
  ACCOUNT_CACHE_INVALIDATOR,
  type IAccountCacheInvalidator,
} from '@aurora/modules/authentication/domain/ports/index.js';
import { HandlerMeta, Obj } from '@aurorajs.dev/core-back';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class IamRemoveMeMetaItemsHandler {
  constructor(
    private readonly findUserByIdService: IamFindUserByIdService,
    private readonly updateUserByIdService: IamUpdateUserByIdService,
    // Cross-BC port (authentication is the supplier). Provided app-wide by the @Global()
    // BridgesModule — no module import needed here.
    @Inject(ACCOUNT_CACHE_INVALIDATOR)
    private readonly accountCacheInvalidator: IAccountCacheInvalidator,
  ) {}

  /**
   * Removes items from a catalogued list of the `meta` of the authenticated account's user. The
   * user is selected only by the principal's own `user.id`; the payload declares nothing but the
   * key and the items, and every other `meta` key is carried over untouched. Removing an identity
   * that is not in the list changes nothing, and a user without that list is never given one.
   * Returns the resulting list under the key (`[]` when nothing is stored), so the client never
   * merges.
   *
   * @rule BR-IAM-ACCOUNT-009 — acts only on the token's account; an id or a `meta` in the payload
   * is ignored, and only keys of the owner-writable catalog can be written.
   * @rule BR-IAM-ACCOUNT-019 — catalogued keys and validated items only; the server merges and
   * returns the resulting list.
   */
  async main(
    payload: IamMeMetaItemsInput,
    currentAccount: IamAccount,
    handlerMeta?: HandlerMeta,
  ): Promise<unknown[]> {
    // Before any read or write, so a refused request leaves nothing behind.
    const { entry, items } = iamResolveMetaListRequest(
      IAM_ACCOUNT_OWNER_META_LISTS,
      payload?.key,
      payload?.items,
    );
    const key = payload.key;

    const userId = currentAccount.user?.id;
    const user = userId
      ? await this.findUserByIdService.main(userId, undefined, handlerMeta)
      : null;

    if (!user) {
      throw new NotFoundException(`IamUser of account ${currentAccount.id}, not found`);
    }

    const meta = (user.meta ?? {}) as Record<string, unknown>;
    const stored = meta[key];
    if (!Array.isArray(stored)) return [];

    const resulting = iamRemoveListItems(stored, items, entry.identityPath);
    const merged = { ...meta, [key]: resulting };

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff. `meta` is one
    // jsonb column; a partial diff would overwrite it with the fragment.
    const delta = Obj.diffAtomic<Partial<IamUser>>({ meta: merged }, user);
    if (Object.keys(delta).length === 0) return resulting;

    await this.updateUserByIdService.main({ ...delta, id: user.id }, undefined, handlerMeta);

    // The cached principal carries `user.meta`: without this the owner would read the old lists
    // from `iamMeAccount` until the cache entry expires.
    await this.accountCacheInvalidator.invalidate(currentAccount.id);

    return resulting;
  }
}
