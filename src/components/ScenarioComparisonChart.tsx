import React, { useState, useMemo } from 'react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';
import { 
  TrendingUp, 
  Calendar, 
  Layers, 
  Eye, 
  EyeOff, 
  Sparkles, 
  CheckSquare, 
  Square,
  BarChart3,
  Scale
} from 'lucide-react';
import { PlanningSession } from '../types';
import { TOTAL_NETWORK_BASELINE_SALES } from '../data/storesData';
import { computeMonthlyCalendarAllocations, MONTH_NAMES } from '../utils/dowEngine';

interface ScenarioComparisonChartProps {
  sessions: PlanningSession[];
  currentSession: PlanningSession;
  onSelectYear: (year: number) => void;
}

const SCENARIO_COLORS: Record<string, { stroke: string; fill: string; dot: string }> = {
  '2027': { stroke: '#8b5cf6', fill: '#ede9fe', dot: '#7c3aed' }, // Purple
  '2026': { stroke: '#4f46e5', fill: '#e0e7ff', dot: '#4338ca' }, // Indigo
  '2025': { stroke: '#059669', fill: '#d1fae5', dot: '#047857' }, // Emerald
  '2024': { stroke: '#d97706', fill: '#fef3c7', dot: '#b45309' }, // Amber
  '2023': { stroke: '#64748b', fill: '#f1f5f9', dot: '#475569' }, // Slate
};

