import { CoreGetFallbackLangService, CoreGetLangsService } from '@aurorajs.dev/core-back';
import { CoreGetFallbackLangFromJsonService, CoreGetLangsFromJsonService } from '@aurora/modules/lang/index.js';
import { Provider } from '@nestjs/common';

// Composition point (D1): the ONLY file that wires each abstract contract
// (CoreGetLangsService, CoreGetFallbackLangService) to a concrete adapter.
// Provider selection is a PROJECT decision made HERE, in code, not by an env
// var — this repo wires the JSON adapter. `SharedModule` keeps NO
// concrete-adapter knowledge; it only spreads the binding array below.
//
// Adopting the table adapter (dogfooding, D2/D4): replace the JSON imports
// above and the `useClass` values below with `CommonGetLangsFromTableService`
// / `CommonGetFallbackLangFromTableService` from `@app/common/lang` — see
// `catalyst-provider-composition` SKILL.md for the swap recipe. That
// submodule stays compiled and tested as an available capability even while
// unwired.
export const langProviderBindings: Provider[] = [
  {
    provide: CoreGetLangsService,
    useClass: CoreGetLangsFromJsonService,
  },
  {
    provide: CoreGetFallbackLangService,
    useClass: CoreGetFallbackLangFromJsonService,
  },
];
