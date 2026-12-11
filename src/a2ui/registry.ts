import { z } from 'zod';
import { BarChartApi } from './components/BarChart/BarChart.schema';
import { ChartPointsSchema, LineChartApi } from './components/LineChart/LineChart.schema';
import { ShowCardApi, ShowSchema } from './components/ShowCard/ShowCard.schema';
import { StatCardApi } from './components/StatCard/StatCard.schema';

export const BASIC_COMPONENTS = ['Text', 'Row', 'Column', 'Card', 'Divider'];

export const CUSTOM_APIS = [LineChartApi, BarChartApi, ShowCardApi, StatCardApi];

// Какие данные должны лежать по "@path" в конкретном поле компонента.
export const DATA_SCHEMAS: Record<string, z.ZodTypeAny | undefined> = {
  'LineChart.series.data': ChartPointsSchema,
  'BarChart.bars.value': z.number(),
  'ShowCard.show': ShowSchema,
};
