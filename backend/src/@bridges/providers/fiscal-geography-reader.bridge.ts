import { CommonGeographyReaderAdapter } from '@bridges/common/geography/adapters/index.js';
import { FISCAL_GEOGRAPHY_READER } from '@bridges/fiscal/geography/index.js';
import { Provider } from '@nestjs/common';

export const fiscalGeographyReaderBridge: Provider = {
  provide: FISCAL_GEOGRAPHY_READER,
  useExisting: CommonGeographyReaderAdapter,
};
