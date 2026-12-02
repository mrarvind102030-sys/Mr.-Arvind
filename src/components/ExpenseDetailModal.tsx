import React from "react";
import {
  X,
  Trash2,
  CheckCircle2,
  Clock,
} from "lucide-react";
import type {
  AppMode,
  ApprovalStatus,
  SavedExpense,
} from "../types/receipt";
import { formatMoney, parseDeductibilityStatus } from "../utils/receiptHelpers";
import { DigitalReceiptSummaryCard } from "./DigitalReceiptSummaryCard";

interface ExpenseDetailModalProps {
  mode: AppMode;
  expense: SavedExpense | null;
  onClose: () => void;
  onDelete: (id: string) => void;
  onToggleApproval: (id: string, nextStatus: ApprovalStatus) => void;
}

export const ExpenseDetailModal: React.FC<ExpenseDetailModalProps> = ({
  mode,
  expense,
  onClose,
  onDelete,
  onToggleApproval,
}) => {
  if (!expense) return null;

  const deductibility = parseDeductibilityStatus(
    expense.is_tax_deductible_hint
  );
  const status: ApprovalStatus = expense.approval_status ?? "Pending";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-detail-title"
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-3" />

        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="min-w-0 pr-4">
            <p className="text-xs text-slate-500">
              {expense.category ?? "Other"} ·{" "}
              <span className="font-mono tabular-nums">
                {expense.date ?? "Date missing"}
              </span>
            </p>
            <h3
              id="expense-detail-title"
              className="text-base font-bold text-slate-900 truncate"
            >
              {expense.merchant_name ?? "Unknown Merchant"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close expense details"
            className="min-h-[44px] min-w-[44px] p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors inline-flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <span className="block text-xs text-slate-500">Summary</span>
              <p className="text-sm text-slate-800 mt-0.5">
                {expense.summary ?? "—"}
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="block text-xs text-slate-500">Total</span>
              <p className="text-2xl font-semibold font-mono tabular-nums text-slate-900">
                {formatMoney(expense.total_amount, expense.currency)}
              </p>
              <span className="block text-xs text-slate-500 font-mono tabular-nums">
                Tax: {formatMoney(expense.tax_amount, expense.currency)}
              </span>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-3.5 flex items-center justify-between gap-4">
            <div>
              <span className="block text-xs text-slate-500">
                {mode === "team" ? "Submitted By" : "Receipt Status"}
              </span>
              <p className="text-sm font-medium text-slate-900 mt-0.5">
                {mode === "team"
                  ? expense.submitted_by?.trim() || "Unassigned"
                  : status === "Approved"
                  ? "Approved for records"
                  : "Pending review"}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onToggleApproval(
                  expense.id,
                  status === "Approved" ? "Pending" : "Approved"
                )
              }
              className={`min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors inline-flex items-center gap-1.5 ${
                status === "Approved"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                  : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
              }`}
            >
              {status === "Approved" ? (
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{status}</span>
            </button>
          </div>

          {mode === "solo" && (
            <div className="text-sm text-slate-700 bg-slate-50 border border-slate-200/70 rounded-xl p-3.5">
              <span className="block text-xs font-semibold text-slate-900 mb-1">
                Tax Deduction Hint · {deductibility.badge}
              </span>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {deductibility.detail}
              </p>
            </div>
          )}

          {expense.imagePreview && (
            <div>
              <span className="block text-xs font-medium text-slate-500 mb-2">
                Scanned Receipt Photo
              </span>
              <img
                src={expense.imagePreview}
                alt={`Receipt from ${expense.merchant_name ?? "merchant"}`}
                referrerPolicy="no-referrer"
                className="max-h-56 w-auto rounded-lg border border-slate-200 object-contain bg-slate-50"
              />
            </div>
          )}

          {/* Digital Receipt Summary Card */}
          <DigitalReceiptSummaryCard receipt={expense} />
        </div>

        <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between gap-3 bg-white pb-safe">
          <button
            type="button"
            onClick={() => {
              onDelete(expense.id);
              onClose();
            }}
            className="min-h-[44px] px-4 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 rounded-xl transition-colors inline-flex items-center gap-2"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Delete Entry</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
