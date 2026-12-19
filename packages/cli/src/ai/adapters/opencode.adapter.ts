import type { AiProviderName } from '../domain/types.ts';

import { BaseAdapter } from './base.adapter.ts';

export class OpenCodeAdapter extends BaseAdapter {
  readonly providerName: AiProviderName = 'opencode';
}
