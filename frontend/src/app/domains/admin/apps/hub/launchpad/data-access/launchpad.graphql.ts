/**
 * GraphQL documents for the HUB launchpad personal-preferences endpoints.
 * Hand-written (not generated) — these are the additionalApis declared in
 * blueprint/hub/app.module.yaml (toggle-favorite, save-my-launchpad-layout, my-preferences).
 *
 * MANUALLY MAINTAINED — re-checked after the static-graphql-documents regen (2026-07):
 * the CLI's additionalApi codegen emits a generic `query`/`constraint` + `HubUpdateAppByIdInput`
 * shape for these 3 operations, which does NOT match the real backend SDL (dedicated
 * `HubToggleFavoriteAppInput`/`HubToggleFavoriteResult`, `HubSaveMyLaunchpadLayoutInput` →
 * `Boolean!`, argument-less `hubMyPreferencesApp` → `[HubAppPreference!]!`). The generated
 * duplicates were removed from `hub/app/data-access/app.graphql.ts` in favor of these — keep this
 * file as the source of truth for these 3 operations until the CLI gains a way to declare a
 * bespoke additionalApi shape.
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
