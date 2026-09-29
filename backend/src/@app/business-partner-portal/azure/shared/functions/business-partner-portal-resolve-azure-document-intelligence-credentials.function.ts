export const AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT_ENV_KEY = 'AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT';
export const AZURE_DOCUMENT_INTELLIGENCE_KEY_ENV_KEY = 'AZURE_DOCUMENT_INTELLIGENCE_KEY';

// FAIL-CLOSED: a missing/blank variable throws so the wired adapter never starts
// half-configured. The message names the variable and never carries a value.
export function businessPartnerPortalResolveAzureDocumentIntelligenceCredentials(): {
  endpoint: string;
  key: string;
} {
  return {
    endpoint: readRequired(AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT_ENV_KEY),
    key: readRequired(AZURE_DOCUMENT_INTELLIGENCE_KEY_ENV_KEY),
  };
}

function readRequired(name: string): string {
  const value = process.env[name];

  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(
      `${name} is not configured; the Azure Document Intelligence provider cannot start (fail-closed).`,
    );
  }

  return value;
}
