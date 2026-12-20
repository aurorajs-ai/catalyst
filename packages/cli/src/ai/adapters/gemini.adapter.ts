import type { AiProviderName } from '../domain/types.ts';

import { BaseAdapter } from './base.adapter.ts';

export class GeminiAdapter extends BaseAdapter {
  readonly providerName: AiProviderName = 'gemini';
}
