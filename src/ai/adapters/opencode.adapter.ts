import type { AiProviderName } from '../domain/types.js';

import { BaseAdapter } from './base.adapter.js';

export class OpenCodeAdapter extends BaseAdapter {
  readonly providerName: AiProviderName = 'opencode';
}
