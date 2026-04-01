export interface NavItem {
  title: string;
  url: string;
  icon: string;
  isActive?: boolean;
  items?: { title: string; url: string }[];
}

export interface NavProject {
  name: string;
  url: string;
  icon: string;
}

export interface NavUser {
  name: string;
  email: string;
  avatar: string;
}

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
      isActive: true,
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
        { title: 'Team', url: '/settings/team' },
        { title: 'Billing', url: '/settings/billing' },
      ],
    },
    {
      title: 'IAM',
      url: '/iam',
      icon: 'lucideShield',
      items: [
        { title: 'Tags', url: '/iam/tag' },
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
