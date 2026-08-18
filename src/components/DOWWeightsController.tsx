import React from 'react';
import { Calendar, HelpCircle, RotateCcw, Check, Sparkles, Scale, Info, Flame, TrendingUp } from 'lucide-react';
import { DayOfWeek, DOWWeights } from '../types';
import { 
  DAYS_OF_WEEK_ORDER, 
  AUTO_ETS_FORECAST_RAW_WEIGHTS, 
  DATABRICKS_ML_RAW_WEIGHTS, 
  buildDOWComparison, 
  getNormalizedDOWPercentages 
} from '../utils/dowEngine';

interface DOWWeightsControllerProps {
  dowWeights: DOWWeights;
  onUpdateDOWWeights: (newWeights: DOWWeights, presetName: 'auto_ets' | 'ml_actuals' | 'coo_custom') => void;
  activePreset: 'auto_ets' | 'ml_actuals' | 'coo_custom';
  peakDays?: DayOfWeek[];
  onTogglePeakDay?: (day: DayOfWeek) => void;
}

export const DOWWeightsController: React.FC<DOWWeightsControllerProps> = ({
  dowWeights,
  onUpdateDOWWeights,
  activePreset,
  peakDays = ['Saturday', 'Tuesday'],
  onTogglePeakDay,
}) => {
  const comparisonRows = buildDOWComparison(dowWeights);
  const normalizedPercentages = getNormalizedDOWPercentages(dowWeights);

  const handleSingleDayChange = (day: DayOfWeek, value: number) => {
    const updated = {
      ...dowWeights,
      [day]: Math.max(0.01, Number(value)),
    };
    onUpdateDOWWeights(updated, 'coo_custom');
  };

  const applyPreset = (preset: 'auto_ets' | 'ml_actuals' | 'weekend_heavy' | 'weekday_heavy') => {
    if (preset === 'auto_ets') {
      onUpdateDOWWeights({ ...AUTO_ETS_FORECAST_RAW_WEIGHTS }, 'auto_ets');
    } else if (preset === 'ml_actuals') {
      onUpdateDOWWeights({ ...DATABRICKS_ML_RAW_WEIGHTS }, 'ml_actuals');
    } else if (preset === 'weekend_heavy') {
      onUpdateDOWWeights({
        Monday: 0.23,
        Tuesday: 0.21,
        Wednesday: 0.21,
        Thursday: 0.25,
        Friday: 0.34,
        Saturday: 0.45,
        Sunday: 0.22,
      }, 'coo_custom');
    } else if (preset === 'weekday_heavy') {
      onUpdateDOWWeights({
        Monday: 0.32,
        Tuesday: 0.30,
        Wednesday: 0.29,
        Thursday: 0.30,
        Friday: 0.28,
        Saturday: 0.26,
        Sunday: 0.19,
      }, 'coo_custom');
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 lg:p-5 space-y-4">
      
      {/* Header & Presets */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              Weekly Standard Day-of-Week (DOW) % Weights
              <span className="text-xs font-normal text-slate-500 hidden md:inline">
                (COO Customizable)
              </span>
            </h2>
            <p className="text-xs text-slate-500">
              Adjust standard daily proportions & toggle Peak Days (Default: Saturday & Tuesday). Normalizes to 100%.
            </p>
          </div>
        </div>

        {/* Preset Switcher Pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => applyPreset('auto_ets')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition ${
              activePreset === 'auto_ets'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
            title="Auto ETS statistical forecast model weights"
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Auto ETS Forecast (Default)</span>
          </button>

          <button
            onClick={() => applyPreset('ml_actuals')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
              activePreset === 'ml_actuals'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
            title="Weights derived from Databricks ML forecast & actual gold tables"
          >
            Databricks ML Actuals
          </button>

          <button
            onClick={() => applyPreset('weekend_heavy')}
            className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
            title="Boost Friday & Saturday for omnichannel weekend pushes"
          >
            Weekend Heavy (+3%)
          </button>
        </div>
      </div>

      {/* 7 Day Sliders Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
        {DAYS_OF_WEEK_ORDER.map(day => {
          const rawWeight = dowWeights[day];
          const normPct = normalizedPercentages[day];
          const isPeak = peakDays.includes(day);

          return (
            <div
              key={day}
              className={`p-3 rounded-xl border transition relative flex flex-col justify-between ${
                isPeak 
                  ? 'bg-amber-50/60 border-amber-300 ring-1 ring-amber-200 shadow-2xs' 
                  : 'bg-slate-50 border-slate-200/80 hover:border-slate-300'
              }`}
            >
              {/* Day Header & Peak Toggle Badge */}
              <div className="flex justify-between items-center mb-1">
                <div className="flex items-center gap-1.5">
                  <span className={`text-xs font-bold ${isPeak ? 'text-amber-950' : 'text-slate-800'}`}>
                    {day.slice(0, 3)}
                  </span>
                  {isPeak && (
                    <Flame className="w-3.5 h-3.5 text-amber-600 fill-amber-500 animate-pulse" />
                  )}
                </div>
                
                <span className="text-xs font-mono font-bold text-indigo-700 bg-white px-1.5 py-0.5 rounded border border-slate-200 shadow-2xs">
                  {normPct.toFixed(2)}%
                </span>
              </div>

              {/* Slider */}
              <input
                type="range"
                min="0.10"
                max="0.60"
                step="0.01"
                value={rawWeight}
                onChange={e => handleSingleDayChange(day, parseFloat(e.target.value))}
                className={`w-full h-2 rounded-lg appearance-none cursor-pointer focus:outline-none my-1.5 ${
                  isPeak ? 'bg-amber-200 accent-amber-600' : 'bg-slate-200 accent-emerald-600'
                }`}
              />

              {/* Direct Click & Type Input */}
              <div className="mt-1 space-y-1.5">
                <div className="flex items-center justify-between gap-1 text-[11px]">
                  <span className="text-slate-500 font-medium">Weight:</span>
                  <div className="relative w-16">
                    <input
                      type="number"
                      min="0.01"
                      max="1.00"
                      step="0.01"
                      value={rawWeight}
                      onChange={e => {
                        const val = parseFloat(e.target.value);
                        if (!isNaN(val) && val >= 0) {
                          handleSingleDayChange(day, val);
                        }
                      }}
                      className={`w-full text-right px-1.5 py-0.5 font-mono text-xs font-bold rounded border focus:outline-none ${
                        isPeak 
                          ? 'bg-amber-50/80 border-amber-300 text-amber-900 focus:ring-1 focus:ring-amber-500' 
                          : 'bg-white border-slate-300 text-slate-800 focus:ring-1 focus:ring-emerald-500'
                      }`}
                      title="Click and type your preferred weight"
                    />
                  </div>
                </div>

                {/* Peak Day On/Off Toggle Button */}
                <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                  <button
                    type="button"
                    onClick={() => onTogglePeakDay && onTogglePeakDay(day)}
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold transition active:scale-95 ${
                      isPeak
                        ? 'bg-amber-500 text-white hover:bg-amber-600 shadow-2xs'
                        : 'bg-slate-200/70 text-slate-600 hover:bg-slate-300 hover:text-slate-800'
                    }`}
                    title={`Click to turn ${isPeak ? 'off' : 'on'} peak day status for ${day}`}
                  >
                    <Flame className={`w-2.5 h-2.5 ${isPeak ? 'fill-white' : 'text-slate-400'}`} />
                    <span>{isPeak ? 'Peak ON' : 'Peak OFF'}</span>
                  </button>

                  <span className="text-[10px] font-mono text-slate-500">
                    {normPct.toFixed(1)}%
                  </span>
                </div>

              </div>
            </div>
          );
        })}
      </div>

      {/* DOW Weights Comparison & Audit Table */}
      <div className="bg-slate-900 text-slate-200 rounded-xl p-3.5 border border-slate-800 space-y-2">
        <div className="flex items-center justify-between">
          <div className="text-xs font-semibold flex items-center gap-1.5 text-slate-300">
            <Scale className="w-3.5 h-3.5 text-emerald-400" />
            <span>Day-of-Week % Comparison: Auto ETS Forecast Baseline vs Databricks Actuals vs COO Plan</span>
          </div>
          <span className="text-[11px] text-slate-400">
            Sum: <strong>100.00%</strong>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-[11px]">
                <th className="pb-1.5 font-medium">Day</th>
                <th className="pb-1.5 font-medium text-right text-indigo-300 font-semibold">Auto ETS Forecast %</th>
                <th className="pb-1.5 font-medium text-right">Databricks Actuals / ML %</th>
                <th className="pb-1.5 font-medium text-right text-emerald-400 font-semibold">COO Adjusted %</th>
                <th className="pb-1.5 font-medium text-right">Diff vs Auto ETS</th>
                <th className="pb-1.5 font-medium text-right">Diff vs Actual</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
              {comparisonRows.map(c => {
                const diffETS = c.diffFromAutoETS;
                const diffAct = c.diffFromActual;
                return (
                  <tr key={c.day} className="hover:bg-slate-800/40 transition">
                    <td className="py-1 font-sans text-slate-200 font-medium">{c.day}</td>
                    <td className="py-1 text-right text-indigo-300 font-semibold">{c.autoETSRelativePct.toFixed(2)}%</td>
                    <td className="py-1 text-right text-slate-400">{c.actualRelativePct.toFixed(2)}%</td>
                    <td className="py-1 text-right text-emerald-300 font-bold">{c.cooAdjustedPct.toFixed(2)}%</td>
                    <td className={`py-1 text-right font-semibold ${
                      Math.abs(diffETS) < 0.05 ? 'text-slate-500' : diffETS > 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}>
                      {diffETS >= 0 ? '+' : ''}{diffETS.toFixed(2)}%
                    </td>
                    <td className={`py-1 text-right font-semibold ${
                      Math.abs(diffAct) < 0.05 ? 'text-slate-500' : diffAct > 0 ? 'text-sky-400' : 'text-amber-400'
                    }`}>
                      {diffAct >= 0 ? '+' : ''}{diffAct.toFixed(2)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
