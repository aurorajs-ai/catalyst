/**
 * @aurora-catalyst-generated
 * @source cliter/iam
 */
import type { NavItem } from '../../layout/sidebar/types';

export const iamNavigation: NavItem[] = [
  {
    title: 'IAM',
    translation: 'navigation.IAM',
    url: '/iam',
    icon: 'lucideShieldUser',
    permission: 'iam.access',
    items: [
      {
        title: 'Accounts',
        translation: 'navigation.Accounts',
        url: '/iam/account',
        icon: 'lucideUserCog2',
        permission: 'iam.account.access',
      },
      {
        title: 'Roles',
        translation: 'navigation.Roles',
        url: '/iam/role',
        icon: 'lucideUsers',
        permission: 'iam.role.access',
      },
      {
        title: 'BoundedContexts',
        translation: 'navigation.BoundedContexts',
        url: '/iam/bounded-context',
        icon: 'lucidePuzzle',
        permission: 'iam.boundedContext.access',
      },
      {
        title: 'Tenants',
        translation: 'navigation.Tenants',
        url: '/iam/tenant',
        icon: 'lucideGitFork',
        permission: 'iam.tenant.access',
      },
      {
        title: 'Permissions',
        translation: 'navigation.Permissions',
        url: '/iam/permission',
        icon: 'lucideShield',
        permission: 'iam.permission.access',
      },
      {
        title: 'Tags',
        translation: 'navigation.Tags',
        url: '/iam/tag',
        icon: 'lucideTag',
        permission: 'iam.tag.access',
      },
      {
        title: 'Users',
        translation: 'navigation.Users',
        url: '/iam/user',
        permission: 'iam.user.access',
      },
    ],
  },
];
