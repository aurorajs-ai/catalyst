/**
 * @aurora-catalyst-generated
 * @source cliter/hub
 *
 * DIVERGENCE NOTE (design D6 / HR-CODEGEN-001):
 * The `permission` fields on the group and children were added by hand (change
 * `add-permission-gated-navigation`). The aurora-catalyst-cli `*.navigation.ts` template
 * does NOT yet emit `permission` metadata from the schema. The next `catalyst generate --force`
 * will surface a conflict via `.origin` reconciliation rather than silently dropping this
 * gating. Tracked in the backlog: teach the navigation template to emit `permission` from
 * the YAML schema so regen auto-preserves this.
 */
import type { NavItem } from '../../layout/sidebar/types';

export const hubNavigation: NavItem[] = [
  {
    title: 'Hub',
    translation: 'navigation.Hub',
    url: '/hub',
    icon: 'lucideLayoutGrid',
    permission: 'hub.access',
    items: [
      {
        title: 'Dashboard',
        translation: 'navigation.HubDashboard',
        url: '/hub/dashboard',
        icon: 'lucideLayoutGrid',
        permission: 'hub.dashboard.access',
      },
      {
        title: 'Apps',
        translation: 'navigation.Apps',
        url: '/hub/app',
        icon: 'lucideLayoutGrid',
        permission: 'hub.app.get',
      },
    ],
  },
];
