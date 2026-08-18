import React, { useState, useMemo, useCallback } from 'react';
import { 
  DayOfWeek,
  DOWWeights, 
  MonthAllocation, 
  PlanningSession, 
  Store 
} from './types';
import { STORES_DATA, TOTAL_NETWORK_BASELINE_SALES } from './data/storesData';
import { 
  computeMonthlyCalendarAllocations, 
  AUTO_ETS_FORECAST_RAW_WEIGHTS,
  DATABRICKS_ML_RAW_WEIGHTS 
} from './utils/dowEngine';
import { 
  getStoredSessions, 
  saveSessionsToStorage, 
  downloadSessionAsJson, 
  INITIAL_SESSIONS 
} from './utils/sessionStorage';
import { exportPlanningWorkbookToExcel } from './utils/excelExport';

import { Header } from './components/Header';
import { StoreSelector } from './components/StoreSelector';
import { SalesRedistributor } from './components/SalesRedistributor';
import { DOWWeightsController } from './components/DOWWeightsController';
import { MonthlyAllocationTable } from './components/MonthlyAllocationTable';
import { ScenarioComparisonChart } from './components/ScenarioComparisonChart';
import { DailyPreviewModal } from './components/DailyPreviewModal';
import { SessionsRightDrawer } from './components/SessionsRightDrawer';
import { JsonImportModal } from './components/JsonImportModal';
import { CommitModal } from './components/CommitModal';

