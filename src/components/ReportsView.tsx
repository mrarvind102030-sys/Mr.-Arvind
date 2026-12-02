import React, { useMemo } from "react";
import { PieChart, Receipt } from "lucide-react";
import {
  EXPENSE_CATEGORIES,
  type AppMode,
  type ExpenseCategory,
  type SavedExpense,
} from "../types/receipt";
import { formatMoney, parseDeductibilityStatus } from "../utils/receiptHelpers";

interface ReportsViewProps {
  mode: AppMode;
  expenses: SavedExpense[];
  onSwitchToScanner: () => void;
}

interface CategorySummary {
  category: ExpenseCategory;
  total: number;
  tax: number;
  count: number;
  sharePct: number;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  mode,
  expenses,
  onSwitchToScanner,
}) => {
  const report = useMemo(() => {
    const map = new Map<ExpenseCategory, { total: number; tax: number; count: number }>();
    for (const cat of EXPENSE_CATEGORIES) {
      map.set(cat, { total: 0, tax: 0, count: 0 });
    }

    let grandTotal = 0;
    let totalTax = 0;
    let deductibleTotal = 0;
    let approvedTotal = 0;
    let pendingTotal = 0;

    for (const item of expenses) {
      const cat = item.category ?? "Other";
      const amount = item.total_amount ?? 0;
      const tax = item.tax_amount ?? 0;

      const entry = map.get(cat) ?? { total: 0, tax: 0, count: 0 };
      entry.total += amount;
      entry.tax += tax;
      entry.count += 1;
      map.set(cat, entry);

      grandTotal += amount;
      totalTax += tax;

      const { badge } = parseDeductibilityStatus(item.is_tax_deductible_hint);
      if (badge === "Yes" || badge === "Maybe") {
        deductibleTotal += amount;
      }

      if (item.approval_status === "Approved") {
        approvedTotal += amount;
      } else {
        pendingTotal += amount;
      }
    }

    const categories: CategorySummary[] = Array.from(map.entries())
      .map(([category, vals]) => ({
        category,
        total: vals.total,
        tax: vals.tax,
        count: vals.count,
        sharePct: grandTotal > 0 ? (vals.total / grandTotal) * 100 : 0,
      }))
      .sort((a, b) => b.total - a.total || b.count - a.count);

    const topCategory =
      categories.find((c) => c.total > 0)?.category ?? "—";
    const avgReceipt = expenses.length > 0 ? grandTotal / expenses.length : 0;

    return {
      categories,
      grandTotal,
      totalTax,
      deductibleTotal,
      approvedTotal,
      pendingTotal,
      topCategory,
      avgReceipt,
    };
  }, [expenses]);

  if (expenses.length === 0) {
    return (
      <section className="bg-white border border-slate-200 rounded-2xl py-14 px-6 text-center">
        <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center mx-auto mb-3 text-slate-500">
          <PieChart className="w-5 h-5" aria-hidden="true" />
        </div>
        <h2 className="text-base font-semibold text-slate-900 mb-1">
          No category spending yet
        </h2>
        <p className="text-sm text-slate-500 max-w-sm mx-auto mb-5">
          Scan and save receipts to see total spending broken down across US expense categories.
        </p>
        <button
          type="button"
          onClick={onSwitchToScanner}
          className="min-h-[44px] px-5 py-2.5 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors whitespace-nowrap shrink-0"
        >
          Scan First Receipt
        </button>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      {/* 4-Column Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <span className="block text-xs text-slate-500 mb-1">
            Total Spending
          </span>
          <p className="text-xl sm:text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {formatMoney(report.grandTotal, "USD")}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <span className="block text-xs text-slate-500 mb-1">
            Approved Total
          </span>
          <p className="text-xl sm:text-2xl font-semibold text-emerald-700 font-mono tabular-nums">
            {formatMoney(report.approvedTotal, "USD")}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <span className="block text-xs text-slate-500 mb-1">
            Pending Approval
          </span>
          <p className="text-xl sm:text-2xl font-semibold text-amber-700 font-mono tabular-nums">
            {formatMoney(report.pendingTotal, "USD")}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <span className="block text-xs text-slate-500 mb-1">
            {mode === "solo" ? "Deductible Candidates" : "Total Sales Tax"}
          </span>
          <p className="text-xl sm:text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {formatMoney(
              mode === "solo" ? report.deductibleTotal : report.totalTax,
              "USD"
            )}
          </p>
        </div>
      </div>

      {/* Category Breakdown Card */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Total Spending by Category
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {expenses.length} {expenses.length === 1 ? "receipt" : "receipts"} · Avg{" "}
              <span className="font-mono tabular-nums">
                {formatMoney(report.avgReceipt, "USD")}
              </span>
              {report.totalTax > 0 && (
                <>
                  {" · "}Tax{" "}
                  <span className="font-mono tabular-nums">
                    {formatMoney(report.totalTax, "USD")}
                  </span>
                </>
              )}
            </p>
          </div>
          <Receipt className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
        </div>

        <div className="divide-y divide-slate-100">
          {report.categories.map((row) => (
            <div key={row.category} className="px-5 py-4 space-y-2">
              <div className="flex items-baseline justify-between gap-4">
                <div className="min-w-0">
                  <span className="text-sm font-medium text-slate-900">
                    {row.category}
                  </span>
                  <span className="text-xs text-slate-500 ml-2 font-mono tabular-nums">
                    {row.count} {row.count === 1 ? "receipt" : "receipts"}
                    {row.tax > 0 ? ` · Tax ${formatMoney(row.tax, "USD")}` : ""}
                  </span>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-sm font-semibold text-slate-900 font-mono tabular-nums">
                    {formatMoney(row.total, "USD")}
                  </span>
                  <span className="text-xs text-slate-400 font-mono tabular-nums ml-2">
                    {row.sharePct.toFixed(0)}%
                  </span>
                </div>
              </div>

              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    row.total > 0 ? "bg-emerald-600" : "bg-slate-200"
                  }`}
                  style={{ width: `${Math.max(row.total > 0 ? 2 : 0, row.sharePct)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
