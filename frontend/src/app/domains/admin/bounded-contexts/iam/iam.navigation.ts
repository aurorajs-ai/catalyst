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
      {
        title: 'Permissions',
        translation: 'navigation.Permissions',
        url: '/iam/permission',
        icon: 'lucideShield',
      },
    ],
  },
];
