import type { NavItem } from '../../layout/sidebar/types';

export const reportingNavigation: NavItem[] = [
  {
    title: 'Reporting',
    translation: 'navigation.Reporting',
    url: '/reporting',
    icon: 'lucideChartBar',
    permission: 'reporting.access',
  },
  {
    title: 'Report manager',
    translation: 'navigation.ReportManager',
    url: '/reporting-managements',
    icon: 'lucideFileChartPie',
    permission: 'reporting.reportManager.access',
    items: [
      {
        title: 'Accounts',
        translation: 'navigation.ReportCategories',
        url: '/reporting/report-category',
        icon: 'lucideFileChartColumn',
      },
      {
        title: 'Categories',
        translation: 'navigation.ReportCategories',
        url: '/reporting/report-category',
        icon: 'lucideTag',
        permission: 'reporting.reportCategory.access',
      },
    ],
  },
];
