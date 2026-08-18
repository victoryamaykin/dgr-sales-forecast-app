import React, { useState, useMemo } from 'react';
import { Building2, MapPin, User, Search, ChevronDown, Check, X, Store as StoreIcon } from 'lucide-react';
import { Store } from '../types';
import { TOTAL_NETWORK_BASELINE_SALES } from '../data/storesData';

interface StoreSelectorProps {
  stores: Store[];
  selectedStoreId: string;
  onSelectStore: (storeId: string) => void;
  networkPlannedSales: number;
}

export const StoreSelector: React.FC<StoreSelectorProps> = ({
  stores,
  selectedStoreId,
  onSelectStore,
  networkPlannedSales,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<string>('ALL');

  const regions = useMemo(() => {
    const set = new Set(stores.map(s => s.region));
    return ['ALL', ...Array.from(set)];
  }, [stores]);

  const filteredStores = useMemo(() => {
    return stores.filter(s => {
      const matchRegion = selectedRegion === 'ALL' || s.region === selectedRegion;
      const matchSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          s.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          s.manager.toLowerCase().includes(searchQuery.toLowerCase());
      return matchRegion && matchSearch;
    });
  }, [stores, searchQuery, selectedRegion]);

  const currentStore = useMemo(() => {
    if (selectedStoreId === 'ALL') return null;
    return stores.find(s => s.id === selectedStoreId) || null;
  }, [stores, selectedStoreId]);

  // Scaled store planned sales
  const currentStorePlannedSales = useMemo(() => {
    if (!currentStore) return networkPlannedSales;
    const share = currentStore.baseAnnualSales / TOTAL_NETWORK_BASELINE_SALES;
    return Math.round(networkPlannedSales * share);
  }, [currentStore, networkPlannedSales]);

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 relative">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        
        {/* Label & Active Selection */}
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-blue-50 text-blue-600 border border-blue-100">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Planning Scope / Store Selector
            </div>
            <div className="text-base font-bold text-slate-900 flex items-center gap-2">
              {currentStore ? (
                <>
                  <span>{currentStore.name}</span>
                  <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                    {currentStore.id}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full font-semibold bg-blue-100 text-blue-700">
                    {currentStore.tier}
                  </span>
                </>
              ) : (
                <>
                  <span>All {stores.length} Network Stores (Consolidated Fleet)</span>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    Enterprise Aggregation
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Action button to open selector */}
        <div className="flex items-center gap-2">
          {currentStore && (
            <button
              onClick={() => onSelectStore('ALL')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 border border-slate-200 transition"
              title="Reset to All Stores"
            >
              <X className="w-3.5 h-3.5" />
              View All ({stores.length})
            </button>
          )}

          <button
            id="btn-store-dropdown"
            onClick={() => setIsOpen(!isOpen)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 transition active:scale-95"
          >
            <span>{currentStore ? 'Change Store' : 'Select Specific Store'}</span>
            <ChevronDown className={`w-4 h-4 text-slate-600 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {/* Mini Details Strip */}
      <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div>
          <span className="text-slate-500 block">Baseline (FY 2025 Actuals without taxes):</span>
          <span className="font-semibold text-slate-800 font-mono">
            ${(currentStore ? currentStore.baseAnnualSales : TOTAL_NETWORK_BASELINE_SALES).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>
        <div>
          <span className="text-slate-500 block">Allocated Plan:</span>
          <span className="font-semibold text-indigo-600 font-mono">
            ${currentStorePlannedSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>
        <div>
          <span className="text-slate-500 block">Region / Market:</span>
          <span className="font-semibold text-slate-800">
            {currentStore ? `${currentStore.region}` : `Network (${regions.length - 1} Regions)`}
          </span>
        </div>
        <div>
          <span className="text-slate-500 block">{currentStore ? 'Avg Transaction / Items:' : 'Network Footprint:'}</span>
          <span className="font-semibold text-slate-800">
            {currentStore 
              ? `$${currentStore.avgTransaction?.toFixed(2) || '0.00'} • ${(currentStore.itemsSold || 0).toLocaleString()} items` 
              : `${stores.length} Active Stores (Excl. $0)`}
          </span>
        </div>
      </div>

      {/* Dropdown Popover */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 z-40 bg-white rounded-xl border border-slate-200 shadow-xl p-4 max-h-96 flex flex-col">
          
          {/* Search bar & Region Filters */}
          <div className="space-y-2 mb-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search store name, ID, or manager..."
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoFocus
              />
            </div>

            <div className="flex items-center gap-1.5 flex-wrap overflow-x-auto pb-1">
              {regions.map(r => (
                <button
                  key={r}
                  onClick={() => setSelectedRegion(r)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                    selectedRegion === r
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {r === 'ALL' ? `All Active Stores (${stores.length})` : r}
                </button>
              ))}
            </div>
          </div>

          {/* Store List */}
          <div className="overflow-y-auto space-y-1 flex-1 pr-1 divide-y divide-slate-100">
            {/* Consolidated All Option */}
            <div
              onClick={() => {
                onSelectStore('ALL');
                setIsOpen(false);
              }}
              className={`p-2.5 rounded-lg flex items-center justify-between cursor-pointer transition ${
                selectedStoreId === 'ALL' ? 'bg-blue-50 border border-blue-200' : 'hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-2">
                <StoreIcon className="w-4 h-4 text-emerald-600" />
                <div>
                  <div className="text-xs font-bold text-slate-900">All {stores.length} Active Stores (Consolidated Network)</div>
                  <div className="text-xs text-slate-500">Excludes locations with $0 sales without taxes</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs font-mono font-bold text-slate-800">
                  ${TOTAL_NETWORK_BASELINE_SALES.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                {selectedStoreId === 'ALL' && <Check className="w-4 h-4 text-blue-600 ml-auto" />}
              </div>
            </div>

            {filteredStores.map(st => {
              const isSelected = selectedStoreId === st.id;
              return (
                <div
                  key={st.id}
                  onClick={() => {
                    onSelectStore(st.id);
                    setIsOpen(false);
                  }}
                  className={`p-2 rounded-lg flex items-center justify-between cursor-pointer transition ${
                    isSelected ? 'bg-blue-50 border border-blue-200' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <div>
                      <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                        <span>{st.name}</span>
                        {st.tier && (
                          <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                            {st.tier}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {st.region} • {st.transactionCount ? `${st.transactionCount.toLocaleString()} txns` : ''} {st.avgTransaction ? `• Avg $${st.avgTransaction.toFixed(2)}` : ''} {st.donationCount ? `• ${st.donationCount.toLocaleString()} donations` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-mono font-bold text-slate-800">
                      ${st.baseAnnualSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-blue-600 ml-auto" />}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-2 pt-2 border-t border-slate-100 flex justify-between items-center text-xs text-slate-500">
            <span>Showing {filteredStores.length} of {stores.length} stores</span>
            <button
              onClick={() => setIsOpen(false)}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Close
            </button>
          </div>

        </div>
      )}
    </div>
  );
};
