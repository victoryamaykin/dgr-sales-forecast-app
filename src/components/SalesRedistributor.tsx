import React, { useState } from 'react';
import { DollarSign, TrendingUp, Sparkles, Sliders, ArrowRight, Settings2 } from 'lucide-react';
import { TOTAL_NETWORK_BASELINE_SALES } from '../data/storesData';

interface SalesRedistributorProps {
  totalPlannedSales: number;
  onUpdateTotalSales: (newTotal: number) => void;
  baseAnnualSales: number;
  isSingleStore: boolean;
  storeName?: string;
  sliderMaxLimit?: number;
  onUpdateSliderMaxLimit?: (newMax: number) => void;
}

export const SalesRedistributor: React.FC<SalesRedistributorProps> = ({
  totalPlannedSales,
  onUpdateTotalSales,
  baseAnnualSales,
  isSingleStore,
  storeName,
  sliderMaxLimit = 200_000_000,
  onUpdateSliderMaxLimit,
}) => {
  const [isEditingMax, setIsEditingMax] = useState(false);
  const [customMaxInput, setCustomMaxInput] = useState(sliderMaxLimit.toString());

  const minLimit = 0;
  const maxLimit = Math.max(sliderMaxLimit, totalPlannedSales, baseAnnualSales * 1.1);
  
  const varianceAmt = totalPlannedSales - baseAnnualSales;
  const variancePct = baseAnnualSales > 0 ? (varianceAmt / baseAnnualSales) * 100 : 0;

  const quickPresets = [
    { label: '-10%', multiplier: 0.90 },
    { label: '-5%', multiplier: 0.95 },
    { label: 'Baseline ($139.1M)', multiplier: 1.00 },
    { label: '+4.2% (Auto ETS)', multiplier: 1.042 },
    { label: '+5%', multiplier: 1.05 },
    { label: '+8% (COO Plan)', multiplier: 1.08 },
    { label: '+15%', multiplier: 1.15 },
    { label: '$150M Goal', exactVal: 150_000_000 },
    { label: '$200M Cap', exactVal: 200_000_000 },
  ];

  const handleSaveCustomMax = () => {
    const val = Number(customMaxInput.replace(/[^0-9.]/g, ''));
    if (!isNaN(val) && val > 0 && onUpdateSliderMaxLimit) {
      onUpdateSliderMaxLimit(val);
      setIsEditingMax(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 lg:p-5">
      
      {/* Top Title & Explanation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Planned Total Sales Commitment & Auto-Redistribution
            </h2>
            <p className="text-xs text-slate-500">
              {isSingleStore
                ? `Scaling ${storeName} targets; automatically propagates across 12 calendar months & daily weights.`
                : 'Adjusting total network sales; auto-redistributes across all active stores, 12 months, and daily DOW curves.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Custom User Max Limit Indicator / Input */}
          <div className="flex items-center gap-1.5 bg-slate-100 rounded-lg px-2.5 py-1 text-xs border border-slate-200">
            <span className="text-slate-500 font-medium">Max Limit:</span>
            {isEditingMax ? (
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  value={customMaxInput}
                  onChange={e => setCustomMaxInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSaveCustomMax()}
                  className="w-24 px-1 py-0.5 text-xs font-mono font-bold bg-white border border-indigo-400 rounded focus:outline-none"
                  autoFocus
                />
                <button
                  onClick={handleSaveCustomMax}
                  className="px-1.5 py-0.5 bg-indigo-600 text-white rounded text-[11px] font-semibold"
                >
                  Set
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setCustomMaxInput(sliderMaxLimit.toString());
                  setIsEditingMax(true);
                }}
                className="font-mono font-bold text-indigo-700 hover:text-indigo-900 underline decoration-dotted flex items-center gap-1"
                title="Click to change slider maximum limit (Default: $200 Million)"
              >
                ${(sliderMaxLimit / 1_000_000).toLocaleString(undefined, { maximumFractionDigits: 1 })}M
                <Settings2 className="w-3 h-3 text-slate-400" />
              </button>
            )}
          </div>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100 self-start sm:self-auto">
            <Sparkles className="w-3.5 h-3.5" />
            Auto-Disaggregation
          </div>
        </div>
      </div>

      {/* Main Controls Grid */}
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        
        {/* Left: Interactive Slider & Input (8 Cols) */}
        <div className="lg:col-span-8 space-y-4">
          
          <div className="flex items-center justify-between gap-4">
            <label className="text-xs font-semibold text-slate-700">
              Total Planned Sales Target:
            </label>
            <div className="relative w-56">
              <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-400 font-semibold text-sm">
                $
              </div>
              <input
                id="input-total-planned-sales"
                type="number"
                value={totalPlannedSales}
                onChange={e => {
                  const val = Number(e.target.value);
                  if (!isNaN(val) && val >= 0) {
                    onUpdateTotalSales(val);
                  }
                }}
                step={50000}
                className="w-full pl-6 pr-2.5 py-1.5 text-sm font-bold font-mono text-indigo-900 bg-slate-50 rounded-lg border border-slate-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-right"
              />
            </div>
          </div>

          {/* Large Slider */}
          <div className="space-y-1.5">
            <input
              id="slider-total-planned-sales"
              type="range"
              min={minLimit}
              max={maxLimit}
              step={maxLimit > 50_000_000 ? 100_000 : 25_000}
              value={totalPlannedSales}
              onChange={e => onUpdateTotalSales(Number(e.target.value))}
              className="w-full h-2.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 focus:outline-none"
            />
            <div className="flex justify-between text-[11px] font-mono text-slate-400 px-0.5">
              <span>Min: $0</span>
              <span className="text-slate-600 font-semibold">Baseline: ${(baseAnnualSales / 1_000_000).toFixed(2)}M</span>
              <span className="text-indigo-600 font-semibold">
                Max User Input: ${(maxLimit / 1_000_000).toFixed(1)}M
              </span>
            </div>
          </div>

          {/* Quick Target Preset Chips */}
          <div className="flex items-center gap-1.5 flex-wrap pt-1">
            <span className="text-[11px] font-medium text-slate-500 mr-1">Quick Targets:</span>
            {quickPresets.map(p => {
              const targetVal = p.exactVal !== undefined 
                ? p.exactVal 
                : Math.round(baseAnnualSales * (p.multiplier || 1));
              const isActive = Math.abs(totalPlannedSales - targetVal) < 1000;
              return (
                <button
                  key={p.label}
                  onClick={() => onUpdateTotalSales(targetVal)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm ring-2 ring-indigo-300'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

        </div>

        {/* Right: Real-time Variance Card (4 Cols) */}
        <div className="lg:col-span-4 bg-slate-50 rounded-xl border border-slate-200/80 p-3.5 space-y-2.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Commitment Summary
          </div>
          
          <div className="space-y-1.5 font-mono text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Baseline Sales (actual sales without taxes FY 2025):</span>
              <span className="font-semibold text-slate-800">
                ${baseAnnualSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between text-indigo-700">
              <span>Target Plan:</span>
              <span className="font-bold">
                ${totalPlannedSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between pt-1 border-t border-slate-200">
              <span className="text-slate-600">Net Variance:</span>
              <span className={`font-bold ${varianceAmt >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {varianceAmt >= 0 ? '+' : ''}${varianceAmt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ({variancePct >= 0 ? '+' : ''}{variancePct.toFixed(2)}%)
              </span>
            </div>
          </div>

          <div className="text-[11px] text-slate-500 bg-white p-2 rounded-lg border border-slate-200/60 leading-relaxed">
            <span className="font-semibold text-slate-700">Baseline Definition:</span> Baseline represents the audited FY 2025 actual sales without taxes ($139,135,449.81) across all active stores.
          </div>
        </div>

      </div>

    </div>
  );
};
