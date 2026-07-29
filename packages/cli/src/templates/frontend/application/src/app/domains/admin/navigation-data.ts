import type { NavItem } from './layout/sidebar/types';

export const navigationData = () => ({
  // "Plataforma": módulos transversales de administración de la plataforma.
  navMain: [
  ] satisfies NavItem[],
  navSecondary: [
    {
      title: 'Support',
      translation: 'navigation.Support',
      url: '/support',
      icon: 'lucideLifeBuoy',
    },
    { title: 'Feedback', translation: 'navigation.Feedback', url: '/feedback', icon: 'lucideSend' },
  ] satisfies NavItem[],
  packages: [] satisfies NavItem[],
  // "Proyectos": el dashboard y los dominios de negocio (proyectos).
  projects: [
  ] satisfies NavItem[],
});
