/**
 * GraphQL documents for the HUB launchpad personal-preferences endpoints.
 * Hand-written (not generated) — these are the additionalApis declared in
 * cliter/hub/app.aurora.yaml (toggle-favorite, save-my-launchpad-layout, my-preferences).
 *
 * MANUALLY MAINTAINED — re-check after regen.
 */
import gql from 'graphql-tag';

/** Fetches the current account's preference rows (appId + isFavorite + x + y). */
export const myPreferencesQuery = gql`
  query HubMyPreferencesApp {
    objects: hubMyPreferencesApp {
      appId
      isFavorite
      x
      y
    }
  }
`;

/** Flips isFavorite for one app. Returns the resulting state. */
export const toggleFavoriteMutation = gql`
  mutation HubToggleFavoriteApp($payload: HubToggleFavoriteAppInput!) {
    hubToggleFavoriteApp(payload: $payload) {
      appId
      isFavorite
    }
  }
`;

/**
 * Persists the full launchpad layout for the authenticated account.
 * Replaces the old hubReorderAppsApp mutation (which wrote sort indices).
 * Now writes per-app { appId, isFavorite, x, y } in a single call.
 */
export const saveMyLaunchpadLayoutMutation = gql`
  mutation HubSaveMyLaunchpadLayoutApp($payload: HubSaveMyLaunchpadLayoutInput!) {
    hubSaveMyLaunchpadLayoutApp(payload: $payload)
  }
`;
