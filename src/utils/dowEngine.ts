import { DayOfWeek, DOWComparisonRow, DOWWeights, MonthAllocation, DailyRecord, Store } from '../types';

export const AUTO_ETS_FORECAST_RAW_WEIGHTS: DOWWeights = {
  Monday: 0.258,
  Tuesday: 0.242,
  Wednesday: 0.239,
  Thursday: 0.271,
  Friday: 0.325,
  Saturday: 0.428,
  Sunday: 0.212,
};

export const DATABRICKS_ML_RAW_WEIGHTS: DOWWeights = {
  Monday: 0.262,
  Tuesday: 0.237,
  Wednesday: 0.235,
  Thursday: 0.268,
  Friday: 0.318,
  Saturday: 0.419,
  Sunday: 0.201,
};

export const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

export const DAYS_OF_WEEK_ORDER: DayOfWeek[] = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'
];

export function getNormalizedDOWPercentages(weights: DOWWeights): Record<DayOfWeek, number> {
  const sum = Object.values(weights).reduce((a, b) => a + b, 0);
  const result: Partial<Record<DayOfWeek, number>> = {};
  for (const day of DAYS_OF_WEEK_ORDER) {
    result[day] = sum > 0 ? (weights[day] / sum) * 100 : (1 / 7) * 100;
  }
  return result as Record<DayOfWeek, number>;
}

export function buildDOWComparison(cooWeights: DOWWeights): DOWComparisonRow[] {
  const autoETSNorm = getNormalizedDOWPercentages(AUTO_ETS_FORECAST_RAW_WEIGHTS);
  const actualNorm = getNormalizedDOWPercentages(DATABRICKS_ML_RAW_WEIGHTS);
  const cooNorm = getNormalizedDOWPercentages(cooWeights);

  return DAYS_OF_WEEK_ORDER.map(day => {
    const etsRel = autoETSNorm[day];
    const actualRel = actualNorm[day];
    const cooRel = cooNorm[day];
    return {
      day,
      autoETSRelativePct: etsRel,
      actualRelativePct: actualRel,
      cooAdjustedPct: cooRel,
      diffFromAutoETS: cooRel - etsRel,
      diffFromActual: cooRel - actualRel,
    };
  });
}

/**
 * Computes calendar composition for a given year using DOW relative weights
 */
