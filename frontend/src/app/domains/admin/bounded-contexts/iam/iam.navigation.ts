import type { NavItem } from '../../layout/sidebar/types';

export const iamNavigation: NavItem[] = [
  {
    title: 'IAM',
    url: '/iam',
    icon: 'lucideShield',
    items: [
      { title: 'Tags', url: '/iam/tag', icon: 'lucideTag' },
      { title: 'Users', url: '/iam/users' },
    ],
  },
];
