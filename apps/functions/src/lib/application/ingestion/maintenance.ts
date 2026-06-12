import {
  parseMaintenanceIngestion,
  type MaintenanceIngestion,
} from '@rent-vs-buy/types';
import { IngestionAdapter } from './ingestion-adapter';

// All-in annual maintenance as €/m²/year, given as curve endpoints (new vs.
// aged building) per dwelling class. The engine interpolates linearly by
// building age. "All-in" = routine repairs + amortised big-ticket replacements
// (roof, heating, façade); for apartments it nominally includes the reserve
// fund, which the buy-side projection then nets out to avoid double-counting.
//
// There is no Slovenian statistical series for total maintenance per m²
// (big-ticket replacements are classified as investment, not consumption), so
// v1 ships a curated curve anchored to real benchmarks: SURS HFCE CP043 routine
// repairs (~€2.3/m²/yr, the floor), industry €15–40/m²/yr for apartments, a
// reported ~€80/m²/yr for an older house, and the statutory reserve-fund tiers.
// Swap `MaintenanceSource` for a live feed (e.g. SURS construction-cost index
// for escalation) when one exists.
const DEFAULT_MAINTENANCE: MaintenanceIngestion = {
  maintenanceRatePerM2: {
    apartment: { new: 16, aged: 42 },
    house: { new: 35, aged: 100 },
  },
  ageCapYears: 60,
};

type MaintenanceSource = () => Promise<MaintenanceIngestion>;

const constantSource: MaintenanceSource = async () => DEFAULT_MAINTENANCE;

export class MaintenanceAdapter extends IngestionAdapter<MaintenanceIngestion> {
  override readonly sourceId = 'Maintenance.allInPerM2.curated';
  override readonly description =
    'All-in annual maintenance €/m²/yr curve endpoints (new/aged) by dwelling class, age-scaled to ageCapYears. Curated constant anchored to SURS HFCE, industry benchmarks, and statutory reserve-fund tiers. Substitute a MaintenanceSource for a live feed.';

  constructor(private readonly source: MaintenanceSource = constantSource) {
    super();
  }

  async fetch(): Promise<MaintenanceIngestion[]> {
    return [this.validate(await this.source())];
  }

  validate(raw: unknown): MaintenanceIngestion {
    return parseMaintenanceIngestion(raw);
  }
}
