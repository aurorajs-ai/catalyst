import type { NavItem, NavProject, NavUser } from './types';

export const sidebarData = {
  user: {
    name: 'Carlos',
    email: 'carlos@aurora.dev',
    avatar: '/assets/avatar.png',
  } satisfies NavUser,
  navMain: [
    {
      title: 'Dashboard',
      url: '/dashboard',
      icon: 'lucideLayoutDashboard',
      items: [
        { title: 'Overview', url: '/dashboard' },
        { title: 'Analytics', url: '/dashboard/analytics' },
      ],
    },
    {
      title: 'Settings',
      url: '/settings',
      icon: 'lucideSettings2',
      items: [
        { title: 'General', url: '/settings' },
        {
          title: 'Team',
          url: '/settings/team',
          items: [
            {
              title: 'Members',
              url: '/settings/team/members',
              items: [
                { title: 'Active', url: '/settings/team/members/active' },
                { title: 'Inactive', url: '/settings/team/members/inactive' },
              ],
            },
            { title: 'Invitations', url: '/settings/team/invitations' },
          ],
        },
        { title: 'Billing', url: '/settings/billing' },
      ],
    },
    {
      title: 'IAM',
      url: '/iam',
      icon: 'lucideShield',
      items: [
        { title: 'Tags', url: '/iam/tag', icon: 'lucideTag' },
        { title: 'Users', url: '/iam/users' },
      ],
    },
  ] satisfies NavItem[],
  navSecondary: [
    { title: 'Support', url: '/support', icon: 'lucideLifeBuoy' },
    { title: 'Feedback', url: '/feedback', icon: 'lucideSend' },
  ] satisfies NavItem[],
  projects: [
    { name: 'Design Engineering', url: '/projects/design', icon: 'lucideFrame' },
    { name: 'Sales & Marketing', url: '/projects/sales', icon: 'lucideChartPie' },
  ] satisfies NavProject[],
};
