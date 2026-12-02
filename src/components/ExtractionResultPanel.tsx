import React from "react";
import {
  Check,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  MinusCircle,
  Plus,
  Clock,
} from "lucide-react";
import {
  EXPENSE_CATEGORIES,
  type AppMode,
  type ApprovalStatus,
  type ExpenseCategory,
  type ExtractedReceipt,
} from "../types/receipt";
import { formatMoney, parseDeductibilityStatus } from "../utils/receiptHelpers";
import { DigitalReceiptSummaryCard } from "./DigitalReceiptSummaryCard";

interface ExtractionResultPanelProps {
  mode: AppMode;
  receipt: ExtractedReceipt | null;
  submittedBy: string;
  approvalStatus: ApprovalStatus;
  onSubmittedByChange: (name: string) => void;
  onApprovalStatusChange: (status: ApprovalStatus) => void;
  isScanning: boolean;
  error: string | null;
  durationMs: number | null;
  isSaved: boolean;
  onUpdateReceipt: (updated: ExtractedReceipt) => void;
  onSaveToLedger: () => void;
  onRetry: () => void;
}

export const ExtractionResultPanel: React.FC<ExtractionResultPanelProps> = ({
  mode,
  receipt,
  submittedBy,
  approvalStatus,
  onSubmittedByChange,
  onApprovalStatusChange,
  isScanning,
  error,
  durationMs,
  isSaved,
  onUpdateReceipt,
  onSaveToLedger,
  onRetry,
}) => {

  const deductibility = parseDeductibilityStatus(
    receipt?.is_tax_deductible_hint ?? null
  );

  const renderDeductibilityIcon = () => {
    if (deductibility.badge === "Yes") {
      return <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />;
    }
    if (deductibility.badge === "Maybe") {
      return <HelpCircle className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />;
    }
    if (deductibility.badge === "No") {
      return <MinusCircle className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />;
    }
    return <HelpCircle className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />;
  };

  return (
    <section className="bg-white border border-slate-200 rounded-2xl flex flex-col">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-100">
        <div className="flex items-baseline gap-2.5">
          <h2 className="text-sm font-semibold text-slate-900">
            {mode === "solo" ? "Extracted Expense Details" : "Team Expense Entry"}
          </h2>
          {durationMs !== null && !isScanning && receipt && (
            <span className="text-xs text-slate-400 font-mono tabular-nums">
              {(durationMs / 1000).toFixed(2)}s
            </span>
          )}
        </div>

        {receipt && !isScanning && (
          <span className="text-xs text-slate-500">
            Review &amp; edit before saving
          </span>
        )}
      </div>

      {/* Body */}
      <div className="p-5 sm:p-6 flex-1 flex flex-col">
        {isScanning ? (
          <div className="space-y-5 animate-pulse" aria-busy="true">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2 flex-1">
                <div className="h-4 w-24 bg-slate-100 rounded" />
                <div className="h-10 w-full max-w-xs bg-slate-200 rounded-lg" />
              </div>
              <div className="h-10 w-32 bg-slate-200 rounded-lg" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-y border-slate-100">
              <div className="h-12 bg-slate-100 rounded-lg" />
              <div className="h-12 bg-slate-100 rounded-lg" />
              <div className="h-12 bg-slate-100 rounded-lg" />
            </div>
            <div className="h-16 bg-slate-100 rounded-xl" />
          </div>
        ) : error ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-10 px-4">
            <div className="w-11 h-11 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mb-3">
              <AlertCircle className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900 mb-1">
              Could not scan receipt
            </h3>
            <p className="text-sm text-slate-600 max-w-md mb-5">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="min-h-[44px] px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              Try Again
            </button>
          </div>
        ) : !receipt ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-12 px-4">
            <p className="text-sm font-medium text-slate-700 mb-1">
              Ready for your receipt
            </p>
            <p className="text-sm text-slate-500 max-w-sm leading-relaxed">
              Upload a receipt image or tap one of the three sample receipts to extract and edit expense fields before saving.
            </p>
          </div>
        ) : (
          <div className="flex flex-col flex-1 justify-between gap-6">
            <div className="space-y-5">
              {/* Summary Header Line */}
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-xs text-slate-500 truncate">
                  {receipt.summary ?? "Receipt items extracted"}
                  {receipt.currency ? ` · ${receipt.currency}` : ""}
                </p>
                <span className="font-mono tabular-nums text-lg font-semibold text-slate-900 shrink-0">
                  {formatMoney(receipt.total_amount, receipt.currency)}
                </span>
              </div>

              {/* Direct Editable Fields: Merchant Name, Date, Total, Tax, Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="receipt-merchant-input"
                    className="block text-xs font-medium text-slate-600 mb-1.5"
                  >
                    Merchant Name
                  </label>
                  <input
                    id="receipt-merchant-input"
                    type="text"
                    value={receipt.merchant_name ?? ""}
                    onChange={(e) =>
                      onUpdateReceipt({
                        ...receipt,
                        merchant_name: e.target.value || null,
                      })
                    }
                    placeholder="e.g. Shell Station #4821"
                    className="w-full min-h-[44px] px-3.5 py-2 text-sm font-medium text-slate-900 bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="receipt-date-input"
                    className="block text-xs font-medium text-slate-600 mb-1.5"
                  >
                    Date
                  </label>
                  <input
                    id="receipt-date-input"
                    type="date"
                    value={receipt.date ?? ""}
                    onChange={(e) =>
                      onUpdateReceipt({
                        ...receipt,
                        date: e.target.value || null,
                      })
                    }
                    className="w-full min-h-[44px] px-3.5 py-2 font-mono tabular-nums text-sm text-slate-900 bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="receipt-category-select"
                    className="block text-xs font-medium text-slate-600 mb-1.5"
                  >
                    Category
                  </label>
                  <select
                    id="receipt-category-select"
                    value={receipt.category ?? "Other"}
                    onChange={(e) =>
                      onUpdateReceipt({
                        ...receipt,
                        category: e.target.value as ExpenseCategory,
                      })
                    }
                    className="w-full min-h-[44px] px-3.5 py-2 text-sm font-medium text-slate-900 bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="receipt-total-input"
                    className="block text-xs font-medium text-slate-600 mb-1.5"
                  >
                    Total Amount ({receipt.currency ?? "USD"})
                  </label>
                  <input
                    id="receipt-total-input"
                    type="number"
                    step="0.01"
                    min="0"
                    value={receipt.total_amount ?? ""}
                    onChange={(e) =>
                      onUpdateReceipt({
                        ...receipt,
                        total_amount:
                          e.target.value === "" ? null : Number(e.target.value),
                      })
                    }
                    placeholder="0.00"
                    className="w-full min-h-[44px] px-3.5 py-2 font-mono tabular-nums text-sm font-semibold text-slate-900 bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="receipt-tax-input"
                    className="block text-xs font-medium text-slate-600 mb-1.5"
                  >
                    Tax Amount ({receipt.currency ?? "USD"})
                  </label>
                  <input
                    id="receipt-tax-input"
                    type="number"
                    step="0.01"
                    min="0"
                    value={receipt.tax_amount ?? ""}
                    onChange={(e) =>
                      onUpdateReceipt({
                        ...receipt,
                        tax_amount:
                          e.target.value === "" ? null : Number(e.target.value),
                      })
                    }
                    placeholder="0.00"
                    className="w-full min-h-[44px] px-3.5 py-2 font-mono tabular-nums text-sm text-slate-900 bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              {/* Mode-Specific Panel */}
              {mode === "solo" ? (
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">{renderDeductibilityIcon()}</div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 mb-0.5">
                        <span>Tax Deduction Hint</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            deductibility.badge === "Yes"
                              ? "text-emerald-700"
                              : deductibility.badge === "Maybe"
                              ? "text-amber-700"
                              : "text-slate-600"
                          }
                        >
                          {deductibility.badge}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 leading-snug">
                        {deductibility.detail}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="receipt-submitted-by"
                      className="block text-xs font-medium text-slate-600 mb-1.5"
                    >
                      Submitted By (Employee)
                    </label>
                    <input
                      id="receipt-submitted-by"
                      type="text"
                      value={submittedBy}
                      onChange={(e) => onSubmittedByChange(e.target.value)}
                      placeholder="e.g. Jordan Taylor"
                      className="w-full min-h-[44px] px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>

                  <div>
                    <span className="block text-xs font-medium text-slate-600 mb-1.5">
                      Approval Status
                    </span>
                    <div className="grid grid-cols-2 gap-1.5 p-1 bg-white border border-slate-200 rounded-xl">
                      <button
                        type="button"
                        onClick={() => onApprovalStatusChange("Pending")}
                        className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                          approvalStatus === "Pending"
                            ? "bg-amber-50 text-amber-800 border border-amber-200"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Pending</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onApprovalStatusChange("Approved")}
                        className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                          approvalStatus === "Approved"
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Approved</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Clean Digital Receipt Summary Card */}
              <DigitalReceiptSummaryCard receipt={receipt} />
            </div>

            {/* Footer Save Action */}
            <div className="flex items-center justify-end pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={onSaveToLedger}
                disabled={isSaved}
                className={`w-full sm:w-auto min-h-[44px] px-6 py-2.5 text-sm font-medium rounded-xl transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 ${
                  isSaved
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white"
                }`}
              >
                {isSaved ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Saved to Ledger</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Save to Ledger</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
