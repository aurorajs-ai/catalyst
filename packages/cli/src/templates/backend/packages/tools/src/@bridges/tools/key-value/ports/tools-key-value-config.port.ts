import { ToolsKeyValueTypeEnum } from '@api/graphql.js';

/**
 * Port contract for the tools/key-value config API.
 *
 * Offered by the `tools` BC as a supplier so any consumer BC can read/write
 * configuration without coupling to `ToolsKeyValueConfigService` directly.
 *
 * This port lives in supplier territory (@bridges/tools/) because no specific
 * consumer vocabulary exists yet — any consumer uses the key/value contract as-is.
 * See: catalyst-cross-bounded-context-ports skill, "Write port" variant.
 *
 * The shape is minimal — consumers only need key lookup and value writes.
 */
export interface IToolsKeyValueConfig {
  /**
   * Read a configuration value by key.
   * Returns null when the key does not exist or the record is inactive.
   */
  getKeyValue(key: string): Promise<unknown>;

  /**
   * Write a configuration value by key.
   */
  setKeyValue(key: string, value: unknown, type: ToolsKeyValueTypeEnum): Promise<void>;
}
