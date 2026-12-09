/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal
 */
import type { NavItem } from '../../layout/sidebar/types';

export const fiscalNavigation: NavItem[] = [
  {
    title: 'Fiscal',
    translation: 'navigation.Fiscal',
    url: '/fiscal',
    icon: 'lucideLayers',
    permission: 'fiscal.access',
    items: [
      {
        title: 'TaxGroups',
        translation: 'navigation.TaxGroups',
        url: '/fiscal/tax-group',
        icon: 'lucideLayers',
        permission: 'fiscal.taxGroup.access',
      },
      {
        title: 'Positions',
        translation: 'navigation.Positions',
        url: '/fiscal/position',
        icon: 'lucideGlobe',
        permission: 'fiscal.position.access',
      },
      {
        title: 'Taxes',
        translation: 'navigation.Taxes',
        url: '/fiscal/tax',
        icon: 'lucidePercent',
        permission: 'fiscal.tax.access',
      },
    ],
  },
];
