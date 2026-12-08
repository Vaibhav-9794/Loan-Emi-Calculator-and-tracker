'use client';

import React, { useRef, useState } from 'react';
import { format } from 'date-fns';
import {
  Download,
  Upload,
  Trash2,
  Database,
  Info,
  IndianRupee,
  RotateCcw,
} from 'lucide-react';
import { useLoanData } from '@/hooks/useLoanData';
import { useToast } from '@/context/ToastContext';
import {
  APP_VERSION,
  buildExportPayload,
  validateImportedData,
} from '@/lib/storage';
import { ConfirmationDialog } from '@/components/ConfirmationDialog';
import { LoadingState } from '@/components/LoadingState';

export default function SettingsPage() {
  const {
    loans,
    payments,
    isInitialized,
    importAllData,
    resetAllData,
    loadSampleData,
  } = useLoanData();
  const { showToast } = useToast();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  if (!isInitialized) {
    return <LoadingState message="Loading settings..." />;
  }

  const handleExportJson = () => {
    const payload = buildExportPayload(loans, payments);
    const jsonString = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `loanpilot-backup-${format(new Date(), 'yyyy-MM-dd')}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);

    showToast(
      'success',
      'Backup exported',
      `Exported ${loans.length} loan(s) and ${payments.length} payment record(s).`
    );
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);

    try {
      const text = await file.text();
      const validation = validateImportedData(text);
      if (!validation.ok) {
        setImportError(validation.error);
        showToast('error', 'Import failed', validation.error);
        return;
      }

      importAllData(validation.loans, validation.payments);
      showToast(
        'success',
        'Data imported successfully',
        `Loaded ${validation.loans.length} loan(s) and ${validation.payments.length} payment record(s).`
      );
    } catch {
      const msg = 'Unable to read the selected file.';
      setImportError(msg);
      showToast('error', 'Import failed', msg);
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleConfirmReset = () => {
    resetAllData();
    setConfirmResetOpen(false);
    setImportError(null);
    showToast(
      'info',
      'All data cleared',
      'All loans and payment records have been removed from LocalStorage.'
    );
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Currency & Preferences */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <IndianRupee className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <h2 className="text-base font-bold text-[#0b1f3a]">
              Currency &amp; Display
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Regional formatting used across EMI calculators, dashboards, and tables
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-[#0b1f3a]">
                  Indian Rupee (INR)
                </p>
                <p className="text-xs text-slate-500">
                  Symbol: ₹ • Standard Indian numbering format (en-IN)
                </p>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                Active (₹)
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Data Backup & Restore */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0b1f3a]/10 text-[#0b1f3a]">
            <Database className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <h2 className="text-base font-bold text-[#0b1f3a]">
              LocalStorage Data Management
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Currently storing {loans.length} loan(s) and {payments.length} payment
              record(s) in your browser.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Export */}
              <div className="flex flex-col justify-between rounded-xl border border-slate-200 p-4">
                <div>
                  <h3 className="text-sm font-bold text-[#0b1f3a]">
                    Export Data (JSON)
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Download a full backup of your loans and EMI payment history.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700"
                >
                  <Download className="h-4 w-4" />
                  Export JSON Backup
                </button>
              </div>

              {/* Import */}
              <div className="flex flex-col justify-between rounded-xl border border-slate-200 p-4">
                <div>
                  <h3 className="text-sm font-bold text-[#0b1f3a]">
                    Import Data (JSON)
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Restore loans and payment history from a previously exported
                    LoanPilot JSON file.
                  </p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportFile}
                  className="hidden"
                  id="import-json-input"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <Upload className="h-4 w-4" />
                  Import JSON File
                </button>
              </div>
            </div>

            {importError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
              >
                {importError}
              </div>
            )}

            {/* Demo Data & Reset */}
            <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#0b1f3a]">
                  Reset or Load Demo Data
                </h3>
                <p className="text-xs text-slate-500">
                  Clear all LocalStorage data or restore the 3 sample demo loans.
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    loadSampleData();
                    setImportError(null);
                    showToast(
                      'success',
                      'Sample data loaded',
                      'Demo loans and installments have been restored.'
                    );
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Load Sample Data
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Reset All Data
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Application Information */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
            <Info className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <h2 className="text-base font-bold text-[#0b1f3a]">
              About LoanPilot
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Personal Loan EMI Calculator &amp; Payment Tracker
            </p>

            <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
              <div className="rounded-xl bg-slate-50 p-3.5">
                <dt className="text-xs text-slate-500">Application Version</dt>
                <dd className="mt-1 font-bold text-[#0b1f3a]">v{APP_VERSION}</dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5">
                <dt className="text-xs text-slate-500">Storage Engine</dt>
                <dd className="mt-1 font-bold text-[#0b1f3a]">
                  Browser LocalStorage
                </dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5">
                <dt className="text-xs text-slate-500">EMI Method</dt>
                <dd className="mt-1 font-bold text-[#0b1f3a]">
                  Reducing Balance
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <ConfirmationDialog
        open={confirmResetOpen}
        title="Reset All Application Data?"
        description="This will permanently delete all saved loans and payment records from your browser LocalStorage. Make sure you have exported a JSON backup first if you want to keep your records."
        confirmLabel="Yes, Reset Everything"
        variant="danger"
        onConfirm={handleConfirmReset}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
}
