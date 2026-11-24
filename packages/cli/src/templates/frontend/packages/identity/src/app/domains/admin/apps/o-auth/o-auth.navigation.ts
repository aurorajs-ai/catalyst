/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth
 */
import type { NavItem } from '../../layout/sidebar/types';

export const oAuthNavigation: NavItem[] = [
  {
    title: 'OAuth',
    translation: 'navigation.OAuth',
    url: '/o-auth',
    icon: 'lucideShieldEllipsis',
    permission: 'oAuth.access',
    items: [
      {
        title: 'Scopes',
        translation: 'navigation.Scopes',
        url: '/o-auth/scope',
        icon: 'lucideTarget',
        permission: 'oAuth.scope.access',
      },
      {
        title: 'Applications',
        translation: 'navigation.Applications',
        url: '/o-auth/application',
        icon: 'lucideAppWindow',
        permission: 'oAuth.application.access',
      },
      {
        title: 'Clients',
        translation: 'navigation.Clients',
        url: '/o-auth/client',
        icon: 'lucideGamepadDirectional',
        permission: 'oAuth.client.access',
      },
      {
        title: 'AccessTokens',
        translation: 'navigation.AccessTokens',
        url: '/o-auth/access-token',
        icon: 'lucideHash',
        permission: 'oAuth.accessToken.access',
      },
      {
        title: 'RefreshTokens',
        translation: 'navigation.RefreshTokens',
        url: '/o-auth/refresh-token',
        icon: 'lucideHash',
        permission: 'oAuth.refreshToken.access',
      },
      {
        title: 'AuthorizationCodes',
        translation: 'navigation.AuthorizationCodes',
        url: '/o-auth/authorization-code',
        icon: 'lucideScanBarcode',
        permission: 'oAuth.authorizationCode.access',
      },
    ],
  },
];
