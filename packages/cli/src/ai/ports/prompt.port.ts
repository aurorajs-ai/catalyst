import type { AiProviderName } from '../domain/types.js';

export interface AiPromptPort {
  confirmOverwrite(files: string[]): Promise<boolean>;
  selectProviders(available: AiProviderName[]): Promise<AiProviderName[]>;
}
