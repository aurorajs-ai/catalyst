/** The BTP endpoint and the XSUAA client credentials, as `iag7ResolveBtpConfig` reads them. */
export interface Iag7BtpConfig {
  invoiceUrl: string;
  tokenUrl: string;
  clientId: string;
  clientSecret: string;
}
