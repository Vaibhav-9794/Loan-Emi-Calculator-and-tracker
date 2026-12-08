'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Search, Wallet } from 'lucide-react';
import { useLoanData } from '@/hooks/useLoanData';
import { useToast } from '@/context/ToastContext';
import { LoanCard } from '@/components/LoanCard';
import { LoanForm } from '@/components/LoanForm';
import { ConfirmationDialog } from '@/components/ConfirmationDialog';
import { LoadingState } from '@/components/LoadingState';
import { EmptyState } from '@/components/EmptyState';
import type { Loan, LoanFormData } from '@/types/loan';

type StatusFilter = 'all' | 'active' | 'completed';

export default function LoansPage() {
  const {
    loans,
    isInitialized,
    loanMetricsMap,
    addLoan,
    updateLoan,
    deleteLoan,
    loadSampleData,
  } = useLoanData();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingLoan, setEditingLoan] = useState<Loan | null>(null);
  const [deletingLoan, setDeletingLoan] = useState<Loan | null>(null);

  const counts = useMemo(() => {
    let active = 0;
    let completed = 0;
    for (const loan of loans) {
      const status = loanMetricsMap[loan.id]?.computedStatus ?? loan.status;
      if (status === 'completed') completed += 1;
      else active += 1;
    }
    return { all: loans.length, active, completed };
  }, [loans, loanMetricsMap]);

  const filteredLoans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return loans.filter((loan) => {
      const status = loanMetricsMap[loan.id]?.computedStatus ?? loan.status;
      if (statusFilter !== 'all' && status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        loan.name.toLowerCase().includes(q) ||
        loan.type.toLowerCase().includes(q) ||
        loan.lenderName.toLowerCase().includes(q)
      );
    });
  }, [loans, loanMetricsMap, searchQuery, statusFilter]);

  if (!isInitialized) {
    return <LoadingState message="Loading your loans..." />;
  }

  const handleOpenAdd = () => {
    setEditingLoan(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (loan: Loan) => {
    setEditingLoan(loan);
    setIsFormOpen(true);
  };

  const handleFormSubmit = (data: LoanFormData) => {
    if (editingLoan) {
      const result = updateLoan(editingLoan.id, data);
      if (result.ok) {
        showToast(
          'success',
          'Loan updated',
          `"${data.name}" has been updated successfully.`
        );
        setIsFormOpen(false);
        setEditingLoan(null);
      } else {
        showToast('error', 'Failed to update loan', result.error);
      }
    } else {
      const result = addLoan(data);
      if (result.ok) {
        showToast(
          'success',
          'Loan created',
          `"${data.name}" and its ${data.tenureMonths}-month schedule were added.`
        );
        setIsFormOpen(false);
      } else {
        showToast('error', 'Failed to add loan', result.error);
      }
    }
  };

  const handleConfirmDelete = () => {
    if (!deletingLoan) return;
    const name = deletingLoan.name;
    const result = deleteLoan(deletingLoan.id);
    if (result.ok) {
      showToast(
        'success',
        'Loan deleted',
        `"${name}" and its payment records were removed.`
      );
    } else {
      showToast('error', 'Failed to delete loan', result.error);
    }
    setDeletingLoan(null);
  };

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by loan name, type, or lender..."
              aria-label="Search loans"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-3.5 text-sm outline-none transition focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 self-start">
            {(
              [
                { key: 'all', label: `All (${counts.all})` },
                { key: 'active', label: `Active (${counts.active})` },
                { key: 'completed', label: `Completed (${counts.completed})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  statusFilter === tab.key
                    ? 'bg-[#0b1f3a] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Add New Loan
        </button>
      </div>

      {/* Loans Grid */}
      {loans.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No loans added yet"
          description="Create your first loan record to automatically compute your monthly EMI, amortization schedule, and payment progress."
          action={
            <>
              <button
                type="button"
                onClick={handleOpenAdd}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                Add New Loan
              </button>
              <button
                type="button"
                onClick={() => {
                  loadSampleData();
                  showToast('success', 'Demo loans loaded', '3 sample loans have been added.');
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Load Sample Data
              </button>
            </>
          }
        />
      ) : filteredLoans.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching loans"
          description="Try clearing your search text or switching between Active and Completed filters."
          action={
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
              }}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Clear Filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredLoans.map((loan) => {
            const metrics = loanMetricsMap[loan.id];
            if (!metrics) return null;
            return (
              <LoanCard
                key={loan.id}
                loan={loan}
                metrics={metrics}
                onEdit={handleOpenEdit}
                onDelete={(l) => setDeletingLoan(l)}
              />
            );
          })}
        </div>
      )}

      {/* Add/Edit Loan Modal */}
      <LoanForm
        open={isFormOpen}
        initialLoan={editingLoan}
        onSubmit={handleFormSubmit}
        onCancel={() => {
          setIsFormOpen(false);
          setEditingLoan(null);
        }}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmationDialog
        open={Boolean(deletingLoan)}
        title="Delete Loan?"
        description={
          deletingLoan
            ? `Are you sure you want to delete "${deletingLoan.name}"? This will permanently remove the loan and all associated payment records.`
            : ''
        }
        confirmLabel="Delete Loan"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingLoan(null)}
      />
    </div>
  );
}
