import checkbox from '@inquirer/checkbox';
import confirm from '@inquirer/confirm';

import type { AiProviderName } from '../domain/types.js';
import type { AiPromptPort } from '../ports/prompt.port.js';

import { PROVIDER_CONFIGS } from '../domain/types.js';

export class InquirerPromptAdapter implements AiPromptPort {
  async confirmOverwrite(files: string[]): Promise<boolean> {
    console.log('The following files will be overwritten:');
    for (const f of files) {
      console.log(`  - ${f}`);
    }

    return confirm({
      default: true,
      message: 'Proceed with overwrite?',
    });
  }

  async selectProviders(
    available: AiProviderName[],
  ): Promise<AiProviderName[]> {
    const choices = available.map((name) => ({
      checked: name === 'claude',
      name: PROVIDER_CONFIGS[name].label,
      value: name,
    }));

    return checkbox<AiProviderName>({
      choices,
      message: 'Which AI assistants do you use?',
    });
  }
}
