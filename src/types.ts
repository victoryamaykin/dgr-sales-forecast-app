export type DayOfWeek = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';

export interface DOWWeights {
  Monday: number;
  Tuesday: number;
  Wednesday: number;
  Thursday: number;
  Friday: number;
  Saturday: number;
  Sunday: number;
}

export interface Store {
  id: string;
  name: string;
  region: string;
  baseAnnualSales: number;
  squareFeet?: number;
  tier?: string;
  manager?: string;
  transactionCount?: number;
  avgTransaction?: number;
  itemsSold?: number;
  avgValueOfItemsSold?: number;
  donationCount?: number;
}

export interface MonthAllocation {
  monthIndex: number; // 1 to 12
  monthName: string; // Jan, Feb, etc.
  daysInMonth: number;
  monthDOWWeightSum: number;
  pctOfAnnual: number; // e.g. 8.48%
  baseSales: number;
  plannedSales: number;
  variancePct: number;
}

export interface DailyRecord {
  dateStr: string; // YYYY-MM-DD
  month: number;
  monthName: string;
  dayOfMonth: number;
  dayOfWeek: DayOfWeek;
  rawDOWWeight: number;
  recommendedPctOfMonth: number;
  storeId: string;
  storeName: string;
  baseForecastSales: number;
  plannedDailySales: number;
}

export interface PlanningSession {
  id: string;
  year: number;
  name: string;
  description: string;
  author: string;
  lastUpdated: string; // ISO string
  forecastRunTimestamp: string;
  totalPlannedSales: number;
  selectedStoreId: string; // 'ALL' or specific storeId
  dowWeights: DOWWeights;
  dowPreset: 'auto_ets' | 'ml_actuals' | 'coo_custom';
  peakDays?: DayOfWeek[]; // User-toggleable peak days (default Saturday & Tuesday)
  monthlyManualDeltas: Record<string, number>; // monthName -> multiplier delta
  storeOverrides: Record<string, number>; // storeId -> total planned sales override
  isCommitted: boolean;
  tags: string[];
}

export interface DOWComparisonRow {
  day: DayOfWeek;
  autoETSRelativePct: number;
  actualRelativePct: number;
  cooAdjustedPct: number;
  diffFromAutoETS: number;
  diffFromActual: number;
}
