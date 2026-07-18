/**
 * @aurora-catalyst-generated
 * @source cliter/common
 */
import type { NavItem } from '../../layout/sidebar/types';

export const commonNavigation: NavItem[] = [
  {
    title: 'Common',
    translation: 'navigation.Common',
    url: '/common',
    icon: 'lucideFlag',
    permission: 'common.access',
    items: [
      {
        title: 'Langs',
        translation: 'navigation.Langs',
        url: '/common/lang',
        icon: 'lucideLanguages',
        permission: 'common.lang.access',
      },
      {
        title: 'Countries',
        translation: 'navigation.Countries',
        url: '/common/country',
        icon: 'lucideFlag',
        permission: 'common.country.access',
      },
    ],
  },
];
