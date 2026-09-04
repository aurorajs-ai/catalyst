/**
 * @aurora-catalyst-generated
 * @source cliter/biller
 */
import type { NavItem } from '../../layout/sidebar/types';

export const billerNavigation: NavItem[] = [
  {
    title: 'Biller',
    translation: 'navigation.Biller',
    url: '/biller',
    icon: 'lucideUsers',
    permission: 'biller.access',
    items: [
      {
        title: 'Customers',
        translation: 'navigation.Customers',
        url: '/biller/customer',
        icon: 'lucideUsers',
        permission: 'biller.customer.access',
      },
      {
        title: 'Tariffs',
        translation: 'navigation.Tariffs',
        url: '/biller/tariff',
        icon: 'lucideBadgeEuro',
        permission: 'biller.tariff.access',
      },
      {
        title: 'Devices',
        translation: 'navigation.Devices',
        url: '/biller/device',
        icon: 'lucideNfc',
        permission: 'biller.device.access',
      },
      {
        title: 'Transits',
        translation: 'navigation.Transits',
        url: '/biller/transit',
        icon: 'lucideRoute',
        permission: 'biller.transit.access',
      },
      {
        title: 'Services',
        translation: 'navigation.Services',
        url: '/biller/service',
        icon: 'lucideSquareParking',
        permission: 'biller.service.access',
      },
      {
        title: 'Promotions',
        translation: 'navigation.Promotions',
        url: '/biller/promotion',
        icon: 'lucidePercent',
        permission: 'biller.promotion.access',
      },
      {
        title: 'Charges',
        translation: 'navigation.Charges',
        url: '/biller/charge',
        icon: 'lucideReceipt',
        permission: 'biller.charge.access',
      },
    ],
  },
];
