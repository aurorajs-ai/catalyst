import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, RouteReuseStrategy, withRouterConfig } from '@angular/router';
import { AccountSource } from '@aurora/modules/account';
import { provideAuthentication } from '@aurora/modules/authentication';
import { provideApollo } from '@aurora/modules/graphql';
import { provideLang } from '@aurora/modules/lang';
import { providePhoto } from '@aurora/modules/photo';
import { provideProcesses } from '@aurora/modules/processes';
import { IonicRouteStrategy, provideIonicAngular } from '@ionic/angular';
import { ApolloAccountSource } from './account/apollo-account-source';
import { routes } from './app.routes';
import { ApolloItemResolutionApi } from './processes/operator/item-resolution/data-access/apollo-item-resolution.api';
import { ItemResolutionApi } from './processes/operator/item-resolution/data-access/item-resolution.api';
import { itemResolutionProcess } from './processes/operator/item-resolution/item-resolution.process';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    ...provideLang(),
    ...provideAuthentication(),
    ...provideApollo(),
    ...providePhoto(),
    provideProcesses([itemResolutionProcess]),
    { provide: AccountSource, useClass: ApolloAccountSource },
    { provide: ItemResolutionApi, useClass: ApolloItemResolutionApi },
    // 'computed' restores the history entry when a guard cancels a back navigation; the default
    // replaces it, and the next back leaves the application
    provideRouter(routes, withRouterConfig({ canceledNavigationResolution: 'computed' })),
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    // md on both platforms keeps one shape; swipeBackEnabled restores the iOS back gesture
    provideIonicAngular({ mode: 'md', swipeBackEnabled: true }),
  ],
};
