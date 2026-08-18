import React from 'react';
import { Table, ArrowUpDown, Calendar, Eye, Sparkles, Percent } from 'lucide-react';
import { MonthAllocation } from '../types';

interface MonthlyAllocationTableProps {
  allocations: MonthAllocation[];
  year: number;
  monthlyManualDeltas: Record<string, number>;
  onUpdateMonthDelta: (monthName: string, deltaPct: number) => void;
  onResetMonthlyDeltas: () => void;
  onOpenDailyPreview: (monthName?: string) => void;
  totalPlannedSales: number;
  totalBaseSales: number;
}

export const MonthlyAllocationTable: React.FC<MonthlyAllocationTableProps> = ({
  allocations,
  year,
  monthlyManualDeltas,
  onUpdateMonthDelta,
  onResetMonthlyDeltas,
  onOpenDailyPreview,
  totalPlannedSales,
  totalBaseSales,
}) => {
  const annualAllocationSum = allocations.reduce((acc, m) => acc + m.pctOfAnnual, 0);

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 lg:p-5 space-y-4">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-purple-50 text-purple-600 border border-purple-100">
            <Table className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              Monthly Planning Matrix & DOW % Allocation
            </h2>
            <p className="text-xs text-slate-500">
              Evaluates exact calendar composition for FY {year} (e.g. months with 5 Saturdays). Matches Excel Row 2.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onResetMonthlyDeltas}
            className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg border border-slate-200 transition"
          >
            Reset Month Tweaks
          </button>
          
          <button
            onClick={() => onOpenDailyPreview()}
            className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-200 transition active:scale-95"
          >
            <Eye className="w-3.5 h-3.5" />
            Inspect Daily Breakdown (~23k Rows)
          </button>
        </div>
      </div>

      {/* Main 12-Month Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            {/* Row 1: Headers */}
            <tr className="bg-slate-900 text-white font-semibold border-b border-slate-800">
              <th className="p-2.5 sticky left-0 bg-slate-900 z-10">Metric / Store View</th>
              {allocations.map(m => (
                <th key={m.monthName} className="p-2.5 text-center min-w-[76px]">
                  <div>{m.monthName}</div>
                  <div className="text-[10px] font-normal text-slate-400 font-mono">
                    {m.daysInMonth} days
                  </div>
                </th>
              ))}
              <th className="p-2.5 text-right bg-slate-950 min-w-[100px]">Full Year Total</th>
            </tr>

            {/* Row 2: EXCEL ROW 2 HIGHLIGHT - Monthly % of Annual Total */}
            <tr className="bg-slate-100 text-slate-900 border-b-2 border-slate-300 font-bold">
              <td className="p-2.5 sticky left-0 bg-slate-100 z-10 flex items-center gap-1.5">
                <Percent className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span>CALENDAR DOW % OF ANNUAL</span>
              </td>
              {allocations.map(m => (
                <td key={m.monthName} className="p-2.5 text-center font-mono text-indigo-700 bg-indigo-50/50">
                  {m.pctOfAnnual.toFixed(2)}%
                </td>
              ))}
              <td className="p-2.5 text-right font-mono text-indigo-900 bg-indigo-100/60 font-extrabold">
                {annualAllocationSum.toFixed(1)}%
              </td>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 font-mono">
            
            {/* Planned Committed Sales */}
            <tr className="hover:bg-slate-50/80 transition">
              <td className="p-2.5 font-sans font-bold text-slate-800 sticky left-0 bg-white z-10">
                Planned Sales ($)
              </td>
              {allocations.map(m => (
                <td key={m.monthName} className="p-2.5 text-center font-bold text-indigo-700">
                  ${m.plannedSales.toLocaleString()}
                </td>
              ))}
              <td className="p-2.5 text-right font-bold text-indigo-950 bg-slate-50">
                ${totalPlannedSales.toLocaleString()}
              </td>
            </tr>

            {/* Baseline ML Forecast */}
            <tr className="hover:bg-slate-50/80 transition text-slate-600">
              <td className="p-2.5 font-sans font-medium sticky left-0 bg-white z-10">
                ML Baseline Forecast ($)
              </td>
              {allocations.map(m => (
                <td key={m.monthName} className="p-2.5 text-center">
                  ${m.baseSales.toLocaleString()}
                </td>
              ))}
              <td className="p-2.5 text-right font-semibold text-slate-700 bg-slate-50">
                ${totalBaseSales.toLocaleString()}
              </td>
            </tr>

            {/* Variance */}
            <tr className="hover:bg-slate-50/80 transition">
              <td className="p-2.5 font-sans font-medium text-slate-700 sticky left-0 bg-white z-10">
                Variance vs Base (%)
              </td>
              {allocations.map(m => {
                const isPos = m.variancePct >= 0;
                return (
                  <td key={m.monthName} className="p-2.5 text-center">
                    <span className={`px-1.5 py-0.5 rounded text-[11px] font-bold ${
                      isPos ? 'text-emerald-700 bg-emerald-50' : 'text-rose-700 bg-rose-50'
                    }`}>
                      {isPos ? '+' : ''}{m.variancePct.toFixed(1)}%
                    </span>
                  </td>
                );
              })}
              <td className="p-2.5 text-right font-bold text-slate-800 bg-slate-50">
                {totalBaseSales > 0 ? (
                  `${((totalPlannedSales - totalBaseSales) / totalBaseSales * 100) >= 0 ? '+' : ''}${(((totalPlannedSales - totalBaseSales) / totalBaseSales) * 100).toFixed(1)}%`
                ) : '0.0%'}
              </td>
            </tr>

            {/* Manual Tweak Modifiers */}
            <tr className="bg-slate-50/80">
              <td className="p-2.5 font-sans font-semibold text-slate-700 sticky left-0 bg-slate-50 z-10">
                <div className="flex flex-col">
                  <span>Month Tweak (+/- %)</span>
                  <span className="text-[10px] text-slate-400 font-normal">Click & type %</span>
                </div>
              </td>
              {allocations.map(m => {
                const currentVal = monthlyManualDeltas[m.monthName] ?? 0;
                return (
                  <td key={m.monthName} className="p-2 text-center">
                    <div className="flex items-center justify-center gap-0.5">
                      <input
                        type="number"
                        value={currentVal === 0 ? '' : currentVal}
                        onChange={e => {
                          const val = e.target.value === '' ? 0 : parseFloat(e.target.value);
                          if (!isNaN(val)) {
                            onUpdateMonthDelta(m.monthName, val);
                          }
                        }}
                        step={1}
                        min={-50}
                        max={50}
                        className={`w-14 text-center py-1 text-xs font-mono font-bold rounded border transition focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                          currentVal !== 0
                            ? 'bg-indigo-50 border-indigo-300 text-indigo-800 ring-1 ring-indigo-200'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                        }`}
                        placeholder="0%"
                        title="Click to type custom % modifier"
                      />
                    </div>
                  </td>
                );
              })}
              <td className="p-2.5 text-right text-slate-400 font-sans text-[11px] bg-slate-100 font-medium">
                Auto-balanced
              </td>
            </tr>

          </tbody>
        </table>
      </div>

      {/* Footer explanation */}
      <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
        <Sparkles className="w-4 h-4 text-indigo-500 shrink-0" />
        <span>
          <strong>Row 2 Explanation:</strong> Displays how much of the annual forecast each month receives based on its calendar DOW composition (days-in-month × DOW weights). Each daily value disaggregates automatically down to the dollar.
        </span>
      </div>

    </div>
  );
};
