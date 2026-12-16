import { Provider } from '@angular/core';
import type { ProcessDescriptor } from './process-descriptor';
import { PROCESSES } from './processes.tokens';

/** The one list of descriptors that feeds both the menu and the guards. */
export const provideProcesses = (descriptors: readonly ProcessDescriptor[]): Provider => ({
  provide: PROCESSES,
  useValue: descriptors,
});
