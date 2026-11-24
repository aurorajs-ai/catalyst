/**
 * @aurora-catalyst-generated
 * @source blueprint/lacrem
 */
import type { NavItem } from '../../layout/sidebar/types';

export const lacremNavigation: NavItem[] = [
  {
    title: 'Lacrem',
    translation: 'navigation.Lacrem',
    url: '/lacrem',
    icon: 'lucidePackage',
    permission: 'lacrem.access',
    items: [
      {
        title: 'Shipments',
        translation: 'navigation.Shipments',
        url: '/lacrem/shipment',
        icon: 'lucideAlarmCheck',
        permission: 'lacrem.shipment.access',
      },
    ],
  },
];
