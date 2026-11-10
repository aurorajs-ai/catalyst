/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  getRelationsNode,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type ProductionPlanningEquipmentFormat } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { getEquipmentFormatStandaloneColumns } from '../equipment-format.columns';
import { EQUIPMENT_FORMAT_DETAIL_CONFIG } from './equipment-format.detail-config';
import { EQUIPMENT_FORMAT_LIST_CONFIG } from './equipment-format.list-config';
export const equipmentFormatListResolver: ResolveFn<
  DataTableData<ProductionPlanningEquipmentFormat>
> = () => {
  const { queryPagination, paginationKey } = EQUIPMENT_FORMAT_LIST_CONFIG;
  const relations = getRelationsNode(getEquipmentFormatStandaloneColumns());
  return queryPaginate<ProductionPlanningEquipmentFormat>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
};

export const equipmentFormatNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const equipmentFormatDetailResolver: ResolveFn<ProductionPlanningEquipmentFormat | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = EQUIPMENT_FORMAT_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as ProductionPlanningEquipmentFormat | null),
  );
};
