/**
 * @aurora-catalyst-generated
 * @source cliter/tools/file-storage.aurora.yaml
 */
import {
  ToolsCreateFileStorageInput,
  ToolsFileStorageStatusEnum,
  ToolsUpdateFileStorageByIdInput,
  ToolsUpdateFileStoragesInput,
} from '@api/graphql.js';

/**
 * Internal service payload types for ToolsFileStorage — the public
 * write input intersected with its readonly properties as optional members.
 * Only the generated write SERVICES type their payload with these; handlers,
 * resolvers and controllers keep the narrower public input (design.md D8).
 */
export type ToolsCreateFileStoragePayload = ToolsCreateFileStorageInput & {
  status?: ToolsFileStorageStatusEnum;
};

export type ToolsUpdateFileStorageByIdPayload = ToolsUpdateFileStorageByIdInput & {
  status?: ToolsFileStorageStatusEnum;
};

export type ToolsUpdateFileStoragesPayload = ToolsUpdateFileStoragesInput & {
  status?: ToolsFileStorageStatusEnum;
};
