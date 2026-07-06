/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { GapFinderCompanyDto } from '@api/gap-finder/company';
import { GapFinderDecisionDto } from '@api/gap-finder/decision';
import { GapFinderWatchlistItemStatusEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class GapFinderWatchlistItemDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador interno único del elemento de vigilancia. UUID v4 generado automáticamente.',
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
      'FK a la empresa vigilada. Denormalización deliberada respecto a decision.companyId: la watchlist se lista por empresa sin pasar por la decisión. Indexada por ese acceso. Sin navegación inversa en company (D5).',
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
      'FK a la decisión que originó la vigilancia — normalmente un WAIT (el rango de interés y los kill criteria que la alerta vigila viven en la decisión, no aquí). Cierra el ciclo decisión→seguimiento (D5). Sin navegación inversa en decision: el detalle de la decisión ya muestra sus reviews; la watchlist se consulta como listado propio.',
    example: 'fa57d602-ec9d-571f-8823-8a5f89defdb0',
  })
  decisionId: string;

  @ApiProperty({
    type: () => GapFinderDecisionDto,
    description: 'GapFinderDecision [input here api field description]',
  })
  decision?: GapFinderDecisionDto;

  @ApiProperty({
    enum: GapFinderWatchlistItemStatusEnum,
    description:
      "Estado de la vigilancia. WAITING: en espera activa, sin disparadores activados. ALERTED: algún disparador se activó (precio en rango, kill criterion, earnings) — la decisión se reabre para juicio humano, nunca se auto-ejecuta (FR-22). CONVERTED: la espera terminó en entrada (la decisión reabierta acabó en ENTER). ARCHIVED: vigilancia abandonada conscientemente. Valores UPPERCASE (D3); los literales lowercase del PRD ('waiting' | 'alerted' | 'converted' | 'archived') son contrato del webhook n8n y se mapean en esa frontera (Fase 5). Indexado: el panel de vigilancia filtra por estado.",
  })
  status: GapFinderWatchlistItemStatusEnum;

  @ApiProperty({
    type: String,
    description:
      'Fecha de la próxima presentación de resultados de la empresa. Uno de los tres disparadores de alerta de FR-22 (junto al rango de precio y los kill criteria): unos earnings pueden invalidar el estudio que sustenta la espera, así que la alerta sugiere re-estudio. NULL si no se conoce la fecha.',
  })
  nextEarnings?: string;

  @ApiProperty({
    type: String,
    description:
      'Notas libres de vigilancia: matices que no caben en la decisión (p.ej. "esperar al analyst day de marzo antes de reconsiderar"). NULL si no hay notas.',
  })
  notes?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de alta en la watchlist. Gestionado automáticamente por la auditoría del módulo.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de la última modificación (transiciones de status, actualización de nextEarnings tras cada ciclo de resultados).',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. NULL indica elemento activo. Preferir status ARCHIVED al borrado: el histórico de vigilancias alimenta el post-mortem de esperas.',
  })
  deletedAt?: string;
}
