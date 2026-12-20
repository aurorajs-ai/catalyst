import type {
  DnsRecordResult,
  DnsRecordType,
  IonosCredentials,
} from '../domain/model.ts';
import type { DnsPort } from '../ports/dns.port.ts';
import type { LoggerPort } from '../ports/logger.port.ts';

const BASE_URL = 'https://api.hosting.ionos.com/dns/v1';

interface DnsZone {
  id: string;
  name: string;
  type: string;
}

interface DnsRecord {
  content: string;
  disabled: boolean;
  id?: string;
  name: string;
  prio: number;
  ttl: number;
  type: string;
}

export class IonosDnsAdapter implements DnsPort {
  private readonly credentials: IonosCredentials;
  private readonly logger: LoggerPort;

  constructor(
    credentials: IonosCredentials,
    logger: LoggerPort,
  ) {
    this.credentials = credentials;
    this.logger = logger;
  }

  async upsertRecord(params: {
    domain: string;
    type: DnsRecordType;
    value: string;
    zone: string;
  }): Promise<DnsRecordResult> {
    const { domain, type, value, zone: zoneName } = params;
    const headers = this.headers();

    // Find zone
    const spinner = this.logger.step(
      `Buscando zona DNS "${zoneName}" en IONOS...`,
    );
    const zone = await this.findZone(zoneName, headers);
    spinner.succeed(`Zona encontrada: ${zone.name} (${zone.id})`);

    // Check existing record
    const existing = await this.findExistingRecord(
      zone.id,
      domain,
      type,
      headers,
    );

    if (existing) {
      this.logger.warn(
        `El registro DNS ${type} "${domain}" ya existe con valor ${existing.content}`,
      );

      if (existing.content === value) {
        this.logger.success('Valor coincide, no se requieren cambios.');
        return { action: 'unchanged', domain, recordType: type, value };
      }

      // Update existing
      const updateSpinner = this.logger.step(
        'Actualizando registro DNS existente...',
      );
      const response = await fetch(
        `${BASE_URL}/zones/${zone.id}/records/${existing.id}`,
        {
          body: JSON.stringify({
            content: value,
            disabled: false,
            prio: 0,
            ttl: 3600,
          }),
          headers,
          method: 'PUT',
        },
      );

      if (!response.ok) {
        updateSpinner.fail('Error al actualizar registro DNS');
        throw new Error(
          `IONOS API error: ${response.status} ${await response.text()}`,
        );
      }

      updateSpinner.succeed(
        `Registro DNS ${type} actualizado: ${domain} → ${value}`,
      );
      return { action: 'updated', domain, recordType: type, value };
    }

    // Create new
    const createSpinner = this.logger.step(
      `Creando registro DNS ${type}: ${domain} → ${value}...`,
    );
    const response = await fetch(`${BASE_URL}/zones/${zone.id}/records`, {
      body: JSON.stringify([
        {
          content: value,
          disabled: false,
          name: domain,
          prio: 0,
          ttl: 3600,
          type,
        },
      ]),
      headers,
      method: 'POST',
    });

    if (!response.ok) {
      createSpinner.fail('Error al crear registro DNS');
      throw new Error(
        `IONOS API error: ${response.status} ${await response.text()}`,
      );
    }

    createSpinner.succeed(`Registro DNS ${type} creado: ${domain} → ${value}`);
    return { action: 'created', domain, recordType: type, value };
  }

  private async findExistingRecord(
    zoneId: string,
    recordName: string,
    recordType: string,
    headers: Record<string, string>,
  ): Promise<DnsRecord | undefined> {
    const response = await fetch(`${BASE_URL}/zones/${zoneId}`, { headers });

    if (!response.ok) {
      throw new Error(
        `IONOS API error: ${response.status} ${response.statusText}`,
      );
    }

    const zone: { records?: DnsRecord[] } = (await response.json()) as {
      records?: DnsRecord[];
    };
    return zone.records?.find(
      (r) => r.name === recordName && r.type === recordType,
    );
  }

  private async findZone(
    zoneName: string,
    headers: Record<string, string>,
  ): Promise<DnsZone> {
    const response = await fetch(`${BASE_URL}/zones`, { headers });

    if (!response.ok) {
      throw new Error(
        `IONOS API error: ${response.status} ${response.statusText}`,
      );
    }

    const zones: DnsZone[] = (await response.json()) as DnsZone[];
    const zone = zones.find((z) => z.name === zoneName);

    if (!zone) {
      throw new Error(
        `Zone "${zoneName}" not found in IONOS. Available: ${zones.map((z) => z.name).join(', ')}`,
      );
    }

    return zone;
  }

  private headers(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      'X-API-Key': this.credentials.apiKey,
    };
  }
}
