/**
 * @aurora-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { ColumnConfig, ColumnDataType } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';

export const tagColumnsConfig: (properties?: {
  translator?: TranslocoService;
}) => ColumnConfig[] = ({
  translator = null,
}: {
  translator?: TranslocoService | null;
} = {}): ColumnConfig[] => [
  {
    type: ColumnDataType.NUMBER,
    field: 'rowId',
    sort: 'rowId',
    translation: 'iam.RowId',
  },
  {
    type: ColumnDataType.STRING,
    field: 'name',
    sort: 'name',
    translation: 'iam.Name',
    isUnaccent: true,
  },
];