export const ScenarioComparisonChart: React.FC<ScenarioComparisonChartProps> = ({
  sessions,
  currentSession,
  onSelectYear,
}) => {
  // Available distinct years sorted descending (e.g. 2027, 2026, 2025, 2024)
  const availableYears = useMemo<number[]>(() => {
    const rawYears: number[] = sessions.map(s => Number(s.year));
    const yearSet = new Set<number>(rawYears);
    // Ensure at least 2024, 2025, 2026, 2027 exist
    [2027, 2026, 2025, 2024].forEach(y => yearSet.add(y));
    return Array.from(yearSet).sort((a: number, b: number) => b - a);
  }, [sessions]);

  // Which years are currently checked/visible in the line chart (Default: 2026, 2025, 2024)
  const [activeYears, setActiveYears] = useState<number[]>([2026, 2025, 2024]);
  const [viewMetric, setViewMetric] = useState<'sales' | 'pct'>('sales');

  const toggleYear = (year: number) => {
    setActiveYears(prev => {
      if (prev.includes(year)) {
        if (prev.length === 1) return prev; // Keep at least one checked
        return prev.filter(y => y !== year);
      } else {
        return [...prev, year].sort((a, b) => b - a);
      }
    });
  };

  // Build monthly data for each active year scenario
  const chartData = useMemo(() => {
    return MONTH_NAMES.map((monthName, mIdx) => {
      const dataPoint: Record<string, any> = {
        month: monthName,
        monthIndex: mIdx + 1,
      };

      availableYears.forEach(year => {
        // Find best matching session for this year (or current session if year matches)
        let s = sessions.find(item => item.year === year);
        if (currentSession.year === year) {
          s = currentSession;
        }

        if (s) {
          const alloc = computeMonthlyCalendarAllocations(
            s.year,
            s.dowWeights,
            s.totalPlannedSales,
            s.monthlyManualDeltas
          );
          const monthAlloc = alloc.monthlyAllocations[mIdx];
          dataPoint[`plan_${year}`] = monthAlloc.plannedSales;
          dataPoint[`pct_${year}`] = monthAlloc.pctOfAnnual;
        } else {
          // Fallback approximate baseline for any year
          const defaultAnnual = TOTAL_NETWORK_BASELINE_SALES * (1 + (year - 2025) * 0.04);
          dataPoint[`plan_${year}`] = Math.round(defaultAnnual / 12);
          dataPoint[`pct_${year}`] = 8.33;
        }
      });

      return dataPoint;
    });
  }, [sessions, currentSession, availableYears]);

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 lg:p-5 space-y-4">
      
      {/* Header & Year Switcher Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-violet-50 text-violet-600 border border-violet-100">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              Multi-Year Scenario & Historical Plan Comparison
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-violet-100 text-violet-800">
                FY {currentSession.year} Active
              </span>
            </h2>
            <p className="text-xs text-slate-500">
              Interactive comparative forecast modeling across fiscal years (2024, 2025, 2026, 2027+).
            </p>
          </div>
        </div>

        {/* Year Dropdown & Metric Mode */}
        <div className="flex items-center gap-2 flex-wrap">
          
          {/* Active Planning Year Dropdown */}
          <div className="flex items-center gap-1.5 bg-slate-50 rounded-lg px-2.5 py-1 text-xs border border-slate-200">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <span className="text-slate-600 font-medium">Planning Year:</span>
            <select
              id="select-planning-year"
              value={currentSession.year}
              onChange={e => onSelectYear(Number(e.target.value))}
              className="font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-300 focus:outline-none focus:ring-2 focus:ring-violet-500 text-xs cursor-pointer"
            >
              {availableYears.map(y => (
                <option key={y} value={y}>
                  FY {y} {y === 2026 ? '(Current Plan)' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Metric Toggle */}
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs font-semibold">
            <button
              onClick={() => setViewMetric('sales')}
              className={`px-2.5 py-1 rounded-md transition ${
                viewMetric === 'sales'
                  ? 'bg-white text-indigo-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Monthly Sales ($)
            </button>
            <button
              onClick={() => setViewMetric('pct')}
              className={`px-2.5 py-1 rounded-md transition ${
                viewMetric === 'pct'
                  ? 'bg-white text-indigo-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              % of Annual (Row 2)
            </button>
          </div>

        </div>
      </div>

      {/* Interactive Legend: Click / Check to Toggle Each Year Scenario */}
      <div className="bg-slate-50/80 rounded-xl p-3 border border-slate-200/80 flex flex-wrap items-center justify-between gap-2.5">
        <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
          <Layers className="w-4 h-4 text-violet-600" />
          <span>Interactive Scenario Legend (Click to Check / Uncheck Years):</span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {availableYears.map(year => {
            const isChecked = activeYears.includes(year);
            const colorConfig = SCENARIO_COLORS[year.toString()] || { stroke: '#475569', fill: '#f8fafc', dot: '#334155' };
            const isCurrent = currentSession.year === year;

            return (
              <button
                key={year}
                onClick={() => toggleYear(year)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer border ${
                  isChecked
                    ? 'bg-white text-slate-900 shadow-2xs border-slate-300 ring-1 ring-slate-200'
                    : 'bg-slate-100 text-slate-400 border-transparent opacity-60 hover:opacity-100'
                }`}
                title={`Toggle FY ${year} line in comparison chart`}
              >
                {isChecked ? (
                  <CheckSquare className="w-3.5 h-3.5 text-indigo-600" />
                ) : (
                  <Square className="w-3.5 h-3.5 text-slate-400" />
                )}
                
                <span
                  className="w-2.5 h-2.5 rounded-full inline-block"
                  style={{ backgroundColor: colorConfig.stroke }}
                />
                
                <span>FY {year}</span>
                {isCurrent && (
                  <span className="text-[10px] bg-violet-100 text-violet-800 px-1 rounded font-normal">
                    Active
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Recharts Multi-Line Comparison Graph */}
      <div className="h-72 w-full pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            
            <XAxis 
              dataKey="month" 
              tick={{ fill: '#64748b', fontSize: 12 }} 
              stroke="#cbd5e1"
            />
            
            <YAxis 
              tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'monospace' }} 
              stroke="#cbd5e1"
              tickFormatter={(val) => {
                if (viewMetric === 'sales') {
                  return `$${(val / 1_000_000).toFixed(1)}M`;
                }
                return `${val.toFixed(1)}%`;
              }}
            />
            
            <Tooltip
              content={({ active, payload, label }) => {
                if (active && payload && payload.length) {
                  return (
                    <div className="bg-slate-900 text-white rounded-xl shadow-xl p-3 border border-slate-700 text-xs space-y-1.5">
                      <div className="font-bold text-slate-200 border-b border-slate-700 pb-1 flex justify-between gap-4">
                        <span>{label} Forecast Comparison</span>
                        <span className="text-slate-400">{viewMetric === 'sales' ? 'Monthly Target' : '% of Annual'}</span>
                      </div>
                      <div className="space-y-1 font-mono">
                        {payload.map((entry: any) => {
                          const year = entry.dataKey.split('_')[1];
                          return (
                            <div key={entry.dataKey} className="flex items-center justify-between gap-4">
                              <span className="flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }}></span>
                                <span className="font-sans text-slate-300">FY {year}:</span>
                              </span>
                              <span className="font-bold text-white">
                                {viewMetric === 'sales' 
                                  ? `$${Number(entry.value).toLocaleString()}` 
                                  : `${Number(entry.value).toFixed(2)}%`}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />

            {/* Render a Line for each checked active year */}
            {availableYears.map(year => {
              if (!activeYears.includes(year)) return null;
              const colorConfig = SCENARIO_COLORS[year.toString()] || { stroke: '#475569', fill: '#f8fafc', dot: '#334155' };
              const dataKey = viewMetric === 'sales' ? `plan_${year}` : `pct_${year}`;
              const isCurrent = currentSession.year === year;

              return (
                <Line
                  key={year}
                  type="monotone"
                  dataKey={dataKey}
                  name={`FY ${year} Plan`}
                  stroke={colorConfig.stroke}
                  strokeWidth={isCurrent ? 3.5 : 2}
                  strokeDasharray={year < 2025 ? '4 4' : undefined}
                  dot={{ r: isCurrent ? 4 : 3, fill: colorConfig.dot, strokeWidth: 1.5, stroke: '#ffffff' }}
                  activeDot={{ r: 6, strokeWidth: 2 }}
                />
              );
            })}
          </LineChart>
        </ResponsiveContainer>
      </div>

    </div>
  );
};
