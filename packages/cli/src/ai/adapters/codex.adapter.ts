import type { AiProviderName } from '../domain/types.ts';

import { BaseAdapter } from './base.adapter.ts';

export class CodexAdapter extends BaseAdapter {
  readonly providerName: AiProviderName = 'codex';
}
