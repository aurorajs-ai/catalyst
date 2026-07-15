/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import { GapFinderSourceRegistryHealthEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class GapFinderSourceRegistryDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador interno único del registro de fuente. UUID v4 generado automáticamente (sustituye al TEXT PRIMARY KEY del PRD; el código legible vive en code, ver descripción del módulo).',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Identificador secuencial autoincremental para ordenación interna y referencias legibles.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Código único legible de la fuente (p.ej. "fmp", "fred", "marketaux", "stocktwits"). Es la clave natural que usan los campos `source` informativos del resto del BC (annual-financial.source, ai-usage sin FK...) y el nombre con el que el pipeline resuelve el adaptador. Único a nivel de base de datos (adaptación del id TEXT PRIMARY KEY del PRD).',
  })
  code: string;

  @ApiProperty({
    type: Object,
    description:
      'Lista JSON de capacidades que ofrece la fuente, según el catálogo de §4.3 del PRD (p.ej. ["fundamentals", "estimates", "quotes", "peers"]). Obligatoria: es el criterio con el que el pipeline selecciona qué adaptador puede servir cada necesidad de datos — una fuente sin capacidades declaradas es inservible para el ruteo. Array JSON y no enum porque el catálogo de capacidades evoluciona con los adaptadores (fase posterior).',
  })
  capabilities: any;

  @ApiProperty({
    type: Boolean,
    description:
      'Interruptor administrativo de la fuente. false la excluye del ruteo del pipeline aunque su salud sea HEALTHY (p.ej. al agotar la cuota mensual del plan o al deprecarla). Distinto de health: isActive es una decisión humana, health es una medición.',
  })
  isActive: boolean;

  @ApiProperty({
    type: String,
    description:
      'Timestamp del último healthcheck ejecutado contra la fuente. NULL si aún no se ha comprobado nunca (estado esperable en Fase 1, donde no hay ejecutor de healthchecks). La antigüedad de este timestamp matiza la fiabilidad de health.',
  })
  lastHealthcheck?: string;

  @ApiProperty({
    type: Number,
    description:
      'Latencia en milisegundos del último healthcheck con respuesta real (HEALTHY/DEGRADED). NULL cuando la fuente está DOWN (no hubo round-trip sano que medir) o nunca se comprobó (UNKNOWN) — se renderiza «— sin dato», nunca 0. Medida de pared por el ejecutor alrededor del sondeo del adaptador (FR-36).',
  })
  lastLatencyMs?: number;

  @ApiProperty({
    enum: GapFinderSourceRegistryHealthEnum,
    description:
      'Resultado del último healthcheck. HEALTHY: la fuente responde con normalidad. DEGRADED: responde con errores parciales o latencias anómalas — usable con cautela. DOWN: no responde; el pipeline debe degradar a otra fuente con la misma capacidad. UNKNOWN: sin healthcheck aún (default al registrar la fuente — el escenario del spec: la fuente nace UNKNOWN hasta que un healthcheck la mida). Valores UPPERCASE (D3); literales lowercase del PRD en la frontera n8n (Fase 5). Indexado para el panel de estado de fuentes.',
  })
  health: GapFinderSourceRegistryHealthEnum;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de alta de la fuente en el registro. Gestionado automáticamente por la auditoría del módulo.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de última modificación (healthchecks, cambios de isActive o de capacidades).',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. NULL indica fuente activa en el registro. Preferir isActive false al borrado: los campos `source` históricos del BC referencian el code.',
  })
  deletedAt?: string;
}
