/**
 * @aurora-catalyst-generated
 * @source blueprint/common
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
      {
        title: 'AdministrativeAreasLevel1',
        translation: 'navigation.AdministrativeAreasLevel1',
        url: '/common/administrative-area-level-1',
        icon: 'lucideMapPin',
        permission: 'common.administrativeAreaLevel1.access',
      },
      {
        title: 'AdministrativeAreasLevel2',
        translation: 'navigation.AdministrativeAreasLevel2',
        url: '/common/administrative-area-level-2',
        icon: 'lucideMapPin',
        permission: 'common.administrativeAreaLevel2.access',
      },
      {
        title: 'AdministrativeAreasLevel3',
        translation: 'navigation.AdministrativeAreasLevel3',
        url: '/common/administrative-area-level-3',
        icon: 'lucideMapPin',
        permission: 'common.administrativeAreaLevel3.access',
      },
    ],
  },
];
