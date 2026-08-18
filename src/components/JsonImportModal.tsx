import React, { useState } from 'react';
import { X, Upload, FileJson, AlertCircle, CheckCircle2 } from 'lucide-react';
import { PlanningSession } from '../types';

interface JsonImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportSession: (session: PlanningSession) => void;
}

export const JsonImportModal: React.FC<JsonImportModalProps> = ({
  isOpen,
  onClose,
  onImportSession,
}) => {
  const [jsonText, setJsonText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        setJsonText(text);
        validateAndImport(text);
      } catch (err) {
        setErrorMsg('Failed to read file: invalid JSON format.');
      }
    };
    reader.readAsText(file);
  };

  const validateAndImport = (text: string) => {
    try {
      const parsed = JSON.parse(text);
      
      // Basic sanity checks
      if (!parsed.totalPlannedSales || !parsed.dowWeights) {
        throw new Error('Missing required fields: totalPlannedSales and dowWeights are mandatory.');
      }

      const importedSession: PlanningSession = {
        id: parsed.id || `session-imported-${Date.now()}`,
        year: Number(parsed.year) || 2026,
        name: parsed.name || `Imported Session ${new Date().toLocaleTimeString()}`,
        description: parsed.description || 'Imported from external JSON file.',
        author: parsed.author || 'imported.user@company.com',
        lastUpdated: new Date().toISOString(),
        forecastRunTimestamp: parsed.forecastRunTimestamp || new Date().toISOString(),
        totalPlannedSales: Number(parsed.totalPlannedSales),
        selectedStoreId: parsed.selectedStoreId || 'ALL',
        dowWeights: parsed.dowWeights,
        dowPreset: parsed.dowPreset || 'coo_custom',
        peakDays: parsed.peakDays || ['Saturday', 'Tuesday'],
        monthlyManualDeltas: parsed.monthlyManualDeltas || {},
        storeOverrides: parsed.storeOverrides || {},
        isCommitted: false,
        tags: parsed.tags || ['Imported'],
      };

      onImportSession(importedSession);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Invalid JSON configuration.');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-sky-600 text-white">
              <FileJson className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold">Import Session Parameters (JSON)</h3>
              <p className="text-xs text-slate-400">Load a previous planning snapshot or scenario</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          
          {/* File Upload Zone */}
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Select or Drop JSON File:
            </label>
            <div className="border-2 border-dashed border-slate-300 rounded-xl p-4 text-center hover:bg-slate-50 transition relative cursor-pointer">
              <Upload className="w-6 h-6 text-slate-400 mx-auto mb-1.5" />
              <p className="text-xs font-medium text-slate-700">Click to upload .json file</p>
              <p className="text-[11px] text-slate-400">or paste JSON code below</p>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleFileUpload}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
            </div>
          </div>

          {/* Paste Raw JSON */}
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Or Paste JSON Content:
            </label>
            <textarea
              rows={6}
              value={jsonText}
              onChange={e => {
                setJsonText(e.target.value);
                setErrorMsg(null);
              }}
              placeholder={`{\n  "year": 2026,\n  "totalPlannedSales": 149600000,\n  "dowWeights": {\n    "Monday": 0.27,\n    "Tuesday": 0.25,\n    ...\n  }\n}`}
              className="w-full p-2.5 text-xs font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 bg-slate-50"
            />
          </div>

          {/* Error Message */}
          {errorMsg && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200 rounded-lg transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => validateAndImport(jsonText)}
            disabled={!jsonText.trim()}
            className="px-4 py-1.5 text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white rounded-lg transition shadow-sm disabled:opacity-50"
          >
            Apply & Load Session
          </button>
        </div>

      </div>
    </div>
  );
};
