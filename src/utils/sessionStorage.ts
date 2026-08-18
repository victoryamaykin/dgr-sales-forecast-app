import { PlanningSession } from '../types';
import { AUTO_ETS_FORECAST_RAW_WEIGHTS, DATABRICKS_ML_RAW_WEIGHTS } from './dowEngine';
import { TOTAL_NETWORK_BASELINE_SALES } from '../data/storesData';

const SESSIONS_STORAGE_KEY = 'databricks_planning_sessions_v3';

export const INITIAL_SESSIONS: PlanningSession[] = [
  {
    id: 'session-2026-auto-ets',
    year: 2026,
    name: '2026 Auto ETS Forecast Baseline (Recommended)',
    description: 'Databricks Auto ETS statistical seasonality forecast (+4.2% over FY 2025 actual sales without taxes).',
    author: 'victor.yamaykin@company.com',
    lastUpdated: '2026-08-18T11:20:00.000Z',
    forecastRunTimestamp: '08/18/2026 1:28:11pm CDT',
    totalPlannedSales: Math.round(TOTAL_NETWORK_BASELINE_SALES * 1.042), // +4.2% Auto ETS projection ($144,979,139)
    selectedStoreId: 'ALL',
    dowWeights: { ...AUTO_ETS_FORECAST_RAW_WEIGHTS },
    dowPreset: 'auto_ets',
    peakDays: ['Saturday', 'Tuesday'],
    monthlyManualDeltas: {},
    storeOverrides: {},
    isCommitted: true,
    tags: ['Auto ETS', 'Forecast', 'FY2026', 'Default'],
  },
  {
    id: 'session-2026-weekend-heavy',
    year: 2026,
    name: '2026 High-Weekend Promotion Scenario',
    description: 'Shift 3% volume weight to Friday & Saturday for weekend omnichannel marketing campaigns (+8% over FY 2025 baseline).',
    author: 'coo.finance@company.com',
    lastUpdated: '2026-08-18T09:15:00.000Z',
    forecastRunTimestamp: '08/18/2026 1:28:11pm CDT',
    totalPlannedSales: Math.round(TOTAL_NETWORK_BASELINE_SALES * 1.08),
    selectedStoreId: 'ALL',
    dowWeights: {
      Monday: 0.24,
      Tuesday: 0.22,
      Wednesday: 0.22,
      Thursday: 0.25,
      Friday: 0.35,
      Saturday: 0.46,
      Sunday: 0.20,
    },
    dowPreset: 'coo_custom',
    peakDays: ['Saturday', 'Tuesday'],
    monthlyManualDeltas: { Nov: 5, Dec: 8 },
    storeOverrides: {},
    isCommitted: false,
    tags: ['Promo', 'Q4 Surge', 'Draft'],
  },
  {
    id: 'session-2027-outlook',
    year: 2027,
    name: '2027 Long-Range Growth Model',
    description: 'Multi-year strategic growth projection (+7.5% over baseline) with enterprise omnichannel scaling.',
    author: 'coo.finance@company.com',
    lastUpdated: '2026-08-18T10:00:00.000Z',
    forecastRunTimestamp: '08/18/2026 1:28:11pm CDT',
    totalPlannedSales: Math.round(TOTAL_NETWORK_BASELINE_SALES * 1.075),
    selectedStoreId: 'ALL',
    dowWeights: { ...AUTO_ETS_FORECAST_RAW_WEIGHTS },
    dowPreset: 'auto_ets',
    peakDays: ['Saturday', 'Tuesday'],
    monthlyManualDeltas: { Jul: 3, Aug: 4, Nov: 6, Dec: 10 },
    storeOverrides: {},
    isCommitted: false,
    tags: ['Strategic', 'FY2027', 'Growth'],
  },
  {
    id: 'session-2025-actuals',
    year: 2025,
    name: '2025 Final Financial Baseline (Audited)',
    description: 'Audited historical commitments: $139,135,449.81 actual sales without taxes for FY 2025.',
    author: 'finance.lead@company.com',
    lastUpdated: '2025-12-28T16:00:00.000Z',
    forecastRunTimestamp: '08/18/2026 1:28:11pm CDT',
    totalPlannedSales: TOTAL_NETWORK_BASELINE_SALES,
    selectedStoreId: 'ALL',
    dowWeights: { ...DATABRICKS_ML_RAW_WEIGHTS },
    dowPreset: 'ml_actuals',
    peakDays: ['Saturday', 'Tuesday'],
    monthlyManualDeltas: {},
    storeOverrides: {},
    isCommitted: true,
    tags: ['Audited', 'FY2025', 'Baseline'],
  },
  {
    id: 'session-2024-historical',
    year: 2024,
    name: '2024 Historical Actuals (Audited)',
    description: 'Prior year audited financial performance and baseline operating results across all active stores.',
    author: 'finance.lead@company.com',
    lastUpdated: '2024-12-20T11:20:00.000Z',
    forecastRunTimestamp: '2024-12-20 11:00:00 UTC (Serverless SQL - 1.8s)',
    totalPlannedSales: Math.round(TOTAL_NETWORK_BASELINE_SALES * 0.935),
    selectedStoreId: 'ALL',
    dowWeights: { ...DATABRICKS_ML_RAW_WEIGHTS },
    dowPreset: 'ml_actuals',
    peakDays: ['Saturday', 'Tuesday'],
    monthlyManualDeltas: {},
    storeOverrides: {},
    isCommitted: true,
    tags: ['Historical', 'FY2024', 'Audited'],
  },
];

export function getStoredSessions(): PlanningSession[] {
  try {
    const raw = localStorage.getItem(SESSIONS_STORAGE_KEY);
    if (!raw) return INITIAL_SESSIONS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_SESSIONS;
  } catch (e) {
    console.error('Failed to parse stored sessions', e);
    return INITIAL_SESSIONS;
  }
}

export function saveSessionsToStorage(sessions: PlanningSession[]): void {
  try {
    localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
  } catch (e) {
    console.error('Failed to save sessions to storage', e);
  }
}

export function downloadSessionAsJson(session: PlanningSession): void {
  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(session, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  const cleanName = session.name.replace(/[^a-zA-Z0-9_-]/g, '_');
  downloadAnchor.setAttribute('download', `${cleanName}_parameters_${session.year}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}
