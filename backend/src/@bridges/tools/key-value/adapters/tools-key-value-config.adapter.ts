import { ToolsKeyValueTypeEnum } from '@api/graphql.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { Injectable } from '@nestjs/common';
import { IToolsKeyValueConfig } from '../ports/index.js';

/**
 * ToolsKeyValueConfigAdapter
 *
 * Supplier-side adapter for the `tools/key-value` config port.
 * Registered in `ToolsModule` (zero-leak variant) — not in `BridgesModule`.
 *
 * Implements `IToolsKeyValueConfig` by delegating to `ToolsKeyValueConfigService`.
 * Pure pass-through: all business logic (cache-first, type parse, SECRET encrypt/decrypt)
 * lives in the service, not here.
 *
 * HR-ACL-001: no double cast; types come from canonical `@api/graphql`.
 */
@Injectable()
export class ToolsKeyValueConfigAdapter implements IToolsKeyValueConfig {
  constructor(private readonly configService: ToolsKeyValueConfigService) {}

  getKeyValue(key: string): Promise<unknown> {
    return this.configService.getKeyValue(key);
  }

  setKeyValue(key: string, value: unknown, type: ToolsKeyValueTypeEnum): Promise<void> {
    return this.configService.setKeyValue(key, value, type);
  }
}
