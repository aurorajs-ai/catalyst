/**
 * GraphQL documents for the dashboard layout personal endpoints.
 * Hand-written — these are the `additionalApis` declared in
 * `blueprint/dashboard/layout.module.yaml` (my-layout query + save-my-layout mutation).
 *
 * Operation names mirror the backend resolver names EXACTLY (additionalApis convention
 * appends the aggregate suffix, cf. hubMyPreferencesApp):
 *   - `dashboardMyLayoutLayout` → query, returns `DashboardLayout`
 *   - `dashboardSaveMyLayoutLayout` → mutation, returns `Boolean!`
 *
 * The save mutation returns a Boolean (not the layout): after a successful save the caller
 * MUST re-fetch `dashboardMyLayoutLayout` to rehydrate state.
 *
 * MANUALLY MAINTAINED — re-check against backend `dashboard-layout.graphql` after any regen.
 */
import gql from 'graphql-tag';

/** Fetches the current account's layout + all its placed items. */
export const myLayoutQuery = gql`
  query DashboardMyLayout {
    object: dashboardMyLayoutLayout {
      id
      accountId
      roleId
      name
      items {
        id
        layoutId
        widgetId
        x
        y
        cols
        rows
        sort
        config
      }
    }
  }
`;

/**
 * Upserts the layout and replaces its items for the current account.
 * Returns `Boolean!` — no object subselection. Re-fetch `myLayoutQuery` to rehydrate.
 */
export const saveMyLayoutMutation = gql`
  mutation DashboardSaveMyLayout($payload: DashboardSaveMyLayoutInput!) {
    saved: dashboardSaveMyLayoutLayout(payload: $payload)
  }
`;
