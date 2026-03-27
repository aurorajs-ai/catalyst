import type { DnsRecordResult, DnsRecordType } from '../domain/model.js';

export interface DnsPort {
  upsertRecord(params: {
    domain: string;
    type: DnsRecordType;
    value: string;
    zone: string;
  }): Promise<DnsRecordResult>;
}
