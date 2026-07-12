import type { NavItem } from '../../layout/sidebar/types';

export const queueManagerNavigation: NavItem[] = [
  {
    title: 'QueueManager',
    translation: 'navigation.QueueManager',
    url: '/queue-manager',
    icon: 'lucideListTodo',
    permission: 'queue-manager.access',
  },
];
