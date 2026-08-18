import React from 'react';
import { 
  Database, 
  RefreshCw, 
  Download, 
  FileJson, 
  Upload, 
  FolderClock, 
  CheckCircle2, 
  FileSpreadsheet,
  Layers,
  Sparkles,
  Calendar
} from 'lucide-react';
import { PlanningSession } from '../types';

interface HeaderProps {
  session: PlanningSession;
  isRecalculating: boolean;
  onRerunForecast: () => void;
  onExportExcel: () => void;
  onExportJson: () => void;
  onOpenImportJson: () => void;
  onToggleSessionsDrawer: () => void;
  onOpenCommitModal: () => void;
  onChangeYear?: (year: number) => void;
}

export const Header: React.FC<HeaderProps> = ({
  session,
  isRecalculating,
  onRerunForecast,
  onExportExcel,
  onExportJson,
  onOpenImportJson,
  onToggleSessionsDrawer,
  onOpenCommitModal,
  onChangeYear,
}) => {
  const years = [2027, 2026, 2025, 2024];

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-30 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          
          {/* Brand & Context */}
          <div className="flex items-center space-x-3.5">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center shadow-inner text-white font-bold">
              <Layers className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-lg font-bold tracking-tight text-white">
                  Store Sales Forecast & DOW Planning Portal
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  <Database className="w-3 h-3" />
                  Unity Catalog Serverless
                </span>
                
                {/* Year Selector in Header */}
                <div className="inline-flex items-center gap-1 bg-slate-800 px-2 py-0.5 rounded-md border border-slate-700">
                  <Calendar className="w-3 h-3 text-indigo-400" />
                  <select
                    id="header-year-select"
                    value={session.year}
                    onChange={e => onChangeYear && onChangeYear(Number(e.target.value))}
                    className="bg-transparent text-xs font-bold text-slate-200 focus:outline-none cursor-pointer"
                    title="Change active planning year"
                  >
                    {years.map(y => (
                      <option key={y} value={y} className="bg-slate-900 text-white">
                        FY {y}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Timestamp & Connection */}
              <div className="flex items-center gap-3 text-xs text-slate-400 mt-1">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  Created On: <strong className="text-slate-200 font-mono">{session.forecastRunTimestamp || '08/18/2026 1:28:11pm CDT'}</strong>
                </span>
                <span className="text-slate-600">•</span>
                <span>User: <span className="text-slate-300">{session.author}</span></span>
              </div>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center flex-wrap gap-2">
            
            {/* Rerun Forecast Button */}
            <button
              id="btn-rerun-forecast"
              onClick={onRerunForecast}
              disabled={isRecalculating}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition active:scale-95 disabled:opacity-50"
              title="Trigger Serverless Databricks SQL Warehouse recalculation"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRecalculating ? 'animate-spin text-indigo-400' : 'text-slate-400'}`} />
              <span>{isRecalculating ? 'Running Auto ETS...' : 'Rerun Forecast'}</span>
            </button>

            {/* Download Excel */}
            <button
              id="btn-export-excel"
              onClick={onExportExcel}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition active:scale-95"
              title="Download formatted .xlsx multi-sheet workbook with row 2 DOW weights"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export .xlsx</span>
            </button>

            {/* Save / Export JSON */}
            <button
              id="btn-export-json"
              onClick={onExportJson}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition active:scale-95"
              title="Save current parameters snapshot as JSON file"
            >
              <Download className="w-3.5 h-3.5 text-slate-400" />
              <span>Save JSON</span>
            </button>

            {/* Load JSON */}
            <button
              id="btn-import-json"
              onClick={onOpenImportJson}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition active:scale-95"
              title="Load parameters from external JSON file"
            >
              <Upload className="w-3.5 h-3.5 text-slate-400" />
              <span>Load JSON</span>
            </button>

            {/* Sessions Right Drawer */}
            <button
              id="btn-open-sessions-drawer"
              onClick={onToggleSessionsDrawer}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-900/60 hover:bg-indigo-800/80 text-indigo-200 border border-indigo-700 transition active:scale-95"
              title="View all saved planning sessions organized by year"
            >
              <FolderClock className="w-3.5 h-3.5 text-indigo-400" />
              <span>Sessions by Year</span>
            </button>

            {/* Commit to UC Staging */}
            <button
              id="btn-commit-unity-catalog"
              onClick={onOpenCommitModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md transition active:scale-95"
              title="Review & atomic write to Unity Catalog staging table"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Commit Plan</span>
            </button>

          </div>
        </div>
      </div>
    </header>
  );
};
