import { bootstrapApplication } from '@angular/platform-browser';
import { environment } from 'environments/environment';
import { applyAppearance } from './@aurora/modules/theme';
import { App } from './app/app';
import { appConfig } from './app/app.config';

applyAppearance(environment.appearance);

bootstrapApplication(App, appConfig).catch((err) => console.error(err));
