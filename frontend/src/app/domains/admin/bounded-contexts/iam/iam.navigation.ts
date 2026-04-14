/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import type { NavItem } from '../../layout/sidebar/types';

export const iamNavigation: NavItem[] = [
  {
    title: 'IAM',
    translation: 'navigation.IAM',
    url: '/iam',
    icon: 'lucideShield',
    items: [
      { title: 'Tags', translation: 'navigation.Tags', url: '/iam/tag', icon: 'lucideTag' },
      { title: 'Users', translation: 'navigation.Users', url: '/iam/users' },
      { title: 'Permissions', translation: 'navigation.Permissions', url: '/iam/permission' },
    ],
  },
];