export default function App() {
  // 1. Session Storage State
  const [sessions, setSessions] = useState<PlanningSession[]>(getStoredSessions);
  const [currentSessionId, setCurrentSessionId] = useState<string>(sessions[0]?.id || 'session-2026-auto-ets');

  const currentSession = useMemo(() => {
    return sessions.find(s => s.id === currentSessionId) || sessions[0] || INITIAL_SESSIONS[0];
  }, [sessions, currentSessionId]);

  // 2. Active Working State (tied to currentSession)
  const [selectedStoreId, setSelectedStoreId] = useState<string>(currentSession.selectedStoreId || 'ALL');
  const [totalPlannedSales, setTotalPlannedSales] = useState<number>(currentSession.totalPlannedSales);
  const [sliderMaxLimit, setSliderMaxLimit] = useState<number>(200_000_000); // User input max, default $200M
  const [dowWeights, setDOWWeights] = useState<DOWWeights>(currentSession.dowWeights);
  const [dowPreset, setDOWPreset] = useState<'auto_ets' | 'ml_actuals' | 'coo_custom'>(currentSession.dowPreset);
  const [peakDays, setPeakDays] = useState<DayOfWeek[]>(currentSession.peakDays || ['Saturday', 'Tuesday']);
  const [monthlyManualDeltas, setMonthlyManualDeltas] = useState<Record<string, number>>(currentSession.monthlyManualDeltas || {});
  const [forecastRunTimestamp, setForecastRunTimestamp] = useState<string>(currentSession.forecastRunTimestamp);
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // 3. Modals & Drawers State
  const [isDailyPreviewOpen, setIsDailyPreviewOpen] = useState(false);
  const [isSessionsDrawerOpen, setIsSessionsDrawerOpen] = useState(false);
  const [isJsonImportOpen, setIsJsonImportOpen] = useState(false);
  const [isCommitModalOpen, setIsCommitModalOpen] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  }, []);

  // Selected store metadata
  const selectedStore = useMemo(() => {
    if (selectedStoreId === 'ALL') return null;
    return STORES_DATA.find(s => s.id === selectedStoreId) || null;
  }, [selectedStoreId]);

  const activeBaseSales = useMemo(() => {
    if (selectedStore) return selectedStore.baseAnnualSales;
    return TOTAL_NETWORK_BASELINE_SALES;
  }, [selectedStore]);

  // 4. Compute Month Allocations using DOW Calendar Composition
  const { monthlyAllocations } = useMemo(() => {
    return computeMonthlyCalendarAllocations(
      currentSession.year,
      dowWeights,
      totalPlannedSales,
      monthlyManualDeltas
    );
  }, [currentSession.year, dowWeights, totalPlannedSales, monthlyManualDeltas]);

  // Synchronize state when switching session from drawer or year switch
  const handleSelectSession = (s: PlanningSession) => {
    setCurrentSessionId(s.id);
    setSelectedStoreId(s.selectedStoreId || 'ALL');
    setTotalPlannedSales(s.totalPlannedSales);
    setDOWWeights(s.dowWeights);
    setDOWPreset(s.dowPreset);
    setPeakDays(s.peakDays || ['Saturday', 'Tuesday']);
    setMonthlyManualDeltas(s.monthlyManualDeltas || {});
    setForecastRunTimestamp(s.forecastRunTimestamp);
    showToast(`Loaded session: "${s.name}" (FY ${s.year})`);
  };

  // Change Planning Year directly
  const handleChangeYear = (year: number) => {
    // Find an existing session for that year or update the current session's year
    const matchingSession = sessions.find(s => s.year === year);
    if (matchingSession) {
      handleSelectSession(matchingSession);
    } else {
      // Create or shift to a new year scenario for the current plan
      const updatedSession: PlanningSession = {
        ...currentSession,
        id: `session-${year}-plan`,
        year,
        name: `FY ${year} Operating Plan`,
        lastUpdated: new Date().toISOString(),
      };
      const updatedList = [updatedSession, ...sessions.filter(s => s.id !== updatedSession.id)];
      setSessions(updatedList);
      saveSessionsToStorage(updatedList);
      handleSelectSession(updatedSession);
      showToast(`Switched active planning year to FY ${year}`);
    }
  };

  // Update DOW Weights
  const handleUpdateDOWWeights = (newWeights: DOWWeights, presetName: 'auto_ets' | 'ml_actuals' | 'coo_custom') => {
    setDOWWeights(newWeights);
    setDOWPreset(presetName);
  };

  // Toggle Peak Day on/off
  const handleTogglePeakDay = (day: DayOfWeek) => {
    setPeakDays(prev => {
      const isAlreadyPeak = prev.includes(day);
      let updated: DayOfWeek[];
      if (isAlreadyPeak) {
        updated = prev.filter(d => d !== day);
        showToast(`Turned OFF peak status for ${day}`);
      } else {
        updated = [...prev, day];
        showToast(`Turned ON peak status for ${day} 🔥`);
      }
      return updated;
    });
  };

  // Update Month Delta
  const handleUpdateMonthDelta = (monthName: string, deltaPct: number) => {
    setMonthlyManualDeltas(prev => ({
      ...prev,
      [monthName]: deltaPct,
    }));
  };

  const handleResetMonthlyDeltas = () => {
    setMonthlyManualDeltas({});
    showToast('Reset all monthly manual modifiers.');
  };

  // Rerun Forecast from Databricks Serverless SQL (Auto ETS)
  const handleRerunForecast = () => {
    setIsRecalculating(true);
    setTimeout(() => {
      const nowUtc = new Date().toISOString().replace('T', ' ').slice(0, 19);
      const newTimestamp = `${nowUtc} UTC (Auto ETS Forecast - 0.7s)`;
      setForecastRunTimestamp(newTimestamp);
      setIsRecalculating(false);
      showToast('Re-queried Databricks Unity Catalog and recalculated Auto ETS forecast!');
    }, 900);
  };

  // Excel Export
  const handleExportExcel = async () => {
    try {
      const currentSnapshot: PlanningSession = {
        ...currentSession,
        selectedStoreId,
        totalPlannedSales,
        dowWeights,
        dowPreset,
        peakDays,
        monthlyManualDeltas,
        forecastRunTimestamp,
      };

      await exportPlanningWorkbookToExcel(
        currentSnapshot,
        STORES_DATA,
        monthlyAllocations,
        selectedStore
      );
      showToast('Successfully generated and downloaded multi-sheet Excel workbook!');
    } catch (e) {
      console.error(e);
      showToast('Failed to export Excel workbook.');
    }
  };

  // Save JSON
  const handleExportJson = () => {
    const snapshot: PlanningSession = {
      ...currentSession,
      selectedStoreId,
      totalPlannedSales,
      dowWeights,
      dowPreset,
      peakDays,
      monthlyManualDeltas,
      forecastRunTimestamp,
      lastUpdated: new Date().toISOString(),
    };
    downloadSessionAsJson(snapshot);
    showToast('Exported planning parameters as JSON!');
  };

  // Import JSON
  const handleImportSession = (imported: PlanningSession) => {
    const updatedSessions = [imported, ...sessions];
    setSessions(updatedSessions);
    saveSessionsToStorage(updatedSessions);
    handleSelectSession(imported);
  };

  // Save current as new session into library
  const handleSaveCurrentAsNewSession = (name: string, year: number, tags: string[]) => {
    const newSession: PlanningSession = {
      id: `session-${Date.now()}`,
      year,
      name,
      description: `Snapshot saved on ${new Date().toLocaleDateString()}`,
      author: currentSession.author,
      lastUpdated: new Date().toISOString(),
      forecastRunTimestamp,
      totalPlannedSales,
      selectedStoreId,
      dowWeights: { ...dowWeights },
      dowPreset,
      peakDays: [...peakDays],
      monthlyManualDeltas: { ...monthlyManualDeltas },
      storeOverrides: {},
      isCommitted: false,
      tags,
    };

    const updated = [newSession, ...sessions];
    setSessions(updated);
    setCurrentSessionId(newSession.id);
    saveSessionsToStorage(updated);
    showToast(`Saved new session: "${name}"`);
  };

  // Clone Session
  const handleCloneSession = (s: PlanningSession) => {
    const cloned: PlanningSession = {
      ...s,
      id: `session-clone-${Date.now()}`,
      name: `${s.name} (Copy)`,
      lastUpdated: new Date().toISOString(),
      tags: [...s.tags, 'Copy'],
    };
    const updated = [cloned, ...sessions];
    setSessions(updated);
    saveSessionsToStorage(updated);
    showToast(`Cloned session: "${cloned.name}"`);
  };

  // Delete Session
  const handleDeleteSession = (sessionId: string) => {
    if (sessions.length <= 1) return;
    const updated = sessions.filter(s => s.id !== sessionId);
    setSessions(updated);
    saveSessionsToStorage(updated);
    if (currentSessionId === sessionId) {
      handleSelectSession(updated[0]);
    }
    showToast('Deleted session from library.');
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col font-sans">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-2xl border border-slate-700 text-xs font-semibold flex items-center gap-2 animate-bounce">
          <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
          {toastMessage}
        </div>
      )}

      {/* Header with action toolbar & Year Dropdown */}
      <Header
        session={{
          ...currentSession,
          forecastRunTimestamp,
        }}
        isRecalculating={isRecalculating}
        onRerunForecast={handleRerunForecast}
        onExportExcel={handleExportExcel}
        onExportJson={handleExportJson}
        onOpenImportJson={() => setIsJsonImportOpen(true)}
        onToggleSessionsDrawer={() => setIsSessionsDrawerOpen(true)}
        onOpenCommitModal={() => setIsCommitModalOpen(true)}
        onChangeYear={handleChangeYear}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5">
        
        {/* Top Scope & Store Selector */}
        <StoreSelector
          stores={STORES_DATA}
          selectedStoreId={selectedStoreId}
          onSelectStore={setSelectedStoreId}
          networkPlannedSales={totalPlannedSales}
        />

        {/* Total Planned Sales Slider & Auto-Redistribution with User-Input Max (Default $200M) */}
        <SalesRedistributor
          totalPlannedSales={totalPlannedSales}
          onUpdateTotalSales={setTotalPlannedSales}
          baseAnnualSales={activeBaseSales}
          isSingleStore={!!selectedStore}
          storeName={selectedStore ? selectedStore.name : undefined}
          sliderMaxLimit={sliderMaxLimit}
          onUpdateSliderMaxLimit={setSliderMaxLimit}
        />

        {/* Multi-Year Scenario Comparison Line Graph (2024, 2025, 2026, 2027+) with Interactive Legend */}
        <ScenarioComparisonChart
          sessions={sessions}
          currentSession={{
            ...currentSession,
            totalPlannedSales,
            dowWeights,
            monthlyManualDeltas,
          }}
          onSelectYear={handleChangeYear}
        />

        {/* COO Day-of-Week Standard % Weights Controller (Default: Auto ETS Forecast) */}
        <DOWWeightsController
          dowWeights={dowWeights}
          onUpdateDOWWeights={handleUpdateDOWWeights}
          activePreset={dowPreset}
          peakDays={peakDays}
          onTogglePeakDay={handleTogglePeakDay}
        />

        {/* 12-Month Allocation Matrix (Highlights Row 2: 8.48%, 7.80%, etc.) */}
        <MonthlyAllocationTable
          allocations={monthlyAllocations}
          year={currentSession.year}
          monthlyManualDeltas={monthlyManualDeltas}
          onUpdateMonthDelta={handleUpdateMonthDelta}
          onResetMonthlyDeltas={handleResetMonthlyDeltas}
          onOpenDailyPreview={() => setIsDailyPreviewOpen(true)}
          totalPlannedSales={totalPlannedSales}
          totalBaseSales={activeBaseSales}
        />

      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-3 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            Databricks Unity Catalog • Auto ETS Forecast & Multi-Year Scenario Planning
          </span>
          <span className="font-mono text-slate-400">
            {STORES_DATA.length} Active Stores (Excl. $0) • FY {currentSession.year} • 23,000+ Disaggregated Records
          </span>
        </div>
      </footer>

      {/* Daily Breakdown Modal */}
      <DailyPreviewModal
        isOpen={isDailyPreviewOpen}
        onClose={() => setIsDailyPreviewOpen(false)}
        session={{
          ...currentSession,
          selectedStoreId,
          totalPlannedSales,
          dowWeights,
          peakDays,
          monthlyManualDeltas,
        }}
        stores={STORES_DATA}
        monthlyAllocations={monthlyAllocations}
        selectedStore={selectedStore}
        onExportExcel={handleExportExcel}
      />

      {/* Sessions Management Right Drawer */}
      <SessionsRightDrawer
        isOpen={isSessionsDrawerOpen}
        onClose={() => setIsSessionsDrawerOpen(false)}
        sessions={sessions}
        currentSessionId={currentSessionId}
        onSelectSession={handleSelectSession}
        onSaveCurrentAsNewSession={handleSaveCurrentAsNewSession}
        onDeleteSession={handleDeleteSession}
        onCloneSession={handleCloneSession}
      />

      {/* JSON Import Modal */}
      <JsonImportModal
        isOpen={isJsonImportOpen}
        onClose={() => setIsJsonImportOpen(false)}
        onImportSession={handleImportSession}
      />

      {/* Commit to Unity Catalog Modal */}
      <CommitModal
        isOpen={isCommitModalOpen}
        onClose={() => setIsCommitModalOpen(false)}
        session={{
          ...currentSession,
          selectedStoreId,
          totalPlannedSales,
          dowWeights,
          peakDays,
          monthlyManualDeltas,
          forecastRunTimestamp,
        }}
        onCommitSuccess={() => {
          showToast('Successfully committed plan to Unity Catalog table!');
        }}
      />

    </div>
  );
}
