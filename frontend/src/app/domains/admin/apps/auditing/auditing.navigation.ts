/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing
 */
import type { NavItem } from '../../layout/sidebar/types';

export const auditingNavigation: NavItem[] = [
  {
    title: 'Auditing',
    translation: 'navigation.Auditing',
    url: '/auditing',
    icon: 'lucideHistory',
    permission: 'auditing.access',
    items: [
      {
        title: 'DataChanges',
        translation: 'navigation.DataChanges',
        url: '/auditing/data-change',
        icon: 'lucideHistory',
        permission: 'auditing.dataChange.access',
      },
      {
        title: 'HttpCommunications',
        translation: 'navigation.HttpCommunications',
        url: '/auditing/http-communication',
        icon: 'lucideGlobe',
        permission: 'auditing.httpCommunication.access',
      },
    ],
  },
];
