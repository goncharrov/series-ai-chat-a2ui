import { basicCatalog } from '@a2ui/web_core/catalogs/basic/v1';
import { CATALOG_ID } from '@/shared/contract';
import { BarChart } from './BarChart';
import { LineChart } from './LineChart';
import { BASIC_COMPONENTS } from './schemas';
import { ShowCard } from './ShowCard';
import { StatCard } from './StatCard';

export const seriesCatalog = basicCatalog.derive({
  catalogId: CATALOG_ID,
  components: [...BASIC_COMPONENTS, LineChart, BarChart, ShowCard, StatCard],
  functions: [],
});
