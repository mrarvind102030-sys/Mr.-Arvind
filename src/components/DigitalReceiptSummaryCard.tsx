import React from "react";
import { Download, ReceiptText } from "lucide-react";
import type { ExtractedReceipt } from "../types/receipt";
import {
  computeSubtotal,
  downloadReceiptSummary,
  formatMoney,
} from "../utils/receiptHelpers";

interface DigitalReceiptSummaryCardProps {
  receipt: ExtractedReceipt;
}

export const DigitalReceiptSummaryCard: React.FC<
  DigitalReceiptSummaryCardProps
> = ({ receipt }) => {
  const subtotal = computeSubtotal(receipt.total_amount, receipt.tax_amount);

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl overflow-hidden">
      {/* Card Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 bg-white border-b border-slate-200/80">
        <div className="flex items-center gap-2 min-w-0">
          <ReceiptText className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
          <span className="text-xs font-semibold text-slate-900 truncate">
            Digital Receipt Summary
          </span>
        </div>

        <button
          type="button"
          onClick={() => downloadReceiptSummary(receipt)}
          className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Download Summary</span>
        </button>
      </div>

      {/* Line-by-Line Receipt Breakdown */}
      <dl className="divide-y divide-slate-200/70 text-xs sm:text-sm">
        <div className="px-4 py-2.5 flex items-baseline justify-between gap-4">
          <dt className="text-slate-500 shrink-0">Store Name</dt>
          <dd className="font-medium text-slate-900 text-right truncate">
            {receipt.merchant_name ?? "—"}
          </dd>
        </div>

        <div className="px-4 py-2.5 flex items-baseline justify-between gap-4">
          <dt className="text-slate-500 shrink-0">Date</dt>
          <dd className="font-mono tabular-nums text-slate-900 text-right">
            {receipt.date ?? "—"}
          </dd>
        </div>

        <div className="px-4 py-2.5 flex items-baseline justify-between gap-4">
          <dt className="text-slate-500 shrink-0">Category</dt>
          <dd className="text-slate-900 text-right">
            {receipt.category ?? "Other"}
          </dd>
        </div>

        <div className="px-4 py-2.5 flex items-baseline justify-between gap-4">
          <dt className="text-slate-500 shrink-0">Subtotal</dt>
          <dd className="font-mono tabular-nums text-slate-900 text-right">
            {formatMoney(subtotal, "USD")}
          </dd>
        </div>

        <div className="px-4 py-2.5 flex items-baseline justify-between gap-4">
          <dt className="text-slate-500 shrink-0">Sales Tax</dt>
          <dd className="font-mono tabular-nums text-slate-900 text-right">
            {formatMoney(receipt.tax_amount, "USD")}
          </dd>
        </div>

        <div className="px-4 py-3 flex items-baseline justify-between gap-4 bg-white">
          <dt className="font-semibold text-slate-900 shrink-0">
            Total Amount (USD)
          </dt>
          <dd className="font-mono tabular-nums text-base font-bold text-slate-900 text-right">
            {formatMoney(receipt.total_amount, "USD")}
          </dd>
        </div>

        <div className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4">
          <dt className="text-slate-500 shrink-0">Item Summary</dt>
          <dd className="text-slate-800 sm:text-right">
            {receipt.summary ?? "—"}
          </dd>
        </div>

        <div className="px-4 py-2.5 flex flex-col gap-1">
          <dt className="text-slate-500">Tax Deduction Note</dt>
          <dd className="text-slate-700 leading-snug">
            {receipt.is_tax_deductible_hint ?? "—"}
          </dd>
        </div>
      </dl>
    </div>
  );
};
