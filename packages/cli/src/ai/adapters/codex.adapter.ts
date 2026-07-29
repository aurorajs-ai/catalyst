import type { AiProviderName } from '../domain/types.js';

import { BaseAdapter } from './base.adapter.js';

export class CodexAdapter extends BaseAdapter {
  readonly providerName: AiProviderName = 'codex';
}
