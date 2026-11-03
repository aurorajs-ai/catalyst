import type { IamMetaListCatalog } from '@app/iam/shared/index.js';

const TOUR_ID_MAX_LENGTH = 120;
const TOUR_ID_PATTERN = /^[a-z0-9-]+(\.[a-z0-9-]+){1,3}$/;

/**
 * Catalog of the lists inside the `meta` of the owner's own user that the owner may add items to
 * and remove items from (`iamAddMeMetaItems`, `iamRemoveMeMetaItems`, BR-IAM-ACCOUNT-009). Each
 * entry declares the validator of its items and, for object items, the dot path that identifies
 * them; without a path items compare by value.
 *
 * Belongs here: a list of the user's own preferences or UI state that nothing but the owner's
 * screens reads.
 * Does NOT belong here: a key that other rules read or that carries authority (`managedBy`-style
 * markers), and any key only an administrator may write.
 */
export const IAM_ACCOUNT_OWNER_META_LISTS: IamMetaListCatalog = {
  // Identifiers of the guided tours the owner has seen.
  tours: {
    validate: (item) =>
      typeof item === 'string' && item.length <= TOUR_ID_MAX_LENGTH && TOUR_ID_PATTERN.test(item),
  },
};
