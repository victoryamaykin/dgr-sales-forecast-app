import React, { useState, useMemo } from 'react';
import { X, Search, Calendar, Filter, FileSpreadsheet, Download } from 'lucide-react';
import { DailyRecord, MonthAllocation, PlanningSession, Store } from '../types';
import { generateDailyRecords, MONTH_NAMES } from '../utils/dowEngine';

interface DailyPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: PlanningSession;
  stores: Store[];
  monthlyAllocations: MonthAllocation[];
  selectedStore: Store | null;
  onExportExcel: () => void;
}

export const DailyPreviewModal: React.FC<DailyPreviewModalProps> = ({
  isOpen,
  onClose,
  session,
  stores = [],
  monthlyAllocations,
  selectedStore,
  onExportExcel,
}) => {
  const [filterMonth, setFilterMonth] = useState<string>('ALL');
  const [filterStoreId, setFilterStoreId] = useState<string>(selectedStore ? selectedStore.id : 'ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 50;

  const targetStores = useMemo(() => {
    const storeList = stores || [];
    if (filterStoreId === 'ALL') {
      return selectedStore ? [selectedStore] : storeList.slice(0, 10); // preview sample of stores
    }
    const st = storeList.find(s => s.id === filterStoreId);
    return st ? [st] : storeList.slice(0, 5);
  }, [filterStoreId, selectedStore, stores]);

  const allDailyRecords = useMemo(() => {
    if (!isOpen) return [];
    return generateDailyRecords(
      session.year,
      session.dowWeights,
      targetStores,
      monthlyAllocations,
      session.storeOverrides
    );
  }, [isOpen, session, targetStores, monthlyAllocations]);

  const filteredRecords = useMemo(() => {
    return allDailyRecords.filter(r => {
      const matchMonth = filterMonth === 'ALL' || r.monthName === filterMonth;
      const matchSearch = searchQuery === '' || 
        r.storeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.dateStr.includes(searchQuery) ||
        r.dayOfWeek.toLowerCase().includes(searchQuery.toLowerCase());
      return matchMonth && matchSearch;
    });
  }, [allDailyRecords, filterMonth, searchQuery]);

  const paginatedRecords = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, page]);

  const totalPages = Math.ceil(filteredRecords.length / pageSize) || 1;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-indigo-600 text-white">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">
                Daily Calendar & DOW Disaggregation Drill-Down
              </h3>
              <p className="text-xs text-slate-400">
                Formula: Final Planned Daily Sales = Planned Monthly Sales × Recommended % of Month
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onExportExcel}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition active:scale-95 shadow-sm"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Download Full Excel
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filters Bar */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          
          {/* Month Filter */}
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-600">Month:</span>
            <select
              value={filterMonth}
              onChange={e => { setFilterMonth(e.target.value); setPage(1); }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-medium focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">All 12 Months</option>
              {MONTH_NAMES.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          {/* Store Scope */}
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-600">Store:</span>
            <select
              value={filterStoreId}
              onChange={e => { setFilterStoreId(e.target.value); setPage(1); }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-medium focus:ring-2 focus:ring-indigo-500 truncate"
            >
              <option value="ALL">Sample Stores (Top 10)</option>
              {stores.map(st => (
                <option key={st.id} value={st.id}>{st.name} ({st.id})</option>
              ))}
            </select>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search date, DOW..."
              value={searchQuery}
              onChange={e => { setSearchQuery(e.target.value); setPage(1); }}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

        </div>

        {/* Table Content */}
        <div className="flex-1 overflow-y-auto p-4">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-100 text-slate-700 font-semibold sticky top-0 border-b border-slate-200 z-10">
              <tr>
                <th className="p-2">Date</th>
                <th className="p-2">Day of Week</th>
                <th className="p-2">Store</th>
                <th className="p-2 text-right">Raw DOW Weight</th>
                <th className="p-2 text-right text-indigo-700 font-bold">Rec % of Month</th>
                <th className="p-2 text-right">Base Forecast</th>
                <th className="p-2 text-right text-indigo-900 font-extrabold">Final Planned Daily Sales</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {paginatedRecords.map((r, i) => {
                const activePeakDays = session.peakDays || ['Saturday', 'Tuesday'];
                const isPeak = activePeakDays.includes(r.dayOfWeek);
                return (
                  <tr key={`${r.storeId}-${r.dateStr}`} className={`hover:bg-slate-50 transition ${isPeak ? 'bg-amber-50/30' : ''}`}>
                    <td className="p-2 font-semibold text-slate-800 font-sans">{r.dateStr}</td>
                    <td className="p-2">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-sans font-medium inline-flex items-center gap-1 ${
                        isPeak ? 'bg-amber-100 text-amber-900 border border-amber-300 font-semibold' : 'bg-slate-100 text-slate-700'
                      }`}>
                        <span>{r.dayOfWeek}</span>
                        {isPeak && <span className="text-[9px] uppercase tracking-wider text-amber-700 font-bold">PEAK</span>}
                      </span>
                    </td>
                    <td className="p-2 font-sans text-slate-700">{r.storeName}</td>
                    <td className="p-2 text-right text-slate-500">{r.rawDOWWeight.toFixed(3)}</td>
                    <td className="p-2 text-right font-bold text-indigo-600">
                      {(r.recommendedPctOfMonth * 100).toFixed(4)}%
                    </td>
                    <td className="p-2 text-right text-slate-600">${r.baseForecastSales.toLocaleString()}</td>
                    <td className="p-2 text-right font-bold text-indigo-900">
                      ${r.plannedDailySales.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer Pagination */}
        <div className="p-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-600">
          <div>
            Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filteredRecords.length)} of {filteredRecords.length} records
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-2.5 py-1 rounded border border-slate-300 bg-white disabled:opacity-40"
            >
              Previous
            </button>
            <span className="font-medium">Page {page} of {totalPages}</span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-2.5 py-1 rounded border border-slate-300 bg-white disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
