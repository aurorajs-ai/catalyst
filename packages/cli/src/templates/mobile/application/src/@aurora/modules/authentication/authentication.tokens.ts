import { InjectionToken } from '@angular/core';
import type { FirstRunCleanup } from './first-run-cleanup';

export const FIRST_RUN_CLEANUP = new InjectionToken<FirstRunCleanup>('FIRST_RUN_CLEANUP');
