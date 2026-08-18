import React, { useState } from 'react';
import { X, CheckCircle2, Database, ShieldCheck, ArrowRight, Loader2, Sparkles, Terminal } from 'lucide-react';
import { PlanningSession } from '../types';

interface CommitModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: PlanningSession;
  onCommitSuccess: () => void;
}

export const CommitModal: React.FC<CommitModalProps> = ({
  isOpen,
  onClose,
  session,
  onCommitSuccess,
}) => {
  const [isCommitting, setIsCommitting] = useState(false);
  const [isDone, setIsDone] = useState(false);

  const handleExecuteMerge = () => {
    setIsCommitting(true);
    // Simulate serverless SQL execution
    setTimeout(() => {
      setIsCommitting(false);
      setIsDone(true);
      onCommitSuccess();
    }, 1200);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-indigo-600 text-white">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold">Commit Plan to Unity Catalog</h3>
              <p className="text-xs text-slate-400">Delta Lake Staging & Atomic MERGE INTO</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          
          {!isDone ? (
            <>
              <div className="p-3 bg-indigo-50/70 border border-indigo-100 rounded-xl space-y-1.5 text-xs text-indigo-900">
                <div className="font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-indigo-600" />
                  Audit Governance & Non-Destructive Writeback
                </div>
                <p className="text-indigo-700">
                  Your adjustments are written into a temporary staging table, followed by an atomic Delta <code className="font-mono font-bold bg-white px-1 py-0.5 rounded">MERGE INTO</code> operation on the gold table. The pipeline read baseline is never overwritten.
                </p>
              </div>

              {/* Audit Details */}
              <div className="space-y-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-500">Target Catalog & Schema:</span>
                  <span className="font-mono font-bold text-slate-800">finance_prod.planning</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-500">Committed Annual Total:</span>
                  <span className="font-mono font-bold text-indigo-700">${session.totalPlannedSales.toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-500">Submitter Identity:</span>
                  <span className="font-mono text-slate-800">{session.author}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Execution Timestamp:</span>
                  <span className="font-mono text-slate-800">{new Date().toISOString().replace('T', ' ').slice(0, 19)} UTC</span>
                </div>
              </div>

              {/* SQL preview snippet */}
              <div className="bg-slate-900 rounded-xl p-3 text-[11px] font-mono text-emerald-400 space-y-1 overflow-x-auto">
                <div className="text-slate-500 flex items-center gap-1 text-[10px]">
                  <Terminal className="w-3 h-3" /> SQL Execution Plan
                </div>
                <div>INSERT INTO finance_prod.planning.stg_store_daily_plan VALUES ...</div>
                <div className="text-sky-300">MERGE INTO finance_prod.planning.gold_store_daily_plan AS target</div>
                <div className="text-slate-400">USING stg_store_daily_plan AS source ...</div>
              </div>
            </>
          ) : (
            <div className="py-6 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h4 className="text-base font-bold text-slate-900">Successfully Merged to Unity Catalog!</h4>
              <p className="text-xs text-slate-600 max-w-sm mx-auto">
                23,000+ daily disaggregated store records and monthly plan matrices were atomically merged into <strong className="text-slate-800">gold_store_daily_plan</strong>.
              </p>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
          {!isDone ? (
            <>
              <button
                type="button"
                onClick={onClose}
                disabled={isCommitting}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200 rounded-lg transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteMerge}
                disabled={isCommitting}
                className="px-4 py-1.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition shadow-sm flex items-center gap-1.5 disabled:opacity-50"
              >
                {isCommitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Executing Atomic MERGE...
                  </>
                ) : (
                  <>
                    <span>Confirm & Commit</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition"
            >
              Close
            </button>
          )}
        </div>

      </div>
    </div>
  );
};
