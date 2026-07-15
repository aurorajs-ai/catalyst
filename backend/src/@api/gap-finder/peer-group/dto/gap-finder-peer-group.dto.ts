/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { GapFinderCompanyDto } from '@api/gap-finder/company';
import { GapFinderPeerGroupSourceEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class GapFinderPeerGroupDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador interno único de la relación de peer group. UUID v4 generado automáticamente.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Identificador secuencial autoincremental para ordenación cronológica interna y referencias legibles.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'FK a la empresa objetivo del análisis (de quién se está construyendo el peer group). Indexado: es el filtro habitual para listar "los peers de esta empresa".',
    example: '34bb5859-977a-571c-a589-77e1bbfe8d7b',
  })
  companyId: string;

  @ApiProperty({
    type: () => GapFinderCompanyDto,
    description: 'GapFinderCompany [input here api field description]',
  })
  company?: GapFinderCompanyDto;

  @ApiProperty({
    type: String,
    description:
      'FK al competidor directo (peer) de companyId. Distinta de companyId aunque apunte al mismo agregado GapFinderCompany (dos FKs con field distinto — company/peerCompany — sobre la misma tabla, D5): market-share y el motor de cálculo usan esta fila para saber contra quién comparar cuota de mercado y múltiplos.',
    example: '59a08b0b-c4cb-5199-bc64-5a6a7966b740',
  })
  peerCompanyId: string;

  @ApiProperty({
    type: () => GapFinderCompanyDto,
    description: 'GapFinderCompany [input here api field description]',
  })
  peerCompany?: GapFinderCompanyDto;

  @ApiProperty({
    enum: GapFinderPeerGroupSourceEnum,
    description:
      "Origen de la relación de peer. FMP_STOCK_PEERS: sugerida automáticamente por el adaptador de Financial Modeling Prep (stock-peers endpoint). MANUAL: añadida a mano por el usuario tras revisar el sector. AI_RESEARCH: propuesta por el research asistido de IA (Fase 4). Valores UPPERCASE por convención del proyecto (D3); el contrato lowercase original del PRD ('fmp_stock_peers' | 'manual' | 'claude_research') se mapea en la frontera del webhook n8n (Fase 5), no aquí. NOTA: 'claude_research' del SQL original se generaliza a AI_RESEARCH para no acoplar el esquema a un proveedor de IA concreto.",
  })
  source: GapFinderPeerGroupSourceEnum;

  @ApiProperty({
    type: Boolean,
    description:
      'Indica si esta relación de peer sigue vigente para el cálculo de comparativas. false conserva el histórico de composiciones de peer group pasadas (relevante para entender por qué market-share usa peerGroupHash: la composición del grupo puede cambiar en el tiempo) sin borrar la fila.',
  })
  isActive: boolean;

  @ApiProperty({
    type: String,
    description:
      'Motivo textual de la curación por IA (Fase 4, piloto de curación de peers): por qué el LLM descartó (isActive=false) o comentó (isActive sin cambio) este candidato ya resuelto. NULL indica que la curación no ha corrido sobre esta fila (o el LLM no comentó) — es el marcador observable e implícito de que el paso PEERS no curó este peer, sin añadir un flag dedicado (YAGNI hasta V7). NO se reutiliza source (que es proveniencia, no resultado de curación) ni ai_usage (que es contabilidad de tokens/coste, no contenido de dominio) — la razón vive con el peer que explica.',
  })
  curationReason?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de creación de la relación de peer. Gestionado automáticamente por la auditoría del módulo.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp de la última modificación (p.ej. al desactivar la relación).',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. NULL indica relación activa o inactiva pero preservada; el borrado físico se reserva para correcciones de datos erróneos.',
  })
  deletedAt?: string;
}
