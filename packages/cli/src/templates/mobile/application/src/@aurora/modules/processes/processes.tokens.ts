import { InjectionToken } from '@angular/core';
import type { ProcessDescriptor } from './process-descriptor';

export const PROCESSES = new InjectionToken<readonly ProcessDescriptor[]>('PROCESSES');
