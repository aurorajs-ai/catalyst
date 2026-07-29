/**
 * GraphQL documents for the HUB launchpad personal-preferences endpoints.
 * Hand-written (not generated) — these are the three additionalApis declared in
 * cliter/hub/app.aurora.yaml (toggle-favorite, reorder-apps, my-preferences).
 *
 * MANUALLY MAINTAINED — re-check after regen.
 */
import gql from 'graphql-tag';

/** Fetches the current account's preference rows (appId + isFavorite + sort). */
export const myPreferencesQuery = gql`
  query HubMyPreferencesApp {
    objects: hubMyPreferencesApp {
      appId
      isFavorite
      sort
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

/** Persists the user's personal app order for one group (favorites or others). */
export const reorderAppsMutation = gql`
  mutation HubReorderAppsApp($payload: HubReorderAppsInput!) {
    hubReorderAppsApp(payload: $payload)
  }
`;