export function computeMonthlyCalendarAllocations(
  year: number,
  dowWeights: DOWWeights,
  totalTargetAnnualSales: number,
  monthlyManualDeltas: Record<string, number> = {}
): {
  monthlyAllocations: MonthAllocation[];
  annualDOWWeightSum: number;
} {
  const monthSums: number[] = new Array(12).fill(0);
  const monthDayCounts: number[] = new Array(12).fill(0);

  // Iterate all days of the year
  const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const daysInMonths = [31, isLeapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  for (let m = 0; m < 12; m++) {
    const daysCount = daysInMonths[m];
    monthDayCounts[m] = daysCount;

    for (let d = 1; d <= daysCount; d++) {
      const date = new Date(year, m, d);
      // JS getDay(): 0 is Sunday, 1 is Monday, ..., 6 is Saturday
      const dayNum = date.getDay();
      const dowName: DayOfWeek = dayNum === 0 ? 'Sunday' : DAYS_OF_WEEK_ORDER[dayNum - 1];
      const weight = dowWeights[dowName] ?? 0.25;
      monthSums[m] += weight;
    }
  }

  const annualSum = monthSums.reduce((a, b) => a + b, 0);

  // Baseline seasonal weights (natural retail retail curve: low Q1, steady Q2/Q3, holiday Q4)
  const retailSeasonalityFactors = [
    0.92, 0.88, 0.95, 0.98, 1.02, 1.04, 1.03, 1.02, 0.97, 1.01, 1.08, 1.15
  ];

  const allocations: MonthAllocation[] = [];
  let unnormalizedPlannedSum = 0;

  for (let m = 0; m < 12; m++) {
    const monthName = MONTH_NAMES[m];
    const pctOfAnnual = annualSum > 0 ? (monthSums[m] / annualSum) * 100 : (1 / 12) * 100;
    
    // Base forecast combines DOW calendar composition with baseline retail curve
    const rawBaseShare = (pctOfAnnual / 100) * retailSeasonalityFactors[m];
    const manualDelta = monthlyManualDeltas[monthName] ?? 0; // +/- % from planner
    const rawPlannedShare = rawBaseShare * (1 + manualDelta / 100);

    allocations.push({
      monthIndex: m + 1,
      monthName,
      daysInMonth: monthDayCounts[m],
      monthDOWWeightSum: monthSums[m],
      pctOfAnnual: Number(pctOfAnnual.toFixed(2)),
      baseSales: 0, // will normalize
      plannedSales: 0, // will normalize
      variancePct: 0,
    });

    unnormalizedPlannedSum += rawPlannedShare;
  }

  // Normalize planned sales to match exact totalTargetAnnualSales
  for (let m = 0; m < 12; m++) {
    const alloc = allocations[m];
    const rawBaseShare = (alloc.pctOfAnnual / 100) * retailSeasonalityFactors[m];
    const manualDelta = monthlyManualDeltas[alloc.monthName] ?? 0;
    const share = (rawBaseShare * (1 + manualDelta / 100)) / unnormalizedPlannedSum;
    
    alloc.plannedSales = Math.round(totalTargetAnnualSales * share);
    alloc.baseSales = Math.round(totalTargetAnnualSales * (rawBaseShare / retailSeasonalityFactors.reduce((a,b)=>a+b, 0) * 12 / 12));
    alloc.variancePct = alloc.baseSales > 0 ? ((alloc.plannedSales - alloc.baseSales) / alloc.baseSales) * 100 : 0;
  }

  return {
    monthlyAllocations: allocations,
    annualDOWWeightSum: annualSum,
  };
}

/**
 * Generate daily disaggregated plan for preview or Excel export
 */
export function generateDailyRecords(
  year: number,
  dowWeights: DOWWeights,
  stores: Store[],
  monthlyAllocations: MonthAllocation[],
  storeOverrides: Record<string, number> = {}
): DailyRecord[] {
  const records: DailyRecord[] = [];
  const totalPlannedNetwork = monthlyAllocations.reduce((sum, m) => sum + m.plannedSales, 0);
  const totalBaseNetwork = stores.reduce((sum, s) => sum + s.baseAnnualSales, 0);

  const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const daysInMonths = [31, isLeapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  for (const store of stores) {
    const storeTargetAnnual = storeOverrides[store.id] ?? (store.baseAnnualSales / totalBaseNetwork) * totalPlannedNetwork;
    const storeScaleFactor = store.baseAnnualSales > 0 ? storeTargetAnnual / store.baseAnnualSales : 1;

    for (let m = 0; m < 12; m++) {
      const monthAlloc = monthlyAllocations[m];
      const monthName = MONTH_NAMES[m];
      const daysCount = daysInMonths[m];
      
      // Store's monthly sales commitment
      const storeMonthlyPlan = (storeTargetAnnual * (monthAlloc.plannedSales / totalPlannedNetwork));

      for (let d = 1; d <= daysCount; d++) {
        const date = new Date(year, m, d);
        const dayNum = date.getDay();
        const dowName: DayOfWeek = dayNum === 0 ? 'Sunday' : DAYS_OF_WEEK_ORDER[dayNum - 1];
        const rawWeight = dowWeights[dowName] ?? 0.25;
        
        // Recommended % of month for this specific day
        const recommendedPctOfMonth = monthAlloc.monthDOWWeightSum > 0 ? rawWeight / monthAlloc.monthDOWWeightSum : 1 / daysCount;
        const plannedDailySales = Number((storeMonthlyPlan * recommendedPctOfMonth).toFixed(2));
        const baseForecastSales = Number(((store.baseAnnualSales / 365) * (rawWeight / 0.27)).toFixed(2));

        const monthPadded = String(m + 1).padStart(2, '0');
        const dayPadded = String(d).padStart(2, '0');
        const dateStr = `${year}-${monthPadded}-${dayPadded}`;

        records.push({
          dateStr,
          month: m + 1,
          monthName,
          dayOfMonth: d,
          dayOfWeek: dowName,
          rawDOWWeight: rawWeight,
          recommendedPctOfMonth,
          storeId: store.id,
          storeName: store.name,
          baseForecastSales,
          plannedDailySales,
        });
      }
    }
  }

  return records;
}
