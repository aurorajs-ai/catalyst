import type { AiProviderName } from '../domain/types.js';

import { BaseAdapter } from './base.adapter.js';

export class GeminiAdapter extends BaseAdapter {
  readonly providerName: AiProviderName = 'gemini';
}
