import type { NavItem } from '../../../../layout/sidebar/sidebar-data';

export const iamNavigation: NavItem[] = [
  {
    title: 'IAM',
    url: '/iam',
    icon: 'lucideShield',
    isActive: true,
    items: [
      { title: 'Users', url: '/iam/users' },
      { title: 'Roles', url: '/iam/roles' },
    ],
  },
];
