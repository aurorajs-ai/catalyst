/**
 * @aurora-catalyst-generated
 * @source blueprint/hub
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
    icon: 'lucideBox',
    permission: 'hub.access',
    items: [
      {
        title: 'Launchpad',
        translation: 'navigation.HubLaunchpad',
        url: '/hub/launchpad',
        icon: 'lucideGamepadDirectional',
        permission: 'hub.launchpad.access',
      },
      {
        title: 'Apps',
        translation: 'navigation.Apps',
        url: '/hub/app',
        icon: 'lucideBlocks',
        permission: 'hub.app.get',
      },
    ],
  },
];
