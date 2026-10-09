// Microsoft Graph / Entra response shapes. Internal to this submodule: the sub-barrel never exports
// them, so no provider type reaches a consumer.

export interface GraphPage<T> {
  value: T[];
  '@odata.nextLink'?: string;
}

export interface GraphFolder {
  id: string;
  displayName: string;
}

export interface GraphMessage {
  id: string;
  internetMessageId?: string | null;
  subject?: string | null;
  from?: { emailAddress?: { address?: string | null } | null } | null;
  receivedDateTime: string;
}

export interface GraphAttachment {
  '@odata.type': string;
  id: string;
  name?: string | null;
  contentType?: string | null;
  size?: number | null;
  isInline?: boolean | null;
}

export interface GraphTokenResponse {
  access_token: string;
  expires_in: number;
}
