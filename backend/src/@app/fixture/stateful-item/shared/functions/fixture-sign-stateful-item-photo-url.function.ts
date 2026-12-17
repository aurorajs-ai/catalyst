import type { FixtureStatefulItem } from '@api/graphql.js';
import type { IStorageAccountSignedUrl } from '@bridges/storage-account/signed-url/index.js';

// A read signs once, right before the response leaves the server: the window only has to cover the
// round trip and the time the client takes to start the download.
export const FIXTURE_STATEFUL_ITEM_PHOTO_SIGNED_URL_EXPIRATION_MS = 10 * 60 * 1000;

/**
 * Replaces the persisted UNSIGNED `photo.url` with a short-lived signed one. A signing error
 * propagates (fail-closed): the caller never receives the item with the raw private reference.
 */
export function fixtureSignStatefulItemPhotoUrl<T extends Pick<FixtureStatefulItem, 'photo'>>(
  statefulItem: T,
  signedUrl: IStorageAccountSignedUrl,
): T {
  const photo = statefulItem.photo;

  if (typeof photo?.url !== 'string') {
    return statefulItem;
  }

  return {
    ...statefulItem,
    photo: {
      ...photo,
      url: signedUrl.signReadUrl(photo.url, FIXTURE_STATEFUL_ITEM_PHOTO_SIGNED_URL_EXPIRATION_MS),
    },
  };
}
