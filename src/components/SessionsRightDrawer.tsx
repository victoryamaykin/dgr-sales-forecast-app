import React, { useState, useMemo } from 'react';
import { 
  X, 
  FolderClock, 
  Plus, 
  Download, 
  Trash2, 
  Copy, 
  Check, 
  FileJson, 
  Calendar, 
  Sparkles,
  ChevronRight,
  User,
  Clock
} from 'lucide-react';
import { PlanningSession } from '../types';
import { downloadSessionAsJson } from '../utils/sessionStorage';

interface SessionsRightDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: PlanningSession[];
  currentSessionId: string;
  onSelectSession: (session: PlanningSession) => void;
  onSaveCurrentAsNewSession: (name: string, year: number, tags: string[]) => void;
  onDeleteSession: (sessionId: string) => void;
  onCloneSession: (session: PlanningSession) => void;
}

export const SessionsRightDrawer: React.FC<SessionsRightDrawerProps> = ({
  isOpen,
  onClose,
  sessions,
  currentSessionId,
  onSelectSession,
  onSaveCurrentAsNewSession,
  onDeleteSession,
  onCloneSession,
}) => {
  const [isSavingNew, setIsSavingNew] = useState(false);
  const [newSessionName, setNewSessionName] = useState('');
  const [newSessionYear, setNewSessionYear] = useState(2026);
  const [newSessionTag, setNewSessionTag] = useState('Draft');

  // Group sessions by Year descending (e.g. 2026, 2025, 2024)
  const sessionsByYear = useMemo(() => {
    const grouped: Record<number, PlanningSession[]> = {};
    sessions.forEach(s => {
      if (!grouped[s.year]) grouped[s.year] = [];
      grouped[s.year].push(s);
    });

    const sortedYears = Object.keys(grouped)
      .map(Number)
      .sort((a, b) => b - a);

    return sortedYears.map(year => ({
      year,
      sessions: grouped[year],
    }));
  }, [sessions]);

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSessionName.trim()) return;
    onSaveCurrentAsNewSession(newSessionName.trim(), newSessionYear, [newSessionTag]);
    setNewSessionName('');
    setIsSavingNew(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/50 backdrop-blur-xs flex justify-end">
      <div className="w-full max-w-md bg-white shadow-2xl h-full flex flex-col border-l border-slate-200">
        
        {/* Header */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-purple-600 text-white">
              <FolderClock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold">Planning Sessions Library</h3>
              <p className="text-[11px] text-slate-400">Organized by Fiscal Planning Year</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick New Session Button */}
        <div className="p-3 bg-slate-50 border-b border-slate-200">
          {!isSavingNew ? (
            <button
              onClick={() => setIsSavingNew(true)}
              className="w-full py-2 px-3 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm flex items-center justify-center gap-2 transition active:scale-98"
            >
              <Plus className="w-4 h-4" />
              Save Current Parameters as New Session
            </button>
          ) : (
            <form onSubmit={handleSaveSubmit} className="space-y-2 bg-white p-3 rounded-lg border border-slate-300 shadow-sm">
              <div className="text-xs font-bold text-slate-800">Save Snapshot to Library</div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">Session Title:</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. FY2026 Board Presentation Version"
                  value={newSessionName}
                  onChange={e => setNewSessionName(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 focus:ring-2 focus:ring-indigo-500"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">Fiscal Year:</label>
                  <select
                    value={newSessionYear}
                    onChange={e => setNewSessionYear(Number(e.target.value))}
                    className="w-full px-2 py-1 text-xs rounded border border-slate-300 bg-white"
                  >
                    <option value={2026}>2026</option>
                    <option value={2025}>2025</option>
                    <option value={2024}>2024</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">Tag:</label>
                  <select
                    value={newSessionTag}
                    onChange={e => setNewSessionTag(e.target.value)}
                    className="w-full px-2 py-1 text-xs rounded border border-slate-300 bg-white"
                  >
                    <option value="COO Final">COO Final</option>
                    <option value="Draft">Draft</option>
                    <option value="Aggressive">Aggressive</option>
                    <option value="Conservative">Conservative</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsSavingNew(false)}
                  className="px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100 rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1 text-xs font-semibold bg-indigo-600 text-white rounded hover:bg-indigo-500 shadow-xs"
                >
                  Save Snapshot
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Sessions List Grouped by Year */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {sessionsByYear.map(group => (
            <div key={group.year} className="space-y-2.5">
              
              {/* Year Header */}
              <div className="flex items-center gap-2 sticky top-0 bg-white/95 backdrop-blur-xs py-1 z-10">
                <Calendar className="w-4 h-4 text-indigo-600" />
                <h4 className="text-xs font-extrabold text-slate-900 tracking-wider">
                  FISCAL YEAR {group.year}
                </h4>
                <span className="text-[10px] font-mono font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-full">
                  {group.sessions.length} sessions
                </span>
              </div>

              {/* Sessions in this year */}
              <div className="space-y-2">
                {group.sessions.map(s => {
                  const isCurrent = s.id === currentSessionId;
                  return (
                    <div
                      key={s.id}
                      className={`p-3.5 rounded-xl border transition relative ${
                        isCurrent
                          ? 'bg-indigo-50/60 border-indigo-300 ring-2 ring-indigo-500/20'
                          : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-xs'
                      }`}
                    >
                      {/* Top Row: Title & Active Badge */}
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                            <span>{s.name}</span>
                            {isCurrent && (
                              <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-indigo-600 text-white">
                                Active
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                            {s.description || 'No description provided.'}
                          </p>
                        </div>
                      </div>

                      {/* Key Metrics */}
                      <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                        <div>
                          <span className="text-slate-500">Committed Plan:</span>
                          <div className="font-mono font-bold text-slate-900">
                            ${s.totalPlannedSales.toLocaleString()}
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="text-slate-500">DOW Profile:</span>
                          <div className="font-semibold text-indigo-700 uppercase text-[10px]">
                            {s.dowPreset.replace('_', ' ')}
                          </div>
                        </div>
                      </div>

                      {/* Tags & Metadata */}
                      <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                        <div className="flex items-center gap-1 flex-wrap">
                          {(s.tags || []).map(t => (
                            <span key={t} className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                              {t}
                            </span>
                          ))}
                        </div>
                        <span className="font-mono">{s.lastUpdated ? s.lastUpdated.slice(0, 10) : ''}</span>
                      </div>

                      {/* Action Bar */}
                      <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between gap-1">
                        {!isCurrent ? (
                          <button
                            onClick={() => {
                              onSelectSession(s);
                              onClose();
                            }}
                            className="px-2.5 py-1 rounded text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white flex items-center gap-1 transition"
                          >
                            Load Session
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        ) : (
                          <span className="text-xs font-semibold text-indigo-700 flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" />
                            Currently Loaded
                          </span>
                        )}

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => downloadSessionAsJson(s)}
                            className="p-1 rounded text-slate-500 hover:text-indigo-600 hover:bg-slate-100 transition"
                            title="Download JSON Parameters"
                          >
                            <FileJson className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => onCloneSession(s)}
                            className="p-1 rounded text-slate-500 hover:text-emerald-600 hover:bg-slate-100 transition"
                            title="Clone Session"
                          >
                            <Copy className="w-4 h-4" />
                          </button>

                          {sessions.length > 1 && (
                            <button
                              onClick={() => onDeleteSession(s.id)}
                              className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                              title="Delete Session"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                    </div>
                  );
                })}
              </div>

            </div>
          ))}
        </div>

      </div>
    </div>
  );
};
