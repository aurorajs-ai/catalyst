/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration
 */
import type { NavItem } from '../../layout/sidebar/types';

export const sapIntegrationNavigation: NavItem[] = [
  {
    title: 'SapIntegration',
    translation: 'navigation.SapIntegration',
    url: '/sap-integration',
    icon: 'lucidePlugZap',
    permission: 'sapIntegration.access',
    items: [
      {
        title: 'SapEventLogs',
        translation: 'navigation.SapEventLogs',
        url: '/sap-integration/sap-event-log',
        icon: 'lucideFileText',
        permission: 'sapIntegration.sapEventLog.access',
      },
      {
        title: 'SapSyncStates',
        translation: 'navigation.SapSyncStates',
        url: '/sap-integration/sap-sync-state',
        icon: 'lucideRefreshCw',
        permission: 'sapIntegration.sapSyncState.access',
      },
      {
        title: 'SapSyncErrors',
        translation: 'navigation.SapSyncErrors',
        url: '/sap-integration/sap-sync-error',
        icon: 'lucideAlertCircle',
        permission: 'sapIntegration.sapSyncError.access',
      },
      {
        title: 'SapPullSources',
        translation: 'navigation.SapPullSources',
        url: '/sap-integration/sap-pull-source',
        icon: 'lucideDownloadCloud',
        permission: 'sapIntegration.sapPullSource.access',
      },
      {
        title: 'SapPullRecords',
        translation: 'navigation.SapPullRecords',
        url: '/sap-integration/sap-pull-record',
        icon: 'lucideInbox',
        permission: 'sapIntegration.sapPullRecord.access',
      },
    ],
  },
];
