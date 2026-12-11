import { basicCatalog } from '@a2ui/web_core/catalogs/basic/v1';
import { CATALOG_ID } from '@shared/contract';
import { BarChart } from './components/BarChart/BarChart';
import { LineChart } from './components/LineChart/LineChart';
import { ShowCard } from './components/ShowCard/ShowCard';
import { StatCard } from './components/StatCard/StatCard';
import { BASIC_COMPONENTS } from './registry';

export const seriesCatalog = basicCatalog.derive({
  catalogId: CATALOG_ID,
  components: [...BASIC_COMPONENTS, LineChart, BarChart, ShowCard, StatCard],
  functions: [],
});
