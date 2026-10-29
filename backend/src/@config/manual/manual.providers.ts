import { ManualSearchEngine } from '@aurora/modules/manual/domain/index.js';
import { ManualOramaSearchEngine } from '@aurora/modules/manual/orama/index.js';
import { Provider } from '@nestjs/common';

// Composition point: the ONLY file that names the adapter of the manual's search port. Swapping
// the engine (MiniSearch, design D5) is a change of this import and `useClass`, nothing else.
export const manualProviderBindings: Provider[] = [
  { provide: ManualSearchEngine, useClass: ManualOramaSearchEngine },
];
