/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import {
  GapFinderInvestmentIdeaActionEnum,
  GapFinderInvestmentIdeaDiscardCategoryEnum,
} from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class GapFinderInvestmentIdeaDto {
  @ApiProperty({
    type: String,
    description: 'Identificador interno único de la idea. UUID v4 generado automáticamente.',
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
      'Símbolo bursátil de la idea capturada. Texto plano, NO FK a company: la idea llega de una fuente externa antes de que exista ficha de empresa (la crea el pipeline si la idea se convierte en estudio). Indexado para agrupar ideas repetidas del mismo valor — varios inversores comprando el mismo ticker es en sí una señal.',
  })
  ticker: string;

  @ApiProperty({
    type: String,
    description:
      'Fuente de la que se capturó la idea (p.ej. "dataroma", "whalewisdom", "carta-fondo"). Obligatoria: el triaje pondera distinto según la fuente. Indexado para filtrar el inbox por origen.',
  })
  source: string;

  @ApiProperty({
    type: String,
    description:
      'Nombre del inversor o fondo cuyo movimiento originó la idea (p.ej. "Seth Klarman", "Baupost Group"). El track record del inversor es parte del criterio de triaje. NULL si la fuente no lo identifica (p.ej. una mención agregada).',
  })
  investor?: string;

  @ApiProperty({
    enum: GapFinderInvestmentIdeaActionEnum,
    description:
      "Movimiento observado del inversor. NEW_BUY: posición nueva en su cartera (la señal más fuerte). ADD: amplía una posición existente. TRIM: reduce parcialmente. EXIT: liquida la posición (señal bajista o de rotación). Valores UPPERCASE por convención (D3); los literales lowercase del PRD ('new_buy' | 'add' | 'trim' | 'exit') son contrato del webhook n8n y se mapean en esa frontera (Fase 5).",
  })
  action: GapFinderInvestmentIdeaActionEnum;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de captura de la idea desde la fuente externa. Obligatorio: los filings 13F llegan con hasta 45 días de retraso, así que saber CUÁNDO se capturó (vs cuándo se movió el inversor) es esencial para valorar la frescura de la señal.',
  })
  capturedAt: string;

  @ApiProperty({
    type: Object,
    description:
      'Payload crudo de la captura tal y como llegó de la fuente (fila del 13F, extracto de la carta, respuesta del scraper). Se conserva para diagnóstico y para re-procesar la idea si el triaje evoluciona. NULL si no se preservó.',
  })
  raw?: any;

  @ApiProperty({
    type: Boolean,
    description:
      'Marca si la idea ya fue procesada por el triaje lanzando su estudio (o descartada conscientemente). El inbox de ideas pendientes filtra por isStudied = false — por eso está indexado. false por defecto: toda idea nace pendiente. No se borra la idea al procesarla: el histórico de ideas revisadas es insumo del post-mortem.',
  })
  isStudied: boolean;

  @ApiProperty({
    enum: GapFinderInvestmentIdeaDiscardCategoryEnum,
    description:
      'Motivo del descarte de la idea durante el triaje, de una taxonomía cerrada.TOO_EXPENSIVE: valoración demasiado exigente para el retorno esperado.DONT_UNDERSTAND_BUSINESS: fuera del círculo de competencia del analista.WEAK_MOAT: ventaja competitiva insuficiente o erosionándose.EXCESSIVE_DEBT: apalancamiento que descarta la idea sin más análisis.MACRO_TIMING: tesis válida pero el momento macro/sectorial no acompaña.NULL mientras la idea no se ha descartado. Valores UPPERCASE por convencióndel BC (D3); un descarte NO es una decision (BR-GAPFINDER-001 intacta): esuna anotación a nivel de idea que alimenta el post-mortem del coste de omisión.',
  })
  discardCategory?: GapFinderInvestmentIdeaDiscardCategoryEnum;

  @ApiProperty({
    type: String,
    description:
      'Justificación libre del descarte, obligatoria en la UI al descartar (regla deaplicación). Da contexto al post-mortem: por qué se soltó la idea y qué habríaque ver para reconsiderarla. NULL mientras la idea no se ha descartado.',
  })
  discardComment?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp del descarte. NULL = idea NO descartada; NOT NULL = idea descartada.Es el discriminador del estado de descarte (no se usa un boolean redundante).La idea descartada se conserva (borrado lógico reservado a deletedAt): elhistórico de descartes es insumo del post-mortem (¿qué descartes acabaronfuncionando?). Restaurar = volver los tres campos a NULL.',
  })
  discardedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de creación del registro. Gestionado automáticamente por la auditoría del módulo; normalmente coincide con capturedAt salvo cargas retroactivas.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de la última modificación (en la práctica, el marcado de isStudied durante el triaje).',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. NULL indica idea activa. Las ideas procesadas se conservan (isStudied = true), no se borran: alimentan el análisis retrospectivo del triaje.',
  })
  deletedAt?: string;
}
