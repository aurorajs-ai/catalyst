/**
 * @aurora-catalyst-generated
 * @source cliter/biller
 * #region AI customizations
 * The master-data screens (customer, tariff, device) hang from a `Master`
 * grouping node instead of the flat generated list, mirroring production-planning.
 * `Services` is deliberately NOT inside that node: it stays at the top level,
 * right after `Transits`. Do not fold it back into `Master` on a regen.
 * The node routes nowhere: `url` only feeds the sidebar's active-branch matching.
 * #endregion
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
        title: 'Charges',
        translation: 'navigation.Charges',
        url: '/biller/charge',
        icon: 'lucideReceipt',
        permission: 'biller.charge.access',
      },
      {
        title: 'BillingRuns',
        translation: 'navigation.BillingRuns',
        url: '/biller/billing-run',
        icon: 'lucidePlayCircle',
        permission: 'biller.billingRun.access',
      },
      {
        title: 'BillingRunStages',
        translation: 'navigation.BillingRunStages',
        url: '/biller/billing-run-stage',
        icon: 'lucideListChecks',
        permission: 'biller.billingRunStage.access',
      },
      {
        title: 'BillingRunErrors',
        translation: 'navigation.BillingRunErrors',
        url: '/biller/billing-run-error',
        icon: 'lucideCircleAlert',
        permission: 'biller.billingRunError.access',
      },
      {
        title: 'BillingPeriods',
        translation: 'navigation.BillingPeriods',
        url: '/biller/billing-period',
        icon: 'lucideCalendarCheck',
        permission: 'biller.billingPeriod.access',
      },
      {
        title: 'Invoices',
        translation: 'navigation.Invoices',
        url: '/biller/invoice',
        icon: 'lucideFileText',
        permission: 'biller.invoice.access',
      },
      {
        title: 'InvoiceLines',
        translation: 'navigation.InvoiceLines',
        url: '/biller/invoice-line',
        icon: 'lucideList',
        permission: 'biller.invoiceLine.access',
      },
      {
        title: 'Remittances',
        translation: 'navigation.Remittances',
        url: '/biller/remittance',
        icon: 'lucideBanknote',
        permission: 'biller.remittance.access',
      },
      {
        title: 'Master',
        translation: 'navigation.Master',
        url: '/biller/master',
        icon: 'lucideSettings',
        permission: 'biller.master.access',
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
        ],
      },
    ],
  },
];
