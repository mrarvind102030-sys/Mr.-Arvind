import React, { useMemo, useState } from "react";
import {
  Download,
  Search,
  Trash2,
  ChevronRight,
  Receipt,
  CheckCircle2,
  Clock,
} from "lucide-react";
import {
  EXPENSE_CATEGORIES,
  type AppMode,
  type ApprovalStatus,
  type SavedExpense,
} from "../types/receipt";
import {
  exportExpensesToCsv,
  formatMoney,
  parseDeductibilityStatus,
} from "../utils/receiptHelpers";

interface ExpenseLedgerViewProps {
  mode: AppMode;
  expenses: SavedExpense[];
  onSelectExpense: (expense: SavedExpense) => void;
  onDeleteExpense: (id: string) => void;
  onToggleApproval: (id: string, nextStatus: ApprovalStatus) => void;
  onSwitchToScanner: () => void;
}

export const ExpenseLedgerView: React.FC<ExpenseLedgerViewProps> = ({
  mode,
  expenses,
  onSelectExpense,
  onDeleteExpense,
  onToggleApproval,
  onSwitchToScanner,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const stats = useMemo(() => {
    let totalSpend = 0;
    let totalTax = 0;
    let deductibleSpend = 0;
    let approvedSpend = 0;
    let pendingSpend = 0;

    for (const item of expenses) {
      const amount = item.total_amount ?? 0;
      const tax = item.tax_amount ?? 0;
      totalSpend += amount;
      totalTax += tax;
      const { badge } = parseDeductibilityStatus(item.is_tax_deductible_hint);
      if (badge === "Yes" || badge === "Maybe") {
        deductibleSpend += amount;
      }
      if (item.approval_status === "Approved") {
        approvedSpend += amount;
      } else {
        pendingSpend += amount;
      }
    }

    return {
      totalSpend,
      totalTax,
      deductibleSpend,
      approvedSpend,
      pendingSpend,
      count: expenses.length,
    };
  }, [expenses]);

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return expenses.filter((item) => {
      if (selectedCategory !== "All" && item.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        (item.merchant_name ?? "").toLowerCase().includes(q) ||
        (item.summary ?? "").toLowerCase().includes(q) ||
        (item.category ?? "").toLowerCase().includes(q) ||
        (item.submitted_by ?? "").toLowerCase().includes(q) ||
        (item.date ?? "").toLowerCase().includes(q)
      );
    });
  }, [expenses, searchQuery, selectedCategory]);

  return (
    <section className="space-y-6">
      {/* Top Export CSV Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl px-4 sm:px-5 py-3.5">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            {mode === "solo" ? "Saved Tax Receipts" : "Team Expense Submissions"}
          </h2>
          <p className="text-xs text-slate-500">
            {expenses.length} {expenses.length === 1 ? "receipt" : "receipts"} saved locally
          </p>
        </div>

        <button
          type="button"
          onClick={() => exportExpensesToCsv(expenses)}
          disabled={expenses.length === 0}
          className="min-h-[44px] px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-500 rounded-xl transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <span className="block text-xs text-slate-500 mb-1">Total Logged</span>
          <p className="text-xl sm:text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {formatMoney(stats.totalSpend, "USD")}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <span className="block text-xs text-slate-500 mb-1">
            Approved Total
          </span>
          <p className="text-xl sm:text-2xl font-semibold text-emerald-700 font-mono tabular-nums">
            {formatMoney(stats.approvedSpend, "USD")}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <span className="block text-xs text-slate-500 mb-1">
            Pending Approval
          </span>
          <p className="text-xl sm:text-2xl font-semibold text-amber-700 font-mono tabular-nums">
            {formatMoney(stats.pendingSpend, "USD")}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <span className="block text-xs text-slate-500 mb-1">
            {mode === "solo" ? "Deductible Candidates" : "Sales Tax"}
          </span>
          <p className="text-xl sm:text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {formatMoney(
              mode === "solo" ? stats.deductibleSpend : stats.totalTax,
              "USD"
            )}
          </p>
        </div>
      </div>

      {/* Ledger Table / List Container */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 sm:p-5 border-b border-slate-100 space-y-4">
          <div className="relative max-w-md">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                mode === "team"
                  ? "Search merchant, employee, or date…"
                  : "Search merchant, item, or date…"
              }
              aria-label="Search expenses"
              className="w-full min-h-[44px] pl-10 pr-4 py-2 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          {/* Interactive Category Filter Buttons */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategory("All")}
              className={`min-h-[36px] px-3 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === "All"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:text-slate-900"
              }`}
            >
              All
            </button>
            {EXPENSE_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`min-h-[36px] px-3 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === category
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:text-slate-900"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        {expenses.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center mx-auto mb-3 text-slate-500">
              <Receipt className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-base font-semibold text-slate-900 mb-1">
              No saved receipts yet
            </h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto mb-5">
              Scan a US receipt or try one of the sample receipts, edit details if needed, and save it here for US tax filing.
            </p>
            <button
              type="button"
              onClick={onSwitchToScanner}
              className="min-h-[44px] px-5 py-2.5 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              Scan First Receipt
            </button>
          </div>
        ) : filteredExpenses.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <p className="text-sm font-medium text-slate-700">
              No matching receipts found
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Try clearing your search or selecting a different category.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                    <th className="py-3 px-5">Date</th>
                    <th className="py-3 px-4">Merchant &amp; Items</th>
                    <th className="py-3 px-4">Category</th>
                    {mode === "team" ? (
                      <th className="py-3 px-4">Submitted By</th>
                    ) : (
                      <th className="py-3 px-4">Tax Hint</th>
                    )}
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Tax</th>
                    <th className="py-3 px-5 text-right">Total</th>
                    <th className="py-3 pr-4 w-12">
                      <span className="sr-only">Delete</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredExpenses.map((item) => {
                    const { badge } = parseDeductibilityStatus(
                      item.is_tax_deductible_hint
                    );
                    const status: ApprovalStatus =
                      item.approval_status ?? "Pending";

                    return (
                      <tr
                        key={item.id}
                        onClick={() => onSelectExpense(item)}
                        className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                      >
                        <td className="py-3.5 px-5 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                          {item.date ?? "—"}
                        </td>
                        <td className="py-3.5 px-4 max-w-xs">
                          <div className="font-medium text-slate-900 truncate">
                            {item.merchant_name ?? "Unknown Merchant"}
                          </div>
                          <div className="text-xs text-slate-500 truncate">
                            {item.summary ?? "No summary"}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {item.category ?? "Other"}
                        </td>

                        {mode === "team" ? (
                          <td className="py-3.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                            {item.submitted_by?.trim() || "Unassigned"}
                          </td>
                        ) : (
                          <td className="py-3.5 px-4 text-xs font-medium whitespace-nowrap">
                            <span
                              className={
                                badge === "Yes"
                                  ? "text-emerald-700"
                                  : badge === "Maybe"
                                  ? "text-amber-700"
                                  : "text-slate-500"
                              }
                            >
                              {badge}
                            </span>
                          </td>
                        )}

                        <td
                          className="py-3.5 px-4 whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              onToggleApproval(
                                item.id,
                                status === "Approved" ? "Pending" : "Approved"
                              )
                            }
                            title="Tap to toggle Pending / Approved"
                            className={`min-h-[34px] px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors inline-flex items-center gap-1.5 ${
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
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                          {formatMoney(item.tax_amount, item.currency)}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                          {formatMoney(item.total_amount, item.currency)}
                        </td>
                        <td
                          className="py-3.5 pr-4 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => onDeleteExpense(item.id)}
                            aria-label={`Delete ${item.merchant_name ?? "receipt"}`}
                            className="min-h-[38px] min-w-[38px] p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors inline-flex items-center justify-center"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Interactive Tap Rows */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredExpenses.map((item) => {
                const { badge } = parseDeductibilityStatus(
                  item.is_tax_deductible_hint
                );
                const status: ApprovalStatus = item.approval_status ?? "Pending";

                return (
                  <div
                    key={item.id}
                    className="px-4 py-3.5 flex items-center justify-between gap-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectExpense(item)}
                      className="min-w-0 flex-1 min-h-[48px] text-left"
                    >
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {item.merchant_name ?? "Unknown Merchant"}
                      </p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        <span>{item.date ?? "No date"}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{item.category ?? "Other"}</span>
                        {mode === "team" ? (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>{item.submitted_by?.trim() || "Unassigned"}</span>
                          </>
                        ) : (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span
                              className={
                                badge === "Yes"
                                  ? "text-emerald-700 font-medium"
                                  : badge === "Maybe"
                                  ? "text-amber-700 font-medium"
                                  : ""
                              }
                            >
                              Tax: {badge}
                            </span>
                          </>
                        )}
                      </p>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onToggleApproval(
                            item.id,
                            status === "Approved" ? "Pending" : "Approved"
                          )
                        }
                        aria-label={`Toggle status for ${item.merchant_name ?? "receipt"}, currently ${status}`}
                        className={`min-h-[38px] px-2.5 py-1 text-[11px] font-medium rounded-lg border inline-flex items-center gap-1 transition-colors ${
                          status === "Approved"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-amber-50 text-amber-800 border-amber-200"
                        }`}
                      >
                        {status === "Approved" ? (
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        ) : (
                          <Clock className="w-3 h-3" aria-hidden="true" />
                        )}
                        <span>{status}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectExpense(item)}
                        className="min-h-[44px] flex items-center gap-0.5 pl-1"
                      >
                        <span className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                          {formatMoney(item.total_amount, item.currency)}
                        </span>
                        <ChevronRight
                          className="w-4 h-4 text-slate-400"
                          aria-hidden="true"
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteExpense(item.id)}
                        aria-label={`Delete ${item.merchant_name ?? "receipt"}`}
                        className="min-h-[40px] min-w-[40px] p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors inline-flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      <p className="text-xs text-slate-500 text-center pt-1">
        For expense tracking only; consult a CPA for official tax advice.
      </p>
    </section>
  );
};
